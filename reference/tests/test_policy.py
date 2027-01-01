"""Model-free tests for the deterministic parts of the refund desk."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from northstar.refund_desk import (
    HARD_CAP_USD,
    REFUND_LIMIT_USD,
    check_fraud,
    check_policy,
    normalize,
    risk_router,
    root_agent,
)


class FakeContext:
    def __init__(self) -> None:
        self.state: dict = {}


def bundle(
    *,
    order_id: str = "1042",
    amount: float = 89.0,
    reason: str = "damaged",
    order_ok: bool = True,
    eligible: bool = True,
    requires_approval: bool = False,
    flagged: bool = False,
) -> dict:
    return {
        "check_order": {
            "ok": order_ok,
            "order_id": order_id,
            "amount_usd": amount,
            "reason": reason,
        },
        "check_policy": {"eligible": eligible, "requires_approval": requires_approval},
        "check_fraud": {"flagged": flagged},
    }


class NormalizeTests(unittest.TestCase):
    def test_extracts_order_amount_and_reason(self) -> None:
        case = normalize("Order 1042 arrived damaged. I paid $89.")
        self.assertEqual(case["order_id"], "1042")
        self.assertEqual(case["amount_usd"], 89.0)
        self.assertEqual(case["reason"], "damaged")

    def test_missing_fields_stay_empty(self) -> None:
        case = normalize("Please help")
        self.assertEqual(case["order_id"], "")
        self.assertEqual(case["amount_usd"], 0.0)
        self.assertEqual(case["reason"], "changed_mind")


class PolicyTests(unittest.TestCase):
    def test_approval_boundary_is_150(self) -> None:
        base = {"order_id": "1088", "reason": "damaged"}
        at_limit = check_policy({**base, "amount_usd": REFUND_LIMIT_USD})
        above_limit = check_policy({**base, "amount_usd": REFUND_LIMIT_USD + 0.01})
        self.assertTrue(at_limit["eligible"])
        self.assertFalse(at_limit["requires_approval"])
        self.assertTrue(above_limit["requires_approval"])

    def test_amount_above_order_total_is_ineligible(self) -> None:
        result = check_policy({"order_id": "1042", "amount_usd": 500.0, "reason": "damaged"})
        self.assertFalse(result["eligible"])
        self.assertFalse(result["requires_approval"])

    def test_fraud_flag(self) -> None:
        self.assertTrue(check_fraud({"order_id": "1099"})["flagged"])
        self.assertFalse(check_fraud({"order_id": "1042"})["flagged"])


class RouterTests(unittest.TestCase):
    def test_auto(self) -> None:
        event = risk_router(FakeContext(), bundle())
        self.assertEqual(event.actions.route, "AUTO")

    def test_approval_writes_pending_case(self) -> None:
        ctx = FakeContext()
        event = risk_router(
            ctx,
            bundle(order_id="1088", amount=420.0, requires_approval=True),
        )
        self.assertEqual(event.actions.route, "APPROVAL")
        self.assertEqual(ctx.state["pending_case"]["order_id"], "1088")

    def test_flagged_is_denied(self) -> None:
        event = risk_router(
            FakeContext(),
            bundle(order_id="1099", amount=210.0, flagged=True),
        )
        self.assertEqual(event.actions.route, "DENY")

    def test_missing_order_asks_for_info(self) -> None:
        event = risk_router(FakeContext(), bundle(order_id="", order_ok=False))
        self.assertEqual(event.actions.route, "CLARIFY")

    def test_hard_cap_denies_before_approval(self) -> None:
        ctx = FakeContext()
        event = risk_router(
            ctx,
            bundle(order_id="1088", amount=HARD_CAP_USD + 0.01, requires_approval=True),
        )
        self.assertEqual(event.actions.route, "DENY")
        self.assertNotIn("pending_case", ctx.state)


class GraphTests(unittest.TestCase):
    def test_reference_exports_workflow(self) -> None:
        self.assertEqual(type(root_agent).__name__, "Workflow")
        self.assertEqual(root_agent.name, "refund_desk")


if __name__ == "__main__":
    unittest.main()
