import os
import re
from typing import Literal

from google.adk import Agent, Context, Event, Workflow
from google.adk.events import RequestInput
from google.adk.workflow import DEFAULT_ROUTE, JoinNode, RetryConfig, node
from pydantic import BaseModel

MODEL = os.getenv("NORTHSTAR_MODEL", "gemini-flash-latest")

ORDERS = {
    "1042": {"status": "shipped", "total_usd": 89.0, "damaged": True, "customer": "Maya Chen"},
    "1088": {"status": "delivered", "total_usd": 420.0, "damaged": False, "customer": "Maya Chen"},
    "1099": {"status": "delivered", "total_usd": 210.0, "damaged": False, "customer": "Maya Chen"},
}
REFUND_LIMIT_USD = 150.0
HARD_CAP_USD = 500.0
FRAUD_FLAGS = {"1099"}


class CaseFile(BaseModel):
    order_id: str
    amount_usd: float
    reason: Literal["damaged", "late", "wrong_item", "changed_mind"]
    raw_text: str


class ReplyFacts(BaseModel):
    order_id: str = ""
    amount_usd: float = 0.0
    outcome: Literal["refunded", "denied", "needs_info", "pending"]
    refund_id: str | None = None
    note: str = ""


def normalize(node_input) -> dict:
    """Extract fields from the user's message. No model call."""
    if isinstance(node_input, dict):
        return CaseFile(**node_input).model_dump()
    if isinstance(node_input, str):
        text = node_input
    else:
        text = getattr(node_input, "text", None) or ""
        if not text and getattr(node_input, "parts", None):
            text = " ".join(part.text or "" for part in node_input.parts)
    order_match = re.search(r"order\D{0,6}(\d{4})", text, re.IGNORECASE)
    amount_match = re.search(r"\$\s?(\d+(?:\.\d+)?)", text)
    reason = "damaged" if "damag" in text.lower() else "late" if "late" in text.lower() else "changed_mind"
    return {
        "order_id": order_match.group(1) if order_match else "",
        "amount_usd": float(amount_match.group(1)) if amount_match else 0.0,
        "reason": reason,
        "raw_text": text,
    }


@node(retry_config=RetryConfig(max_attempts=3, initial_delay=0.5, max_delay=3.0), timeout=6.0)
def check_order(node_input: dict) -> dict:
    order = ORDERS.get(node_input["order_id"])
    if order is None:
        return {"ok": False, **node_input}
    return {"ok": True, "order": order, **node_input}


def check_policy(node_input: dict) -> dict:
    order = ORDERS.get(node_input["order_id"])
    amount = float(node_input["amount_usd"])
    if order is None or amount <= 0 or amount > order["total_usd"] + 0.01:
        return {"eligible": False, "requires_approval": False, **node_input}
    eligible = node_input["reason"] in {"damaged", "late", "wrong_item"}
    return {
        "eligible": eligible,
        "requires_approval": eligible and amount > REFUND_LIMIT_USD,
        **node_input,
    }


def check_fraud(node_input: dict) -> dict:
    return {"flagged": node_input["order_id"] in FRAUD_FLAGS, **node_input}


join_checks = JoinNode(name="join_checks")


def risk_router(ctx: Context, node_input: dict):
    order = node_input["check_order"]
    policy = node_input["check_policy"]
    risk = node_input["check_fraud"]
    case = {
        "order_id": node_input["check_order"]["order_id"],
        "amount_usd": node_input["check_order"]["amount_usd"],
        "reason": node_input["check_order"]["reason"],
    }
    if not order["ok"] or case["amount_usd"] <= 0:
        return Event(output=case, route="CLARIFY")
    if not policy["eligible"] or risk["flagged"] or case["amount_usd"] > HARD_CAP_USD:
        return Event(output=case, route="DENY")
    if policy["requires_approval"]:
        ctx.state["pending_case"] = case
        return Event(output=case, route="APPROVAL")
    return Event(output=case, route="AUTO")


def request_approval(node_input: dict):
    """Pause until a human replies yes or no."""
    yield RequestInput(
        message=(
            f"Approve a ${node_input['amount_usd']:.2f} refund for order "
            f"{node_input['order_id']}? Reply yes or no."
        ),
        payload=node_input,
    )


def apply_approval(ctx: Context, node_input, pending_case: dict):
    approved = str(node_input).strip().lower().startswith("y")
    return Event(
        output={**pending_case, "approved": approved},
        route="APPROVED" if approved else "REJECTED",
    )


def auto_refund(node_input: dict) -> dict:
    refund_id = f"RF-{node_input['order_id']}"
    return ReplyFacts(
        order_id=node_input["order_id"],
        amount_usd=node_input["amount_usd"],
        outcome="refunded",
        refund_id=refund_id,
        note=(
            "Auto-approved under policy."
            if "approved" not in node_input
            else "Approved by a human reviewer."
        ),
    ).model_dump()


def deny_refund(node_input: dict) -> dict:
    note = (
        "A human reviewer rejected the refund."
        if node_input.get("approved") is False
        else "The request does not meet refund policy or was flagged for review."
    )
    return ReplyFacts(
        order_id=node_input.get("order_id", ""),
        amount_usd=node_input.get("amount_usd", 0.0),
        outcome="denied",
        note=note,
    ).model_dump()


def clarify(node_input: dict) -> dict:
    return ReplyFacts(
        order_id=node_input.get("order_id", ""),
        amount_usd=node_input.get("amount_usd", 0.0),
        outcome="needs_info",
        note="Ask for a valid order ID and a refund amount.",
    ).model_dump()


compose_reply = Agent(
    name="compose_reply",
    model=MODEL,
    input_schema=ReplyFacts,
    instruction=(
        "Write a concise, empathetic Northstar Outdoors reply using ONLY the supplied facts. "
        "Mention the order ID and amount when present. If outcome=refunded, include the refund_id. "
        "If outcome=denied, explain the policy and offer escalation. If outcome=needs_info, ask for the missing details. "
        "Do not invent policy, dates, or amounts."
    ),
)


root_agent = Workflow(
    name="refund_desk",
    edges=[
        ("START", normalize),
        (normalize, (check_order, check_policy, check_fraud)),
        ((check_order, check_policy, check_fraud), join_checks),
        (join_checks, risk_router),
        (
            risk_router,
            {
                "AUTO": auto_refund,
                "APPROVAL": request_approval,
                "DENY": deny_refund,
                "CLARIFY": clarify,
                DEFAULT_ROUTE: deny_refund,
            },
        ),
        (request_approval, apply_approval),
        (apply_approval, {"APPROVED": auto_refund, "REJECTED": deny_refund, DEFAULT_ROUTE: deny_refund}),
        (auto_refund, compose_reply),
        (deny_refund, compose_reply),
        (clarify, compose_reply),
    ],
)
