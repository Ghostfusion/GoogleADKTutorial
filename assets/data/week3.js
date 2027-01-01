/* Week 3 — Orchestration */
window.ADK_WEEKS = (window.ADK_WEEKS || []).concat([
  {
    n: 3,
    days: [
      {
        id: "w3d1",
        day: 11,
        title: "Graph workflows: draw the control flow",
        subtitle: "Workflow, nodes, edges, START — and typed hand-offs between them.",
        minutes: 45,
        type: "lesson",
        kicker: "Nodes and edges",
        objectives: [
          "Build a Workflow that chains function nodes and an LLM agent.",
          "Explain how node output becomes the next node's input, and where input_schema/output_schema fit.",
          "Choose between a graph workflow, a dynamic workflow, and a collaborative team."
        ],
        sections: [
          {
            type: "text",
            title: "When you can draw the flow before the input arrives",
            body: [
              "If every request follows the same steps — normalize, verify, check policy, route, act, reply — do not pay a model to rediscover that pipeline on every call. Put the steps in a <code>Workflow</code>. An LLM still writes the reasoning-heavy parts, but the edges are yours.",
              "A <code>Workflow</code> is a graph. A node can be a plain function, an <code>Agent</code>, a tool, a <code>JoinNode</code>, or another workflow. Edges connect them; <code>START</code> is the entry point. Each node's return value becomes the next node's <code>node_input</code>."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "First workflow: function → agent → function",
            code: `from pydantic import BaseModel
from google.adk import Agent, Event, Workflow


class OrderFacts(BaseModel):
    order_id: str
    order_status: str
    total_usd: float


def lookup_order(node_input: str) -> OrderFacts:
    """Deterministic function node: no model call."""
    return OrderFacts(order_id=node_input, order_status="shipped", total_usd=89.0)


reply_agent = Agent(
    name="reply_agent",
    model="gemini-flash-latest",
    input_schema=OrderFacts,
    instruction=(
        "Write one concise sentence telling the customer the status and total "
        "from the supplied facts. Do not invent anything else."
    ),
)


def add_footer(node_input) -> Event:
    """A function node can emit an explicit Event with text or output."""
    return Event(message=f"{node_input}\\n— Northstar Support")


root_agent = Workflow(
    name="order_status_workflow",
    edges=[("START", lookup_order, reply_agent, add_footer)],
)`,
            caption: "Edges are evaluated by the workflow runtime. lookup_order and add_footer cost zero model calls; reply_agent is the only LLM step."
          },
          {
            type: "table",
            title: "Node types you can put in edges",
            headers: ["Node-like value", "Wrapped as", "Use it for"],
            rows: [
              ["Plain Python function", "FunctionNode", "Deterministic lookups, validation, routing, formatting"],
              ["<code>Agent</code> / <code>LlmAgent</code>", "LLM node", "Classification, synthesis, writing structured or natural language output"],
              ["Tool object", "Tool node", "Calling a tool directly in a deterministic graph"],
              ["<code>JoinNode</code>", "Join", "Waiting for parallel branches and bundling their outputs by node name"],
              ["Another <code>Workflow</code>", "Nested workflow", "Reusing a sub-process"],
              ["Custom <code>BaseNode</code>", "As-is", "Advanced scheduling or protocol needs"]
            ]
          },
          {
            type: "callout",
            tone: "key",
            title: "Three ways to pass data",
            body: [
              "<strong>Return value:</strong> the next node receives it as <code>node_input</code>. This is the default and keeps data flow visible. <strong>State:</strong> write to <code>ctx.state</code> when a later node needs shared context beyond the immediate edge. <strong>Session state template:</strong> inject values into an agent instruction with <code>{key}</code>. Prefer the narrowest path."
            ]
          },
          {
            type: "text",
            title: "Three orchestration shapes in ADK 2.x",
            body: [
              "<strong>Graph workflows</strong> — known structure, explicit edges, deterministic routing and parallel branches. <strong>Collaborative agents</strong> — a coordinator that knows a team of specialists and picks the right subset per request. <strong>Dynamic workflows</strong> — code decides the shape at runtime: loops, recursion, variable-width fan-out. They compose; a graph node can call a collaborative coordinator, and a specialist can run a dynamic workflow."
            ]
          },
          {
            type: "callout",
            tone: "note",
            title: "What about SequentialAgent, ParallelAgent, LoopAgent?",
            body: [
              "They still exist as template workflows, but in ADK Python 2.17.1 their class docs mark them deprecated in favor of <code>Workflow</code>. Learn the graph primitives first. A sequential agent becomes a chain of edges, a parallel agent becomes fan-out plus <code>JoinNode</code>, and a loop agent becomes a back-edge with a route."
            ]
          },
          {
            type: "callout",
            tone: "warn",
            title: "Known graph limitations",
            body: [
              "Official docs note that some third-party integrations may not be compatible with graph workflows. Also, an LLM agent inside a graph should have an explicit <code>input_schema</code> and, where downstream code expects structured data, an <code>output_schema</code>. Without a schema, the agent emits <code>types.Content</code>, which is awkward to pass to typed function nodes or serialize."
            ]
          }
        ],
        lab: {
          title: "Lab 09 · Compile and inspect your first graph",
          intro: "Build the order-status workflow and print the real graph ADK compiled.",
          steps: [
            "Paste the workflow code into <code>northstar/order_workflow.py</code>.",
            "Run the print statement <code>print([n.name for n in root_agent.graph.nodes])</code> and confirm START, lookup_order, reply_agent, and add_footer are present.",
            "Run <code>adk web</code>, select the workflow, and ask about order 1042. Confirm the trace shows function → agent → function.",
            "Change <code>lookup_order</code> to return a different status and confirm the reply follows the data, not a memorized answer.",
            "Open the Router Lab and run the small-refund case to preview Week 3's graph shape."
          ],
          success: "You can draw the graph from the compiled nodes and explain which node spends tokens."
        },
        quiz: [
          {
            q: "Which task belongs in a function node rather than an LLM agent?",
            options: [
              "Writing an empathetic explanation of a denial",
              "Extracting an order ID from a messy customer email",
              "Checking whether $150.01 exceeds a $150 limit",
              "Summarizing an ambiguous complaint"
            ],
            answer: 2,
            why: "Threshold arithmetic is deterministic and should never be delegated to token prediction."
          },
          {
            q: "What is the default input a node receives from its predecessor?",
            options: [
              "The entire session history",
              "The predecessor's output, delivered as node_input",
              "Always a types.Content object",
              "Only values stored in app: state"
            ],
            answer: 1,
            why: "The node's return value (or Event.output) becomes the next node's input. START is the exception: without input_schema it emits types.Content."
          },
          {
            q: "Why set `input_schema` on an LLM agent inside a workflow?",
            options: [
              "To make the model run faster.",
              "To validate the hand-off and give the model typed, predictable input instead of an unstructured payload.",
              "To disable tools permanently.",
              "To replace the Runner."
            ],
            answer: 1,
            why: "Schemas make node boundaries explicit and avoid passing raw Content into code that expects structured data."
          }
        ],
        sources: [
          { label: "Graph-based agent workflows", url: "https://adk.dev/graphs/" },
          { label: "Workflows overview", url: "https://adk.dev/workflows/" },
          { label: "ADK 2 Orchestration codelab", url: "https://codelabs.developers.google.com/adk2/instructions" }
        ],
        takeaway: "If you can draw the flow before the input arrives, put it in edges. Functions prepare and verify, edges route, and the model reasons only where it must."
      },

      {
        id: "w3d2",
        day: 12,
        title: "Routes, fan-out/join, and bounded loops",
        subtitle: "Branch on data, run checks in parallel, and make cycles terminate by construction.",
        minutes: 50,
        type: "lesson",
        kicker: "Control flow you can test",
        objectives: [
          "Route with Event(route=...) and always provide a DEFAULT_ROUTE.",
          "Fan out independent nodes and join their outputs by node name.",
          "Build a loop as a routed back-edge with an explicit bound."
        ],
        sections: [
          {
            type: "text",
            title: "Routing is an if-statement, not a prompt",
            body: [
              "A function node returns <code>Event(output=..., route=...)</code>. The next edge is a dictionary mapping route values to target nodes. Route values can be strings, numbers, or booleans. Add <code>DEFAULT_ROUTE</code> so an unexpected value lands somewhere safe instead of silently ending the run.",
              "This is the right place for policy thresholds. A model may classify intent; code decides what happens at $150 and where the $500 hard cap denies the request outright."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "A deterministic risk router",
            code: `from google.adk import Event, Workflow
from google.adk.workflow import DEFAULT_ROUTE


def risk_router(node_input: dict):
    """Choose the refund path from verified check results."""
    order = node_input["check_order"]
    policy = node_input["check_policy"]
    risk = node_input["check_fraud"]

    if not order["ok"]:
        return Event(output=node_input, route="CLARIFY")
    if not policy["eligible"] or risk["flagged"]:
        return Event(output=node_input, route="DENY")
    if policy["requires_approval"]:
        return Event(output=node_input, route="APPROVAL")
    return Event(output=node_input, route="AUTO")


root_agent = Workflow(
    name="refund_desk",
    edges=[
        ("START", normalize, (check_order, check_policy, check_fraud)),
        ((check_order, check_policy, check_fraud), join),
        (join, risk_router),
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
    ],
)`,
            caption: "Only the matching branch runs. DEFAULT_ROUTE is your safety net for route values you did not anticipate."
          },
          {
            type: "labs",
            labId: "router",
            title: "Lab · Run the Refund Router",
            body: "Open the Refund Router lab. Choose a case, step through normalize → parallel checks → JoinNode → router → action, and pause for approval when the case requires it."
          },
          {
            type: "code",
            language: "python",
            title: "Fan-out, JoinNode, and why not shared state",
            code: `from google.adk import Workflow
from google.adk.workflow import JoinNode

join = JoinNode(name="join_checks")

root_agent = Workflow(
    name="fanout_checks",
    edges=[
        ("START", normalize),
        (normalize, (check_order, check_policy, check_fraud)),  # fan-out
        ((check_order, check_policy, check_fraud), join),       # fan-in
        (join, risk_router),
        (risk_router, {"AUTO": auto_refund, DEFAULT_ROUTE: deny_refund}),
    ],
)`,
            caption: "JoinNode waits for all branches and hands the next node one dict keyed by predecessor name: {check_order: ..., check_policy: ..., check_fraud: ...}."
          },
          {
            type: "text",
            title: "Why join instead of racing on shared state",
            body: [
              "Three parallel branches writing the same state key is a race: the slowest write wins silently. A join keeps each branch under its own name and computes nothing itself. Use shared state only for facts that are independent and idempotent to write.",
              "Parallel nodes share one workflow run but may execute concurrently. Each branch gets the same input from <code>normalize</code>; if a branch needs a different slice, wrap a function that extracts it before calling the expensive node."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "A bounded loop: draft → review → revise or done",
            code: `from google.adk import Event, Workflow

MAX_ATTEMPTS = 3


def prepare(node_input: str) -> dict:
    return {"text": node_input, "attempt": 0}


def revise(node_input: dict) -> dict:
    return {
        "text": node_input["text"] + " Add a concrete next step.",
        "attempt": node_input["attempt"] + 1,
    }


def review(node_input: dict):
    long_enough = len(node_input["text"]) >= 120
    exhausted = node_input["attempt"] >= MAX_ATTEMPTS
    route = "DONE" if long_enough or exhausted else "REVISE"
    return Event(output=node_input, route=route)


def finish(node_input: dict) -> str:
    return node_input["text"]


root_agent = Workflow(
    name="bounded_refinement",
    edges=[
        ("START", prepare, revise, review),
        (review, {"REVISE": revise, "DONE": finish}),
    ],
)`,
            caption: "A cycle must include at least one routed edge; an unconditional cycle is rejected at build time. The graph runtime does not bound loops for you — MAX_ATTEMPTS in code does."
          },
          {
            type: "callout",
            tone: "warn",
            title: "The silent dead end",
            body: [
              "If a router emits a value that no outgoing edge matches and there is no <code>DEFAULT_ROUTE</code>, that branch can simply end without an error. Add the default explicitly and test an unknown route in a unit test."
            ]
          },
          {
            type: "table",
            title: "Routing vs. parallel tools",
            headers: ["Mechanism", "Who decides", "Best for"],
            rows: [
              ["Graph router + edge map", "Your code", "Policy thresholds, explicit approval paths, deterministic flows"],
              ["LLM chooses among tools", "The model", "Open-ended questions where the right lookup varies"],
              ["Fan-out + JoinNode", "Your graph", "Independent checks that should run concurrently"],
              ["Parallel function calls in one LLM turn", "The model", "Multiple independent lookups inside one agent turn"]
            ]
          }
        ],
        lab: {
          title: "Lab 10 · Build the three-branch router",
          intro: "Turn the refund decision into code and prove the fallback.",
          steps: [
            "In the Router Lab, run all three cases: $89 damaged, $420 damaged, $210 flagged. Predict the route before clicking Run.",
            "Add <code>join_checks = JoinNode(name=\"join_checks\")</code> and wire the fan-out/fan-in edges in your project.",
            "Implement <code>risk_router</code> with AUTO, APPROVAL, DENY, CLARIFY, and a DEFAULT_ROUTE.",
            "Write a unit test calling <code>risk_router</code> with an unknown combination and assert it returns a route covered by the edge map.",
            "Add the bounded review loop in a separate scratch workflow and prove it stops after three visits."
          ],
          success: "Every possible route value has a target, JoinNode bundles three named outputs, and the loop terminates even when the quality condition never passes."
        },
        quiz: [
          {
            q: "What does `JoinNode` output?",
            options: [
              "A merged string of all branch responses.",
              "A dict keyed by predecessor node name, containing each branch's output.",
              "The last branch that finished.",
              "Only the values written to shared state."
            ],
            answer: 1,
            why: "Join waits for all branches and packs outputs under their node names, avoiding shared-key races."
          },
          {
            q: "Why is `DEFAULT_ROUTE` important in a router edge map?",
            options: [
              "It speeds up the model.",
              "It catches route values not explicitly mapped, preventing a silent dead end.",
              "It makes the router run in parallel.",
              "It replaces the need for a router."
            ],
            answer: 1,
            why: "An unmatched route does not necessarily raise; a default gives you a deterministic safe path."
          },
          {
            q: "What bounds the draft/review loop in the example?",
            options: [
              "The graph runtime automatically stops cycles after five iterations.",
              "The `MAX_ATTEMPTS` check in the router's route decision.",
              "The model's context window.",
              "JoinNode."
            ],
            answer: 1,
            why: "Graph cycles are not automatically bounded. A code-level counter or condition must select the exit route."
          }
        ],
        sources: [
          { label: "Build graph routes", url: "https://adk.dev/graphs/routes/" },
          { label: "Graph-based workflows", url: "https://adk.dev/graphs/" },
          { label: "ADK 2 Orchestration codelab (fan-out, router, loops)", url: "https://codelabs.developers.google.com/adk2/instructions" }
        ],
        takeaway: "Keep thresholds in router functions, fan out independent checks to a JoinNode, and bound every back-edge in code."
      },

      {
        id: "w3d3",
        day: 13,
        title: "Human-in-the-loop and durable pauses",
        subtitle: "Pause for approval, resume without paying twice, and fail gracefully on retries.",
        minutes: 50,
        type: "lesson",
        kicker: "Pause, persist, resume",
        objectives: [
          "Use RequestInput to pause a graph workflow for human input.",
          "Enable resumability and resume an invocation without restarting completed work.",
          "Configure retries and timeouts on nodes and know what must propagate."
        ],
        sections: [
          {
            type: "text",
            title: "Graph HITL is a node, not a prompt trick",
            body: [
              "Sometimes the process must stop and wait: approve a $420 refund, confirm a medical detail, review a generated contract. A graph workflow can contain a human input node that yields <code>RequestInput</code>. It needs no model call, so the pause is deterministic and cheap.",
              "By default, the interrupted node is not re-run. The human's reply becomes that node's output and flows to the next node. If a parent node called a child via <code>ctx.run_node()</code>, the parent must set <code>rerun_on_resume=True</code> so it can rebuild and consume the child's reply from its checkpoint."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "A RequestInput pause",
            code: `from google.adk import Event, Workflow
from google.adk.events import RequestInput


def request_approval(node_input: dict):
    """Pause the workflow and send the case for a human decision."""
    yield RequestInput(
        message=(
            f"Approve a \${node_input['amount_usd']:.2f} refund for "
            f"order {node_input['order_id']}? Reply yes or no."
        ),
        payload=node_input,
    )


def finalize_decision(node_input) -> dict:
    """Receives the human reply as node_input."""
    text = str(node_input).strip().lower()
    return {"approved": text.startswith("y"), "reply": text}


root_agent = Workflow(
    name="approval_flow",
    edges=[
        ("START", build_case, request_approval, finalize_decision),
    ],
)`,
            caption: "The human reply becomes the next node's input. Store the case in state before pausing if subsequent nodes need it."
          },
          {
            type: "code",
            language: "python",
            title: "Make the run resumable",
            code: `from google.adk.apps import App, ResumabilityConfig
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService

app = App(
    name="northstar_desk",
    root_agent=root_agent,
    resumability_config=ResumabilityConfig(is_resumable=True),
)

runner = Runner(app=app, session_service=InMemorySessionService())

# First invocation pauses. Record its invocation_id from the event history.
# Later, resume the same invocation after the user supplies the reply:
async for event in runner.run_async(
    user_id="maya",
    session_id="case-1088",
    invocation_id="invocation-123",
):
    print(event)`,
            caption: "Resume requires the same app, user, session, and invocation ID. Use a persistent session service in production so the paused state survives process restarts."
          },
          {
            type: "callout",
            tone: "note",
            title: "Graph HITL vs. tool confirmation",
            body: [
              "Tool confirmation lives inside an LLM agent's tool call and is not supported with DatabaseSessionService or managed session services. Graph <code>RequestInput</code> is a node-level pause, works with resumable workflows, and can sit before a deterministic refund function — no model needed at the pause. For money movement in production, prefer the graph pause."
            ]
          },
          {
            type: "text",
            title: "Retries, timeouts, and checkpoints",
            body: [
              "ADK 2.x can retry failed nodes. Configure <code>RetryConfig(max_attempts=..., initial_delay=..., max_delay=..., backoff_factor=..., jitter=...)</code> on a node or workflow. Configure a per-node <code>timeout</code> so a stuck upstream API does not hold the run forever. Let transient exceptions propagate so the policy applies.",
              "Resumability checkpoints completed nodes. A paused task agent or a dynamic workflow node that called <code>ctx.run_node()</code> replays already-finished children from checkpoints instead of paying for them again. A plain leaf function does not rerun by default; its reply becomes the output."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "Retry and timeout on a flaky lookup",
            code: `from google.adk.workflow import node, RetryConfig


@node(
    retry_config=RetryConfig(
        max_attempts=3,
        initial_delay=0.5,
        max_delay=4.0,
        backoff_factor=2.0,
        jitter=0.2,
    ),
    timeout=8.0,
)
def check_order(node_input: dict) -> dict:
    """Call the order service. Transient 5xx/timeouts should raise."""
    ...`,
            caption: "Retry transient infrastructure faults. Return structured data for expected business outcomes such as not_found."
          },
          {
            type: "callout",
            tone: "warn",
            title: "Do not catch BaseException",
            body: [
              "ADK uses interrupts to pause for HITL. Catching <code>BaseException</code> in a tool or node can swallow the interrupt and break resumability. Catch only the specific, expected exceptions you can convert into useful data."
            ]
          }
        ],
        lab: {
          title: "Lab 11 · Pause a refund, then resume it",
          intro: "Make approval a real workflow state, not a chat message.",
          steps: [
            "Add the <code>request_approval</code> node after <code>risk_router</code>'s APPROVAL branch and wire its reply to a decision node.",
            "Wrap the workflow in an App with <code>ResumabilityConfig(is_resumable=True)</code>.",
            "Ask for a $420 refund in <code>adk web</code> (or the API server). Confirm the workflow pauses and shows a human input request.",
            "Reply <em>yes</em>. Confirm the run resumes at the decision node; check the trace shows no repeated check_order calls if those nodes completed before the pause.",
            "Reply <em>no</em> in a second run. Confirm the workflow takes the denial path and no refund is issued.",
            "Add a <code>RetryConfig(max_attempts=3)</code> and <code>timeout=8.0</code> to <code>check_order</code> and note which failures should not be retried."
          ],
          success: "The run pauses visibly, resumes from the same invocation, and the reject path moves no money."
        },
        quiz: [
          {
            q: "In a graph HITL node with the default `rerun_on_resume=False`, what happens after the human replies?",
            options: [
              "The node body reruns from the top.",
              "The reply becomes the node's output and flows to its successor.",
              "The whole workflow restarts from START.",
              "The workflow ignores the reply and continues with the original payload."
            ],
            answer: 1,
            why: "The default hand-off completes the interrupted node with the reply as output. Nodes that need to rerun use rerun_on_resume=True."
          },
          {
            q: "Why might a production graph approval be safer than tool confirmation?",
            options: [
              "Tool confirmation cannot show a dialog.",
              "Tool confirmation is documented as unsupported with DatabaseSessionService and managed session services, while graph HITL works with resumable workflows.",
              "Graph HITL does not need a human.",
              "Graph HITL bypasses the need for policy checks."
            ],
            answer: 1,
            why: "The session-service limitation is the deciding constraint for many managed deployments. Graph-level pauses also keep the refund function deterministic."
          },
          {
            q: "A node calls an external API that returns a 503 twice, then succeeds. What should the node do?",
            options: [
              "Catch Exception and return {} so the model guesses.",
              "Raise the error so RetryConfig can retry, with a timeout to bound the wait.",
              "Catch BaseException and return a refusal.",
              "Sleep forever until it succeeds."
            ],
            answer: 1,
            why: "Transient infrastructure failures should reach the configured retry policy. Structured data is for expected business outcomes."
          }
        ],
        sources: [
          { label: "Human input for agent workflows", url: "https://adk.dev/graphs/human-input/" },
          { label: "Resume stopped agents", url: "https://adk.dev/runtime/resume/" },
          { label: "Retries and timeouts in graphs", url: "https://adk.dev/graphs/retry/" }
        ],
        takeaway: "Make irreversible decisions explicit pause points. Use RequestInput for graph HITL, enable resumability, and let retries handle transient faults."
      },

      {
        id: "w3d4",
        day: 14,
        title: "Collaborative teams and dynamic workflows",
        subtitle: "Let the model pick a subset of specialists — or let code shape the work at runtime.",
        minutes: 50,
        type: "lesson",
        kicker: "Choose the right shape",
        objectives: [
          "Choose among chat, task, and single_turn delegation modes.",
          "Distinguish LLM transfer, AgentTool, and coordinator-managed teams.",
          "Write a dynamic workflow with a runtime-sized fan-out and an explicit recursion bound."
        ],
        sections: [
          {
            type: "text",
            title: "When the team is known but the request picks the subset",
            body: [
              "A support copilot may have access to billing, shipping, returns, and technical specialists. The team is fixed; the question decides who should answer. A coordinator agent with sub-agents can pick the relevant subset and synthesize their results — if the sub-agents are configured with the right mode.",
              "Modes go on sub-agents only, never on the root coordinator. <code>chat</code> is the default and hands the conversation to one specialist. <code>task</code> lets a specialist ask clarifying questions and returns automatically through an injected <code>finish_task</code> tool. <code>single_turn</code> never talks to the user, returns automatically, and can run several specialists in parallel."
            ]
          },
          {
            type: "table",
            title: "Collaboration modes",
            headers: ["Mode", "User interaction", "Returns to parent", "Parallel?", "Best for"],
            rows: [
              ["<code>chat</code> (default)", "Full conversation; specialist owns the thread", "Manual transfer back", "No", "Open-ended specialist takeover"],
              ["<code>task</code>", "Clarifying questions until fields are collected", "Automatic via <code>finish_task</code> with typed output", "No", "Intake, booking, onboarding, KYC"],
              ["<code>single_turn</code>", "None", "Automatic with result", "Yes", "Classify, extract, judge, research a sub-question"]
            ]
          },
          {
            type: "code",
            language: "python",
            title: "A coordinator with a single-turn specialist",
            code: `from pydantic import BaseModel
from google.adk import Agent


class ShippingInput(BaseModel):
    order_id: str
    city: str


class ShippingReport(BaseModel):
    order_id: str
    carrier: str
    status: str
    eta_days: int | None


shipping_agent = Agent(
    name="shipping_specialist",
    mode="single_turn",
    description="Checks carrier tracking and delivery estimates for one order.",
    input_schema=ShippingInput,
    output_schema=ShippingReport,
    instruction="Call the tracking tool and return a ShippingReport. Never guess an ETA.",
    tools=[fetch_shipping_status],
)

concierge = Agent(
    name="support_concierge",
    model="gemini-flash-latest",
    description="Routes support requests to the right specialist and synthesizes the answer.",
    instruction=(
        "Call only the specialists relevant to the customer's request. "
        "You may call several single_turn specialists in one turn. "
        "Synthesize their results into one concise answer. Never expose tool names."
    ),
    sub_agents=[shipping_agent],
)`,
            caption: "A single_turn sub-agent runs in its own isolated session branch. The coordinator must pass the full typed input; the specialist cannot see the coordinator's conversation."
          },
          {
            type: "callout",
            tone: "note",
            title: "AgentTool vs. sub-agent delegation",
            body: [
              "<code>AgentTool</code> wraps another agent as a callable tool; the parent stays in control and gets the result back. LLM transfer hands the conversation to a sub-agent. ADK 2's <code>mode</code> adds an explicit contract: <code>task</code> and <code>single_turn</code> agents return automatically. Use <code>chat</code> only when the specialist should own the conversation."
            ]
          },
          {
            type: "text",
            title: "Dynamic workflows: let the input decide the shape",
            body: [
              "Some work cannot be drawn ahead of time: split a research question into an unknown number of sub-questions, fan out, and synthesize. Dynamic workflows use ordinary Python control flow with <code>@node</code> and <code>ctx.run_node</code>. The static graph stays small; runtime decides width, depth, and loops.",
              "Two flags matter. <code>@node(parallel_worker=True)</code> runs one worker per item in a list. <code>rerun_on_resume=True</code> is mandatory on any node that calls <code>ctx.run_node</code>, because it must re-execute on resume to rebuild its dynamic children. Put retry and depth limits in code; dynamic power grows combinatorially."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "Runtime-sized fan-out with a depth bound",
            code: `from typing import Any
from google.adk import Context, Event, Workflow
from google.adk.workflow import node

MAX_DEPTH = 2


@node
def decompose(node_input: str) -> list[str]:
    """Pretend an LLM split the question into N sub-questions."""
    return [f"{node_input} — history", f"{node_input} — risks", f"{node_input} — next steps"]


@node(parallel_worker=True, rerun_on_resume=True)
async def research_item(ctx: Context, node_input: Any) -> dict:
    question = node_input["question"] if isinstance(node_input, dict) else str(node_input)
    depth = node_input.get("depth", 0) if isinstance(node_input, dict) else 0

    finding = await ctx.run_node(research_agent, node_input=question)

    children = []
    if depth < MAX_DEPTH and "risks" in question:
        # Recursive spawning is written by you, so the brake is written by you.
        child = await ctx.run_node(
            research_item, node_input={"question": question, "depth": depth + 1}
        )
        children.append(child)
    return {"question": question, "finding": finding, "children": children}


@node
def synthesize(node_input: list[dict]) -> str:
    return "\\n".join(str(item["finding"]) for item in node_input)


root_agent = Workflow(
    name="deep_research",
    edges=[("START", decompose, research_item, synthesize)],
)`,
            caption: "Width comes from the list length; depth comes from MAX_DEPTH. Without the guard, recursion and cost can explode."
          },
          {
            type: "labs",
            labId: "pattern-picker",
            title: "Lab · Choose the orchestration shape",
            body: "Open the Pattern Picker lab. For each product requirement, choose single agent, graph workflow, collaborative team, or dynamic workflow — then read why."
          },
          {
            type: "callout",
            tone: "warn",
            title: "Known limits worth designing around",
            body: [
              "<code>task</code> mode agents must be leaf agents; they cannot have sub-agents. Task and single-turn agents run in isolated session branches, so the coordinator must pass complete inputs. Graph workflows and dynamic workflows can be mixed, but do not assume every third-party integration supports every graph feature."
            ]
          }
        ],
        lab: {
          title: "Lab 12 · Pick the smallest shape that works",
          intro: "Most systems need one agent plus a graph; add teams and dynamics only when the problem demands them.",
          steps: [
            "Open the Pattern Picker lab and answer all five scenarios before reading the explanations.",
            "Write down one requirement from your own work for each of the four shapes.",
            "Add the <code>support_concierge</code> sketch to your project and test one single-turn specialist call in <code>adk web</code>.",
            "Inspect the trace: confirm the specialist runs in an isolated branch and returns to the coordinator.",
            "Run the dynamic fan-out example on a fixed list and confirm the worker output is a list in the original order."
          ],
          success: "You can justify each orchestration choice in one sentence and point to the trace that confirms the chosen mode."
        },
        quiz: [
          {
            q: "A coordinator should ask three specialists the same question without involving the user. Which mode fits?",
            options: [
              "<code>chat</code>",
              "<code>task</code>",
              "<code>single_turn</code>",
              "No mode; use only AgentTool."
            ],
            answer: 2,
            why: "single_turn needs no user interaction, returns automatically, and can execute several specialists in parallel."
          },
          {
            q: "An intake agent must ask for shoe size and width, then return a validated order. Which mode fits?",
            options: [
              "<code>chat</code>",
              "<code>task</code>",
              "<code>single_turn</code>",
              "A second root agent"
            ],
            answer: 1,
            why: "task allows clarifying user interaction and automatically returns via finish_task with a schema-validated result."
          },
          {
            q: "What must be true for a dynamic workflow node that calls `ctx.run_node()`?",
            options: [
              "It must set `rerun_on_resume=True` so it can rebuild and consume child results after a pause.",
              "It must be an LlmAgent.",
              "It must avoid resolving on resume.",
              "It must use JoinNode."
            ],
            answer: 0,
            why: "On resume, the parent re-executes and replays already-finished children from checkpoints. ADK requires rerun_on_resume=True for nodes that call ctx.run_node."
          }
        ],
        sources: [
          { label: "Build collaborative agent teams", url: "https://adk.dev/workflows/collaboration/" },
          { label: "Dynamic agent workflows", url: "https://adk.dev/graphs/dynamic/" },
          { label: "Workflows: patterns and collaboration", url: "https://adk.dev/workflows/" },
          { label: "ADK 2 Orchestration codelab", url: "https://codelabs.developers.google.com/adk2/instructions" }
        ],
        takeaway: "Use a graph when the flow is known, a collaborative team when the request chooses the specialists, and a dynamic workflow only when the shape depends on runtime data."
      },

      {
        id: "w3d5",
        day: 15,
        title: "Week 3 build: Refund Desk Workflow",
        subtitle: "Turn the guarded agent into a deterministic graph with a resumable approval branch.",
        minutes: 65,
        type: "build",
        kicker: "Weekly build",
        objectives: [
          "Build a graph that fans out three checks and routes refunds by policy.",
          "Pause for human approval with RequestInput and resume to the right branch.",
          "Keep model calls to the reasoning step and eliminate prompt-based control flow."
        ],
        sections: [
          {
            type: "text",
            title: "The brief",
            body: [
              "Northstar's refund desk now has a fixed process: parse the request, run order, policy, and risk checks in parallel, join the results, route to auto-refund, human approval, denial, or clarification, then let an LLM write the customer-facing reply from verified facts.",
              "Only one node needs a model: <code>compose_reply</code>. Everything that decides or moves money is code."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "northstar/refund_desk.py — complete Week 3 reference",
            code: `import os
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
    order_match = re.search(r"order\\D{0,6}(\\d{4})", text, re.IGNORECASE)
    amount_match = re.search(r"\\$\\s?(\\d+(?:\\.\\d+)?)", text)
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
            f"Approve a \${node_input['amount_usd']:.2f} refund for order "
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
)`,
            caption: "A full graph: fan-out, join, deterministic router, resumable approval, and one LLM at the end to write the answer."
          },
          {
            type: "code",
            language: "python",
            title: "Enable resumability for the desk",
            code: `from google.adk.apps import App, ResumabilityConfig

app = App(
    name="northstar_desk",
    root_agent=root_agent,
    resumability_config=ResumabilityConfig(is_resumable=True),
)`,
            caption: "Wrap the workflow in an App when you need resumability or global plugins. The same root_agent can still be run locally with adk web."
          },
          {
            type: "callout",
            tone: "tip",
            title: "What to show in your trace review",
            body: [
              "For a $420 request: three check nodes run, JoinNode bundles them, risk_router emits APPROVAL, request_approval pauses, the human replies yes, apply_approval emits APPROVED, auto_refund returns facts, and compose_reply writes one reply. Confirm compose_reply never decides the refund."
            ]
          }
        ],
        lab: {
          title: "Build 03 · Submit your Refund Desk Workflow",
          intro: "The goal is a graph you can explain without reading a prompt.",
          steps: [
            "Run three cases: $89 damaged (AUTO), $420 (APPROVAL → yes), $210 on flagged order 1099 (DENY).",
            "Run a missing-order case and confirm CLARIFY asks for the details.",
            "Reply no to an approval and confirm the REJECTED branch denies without issuing a refund ID.",
            "Inspect the trace and count model calls: only compose_reply should be an LLM step.",
            "Write one paragraph explaining why the fan-out uses JoinNode instead of three state writes.",
            "Record one limitation: what happens if normalize mis-parses a message, and how you would test it."
          ],
          success: "A reviewer can trace all three branches, see the pause resume, and verify that only the reply node calls a model."
        },
        quiz: [
          {
            q: "Why is `normalize` a function instead of an LLM agent?",
            options: [
              "Functions are always more accurate for everything.",
              "The parsing rules are deterministic and testable; using a model would add cost, latency, and nondeterminism to the flow's entry point.",
              "ADK does not allow an agent at START.",
              "Because RequestInput requires it."
            ],
            answer: 1,
            why: "For known formats, deterministic parsing is cheaper and testable. Use an LLM if the input is truly unstructured and evaluation shows the parser is insufficient."
          },
          {
            q: "What does `risk_router` write to state before routing to APPROVAL?",
            options: [
              "The final reply text.",
              "The pending case, so the decision node can combine it with the human's reply after the pause.",
              "The refund ID.",
              "Nothing; state is forbidden in routers."
            ],
            answer: 1,
            why: "The human reply becomes the approval node's output; the original case is needed later, so the router saves it under pending_case."
          },
          {
            q: "How many LLM calls should a complete AUTO-path run make in this design?",
            options: [
              "Zero; compose_reply is also deterministic.",
              "One: compose_reply.",
              "Three: one per check.",
              "Four: normalize, checks, and reply."
            ],
            answer: 1,
            why: "The checks and routing are functions. Only the customer-facing reply uses a model, which is the point of moving control flow into the graph."
          }
        ],
        sources: [
          { label: "Graph-based workflows", url: "https://adk.dev/graphs/" },
          { label: "Build graph routes", url: "https://adk.dev/graphs/routes/" },
          { label: "Human input for agent workflows", url: "https://adk.dev/graphs/human-input/" },
          { label: "Workflows collaboration modes", url: "https://adk.dev/workflows/collaboration/" }
        ],
        takeaway: "A refund desk is a graph, not a prompt. Fan out the checks, join the evidence, route in code, pause for humans, and let one model write the reply."
      }
    ]
  }
]);
