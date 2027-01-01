# ADK Field Guide

A four-week, browser-based course on Google's **Agent Development Kit (ADK) 2.x**, built around one evolving project: **Northstar Support Copilot**.

**Live tutorial:** https://ghostfusion.github.io/GoogleADKTutorial/

![ADK Field Guide live agent chat widget](docs/screenshot.png)

- **20 daily lessons**, five per week, with objectives, code, traces, quizzes, and source notes.
- **6 interactive labs** that make the runtime visible without an API key or network call.
- **60 quiz questions**, local progress/notes persistence, and a Markdown progress export.
- **1 capstone** with a target architecture, deliverables, rubric, and 12-item checklist.
- **1 runnable reference implementation** in `reference/`, verified against `google-adk==2.17.1`.
- **1 research dossier** in the app and in [`RESEARCH.md`](RESEARCH.md).

Course target and verification date: **ADK Python 2.17.1**, verified **December 31, 2026**.

## Quick start

Requires Python 3.11+ for the tutorial server; it uses only the standard library.

```bash
python main.py
```

This serves `http://127.0.0.1:8000/` and opens it in your browser. Options:

```bash
python main.py --port 8080
python main.py --port 8080 --no-browser
```

You can also use any static server from the project root:

```bash
python -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

No API key, build step, or package install is needed to use the browser course. All fonts and scripts are local.

## What is in the browser course

| Route | What it contains |
| --- | --- |
| `#/` | Course overview, four-week map, and progress ring |
| `#/course` | All 20 lessons grouped by week |
| `#/lesson/<id>` | One day: objectives, explanation, code, lab, quiz, field note, sources, takeaway |
| `#/labs` | Lab index and six concept simulators |
| `#/labs/event-loop` | Step one turn: tool call → tool result → model reply → state commit |
| `#/labs/state-scope` | Session, user, app, temp scopes; new session, switch user, restart, database mode |
| `#/labs/router` | Fan-out checks, `JoinNode`, `AUTO`/`APPROVAL`/`DENY`/`CLARIFY`, human pause and resume |
| `#/labs/pattern-picker` | Score a scenario against single agent, workflow, dynamic workflow, and collaborative team |
| `#/labs/eval` | Eval Gate: trajectory and response thresholds, literal vs semantic judge |
| `#/labs/deploy-compass` | Runtime choice tradeoffs: Agent Runtime, Cloud Run, GKE, local |
| `#/capstone` | Architecture, six deliverables, checklist, rubric, report export |
| `#/research` | Findings, stale claims, and grouped sources |

Progress, quiz answers, lab checkboxes, capstone checks, and field notes are stored in `localStorage` under `adk-field-guide-v1`. Nothing is sent to a server. The capstone page exports the current state as Markdown and can reset it.

## Four-week syllabus

The same fictional company, Northstar Outdoors, runs through every week: week 1 builds a triage agent, week 2 adds state and guardrails, week 3 replaces prompt choreography with a graph workflow, and week 4 evaluates and hardens the capstone.

### Week 1 — Foundations
Model + instruction + tools. Ship a support triage agent.

1. Meet ADK 2: the agent runtime
2. The event loop, made visible
3. Tools are contracts
4. Instructions, models, and structured output
5. Week 1 build: Support Triage Agent

### Week 2 — State & Guardrails
Memory, callbacks, consent. Ship a guarded refund agent.

6. Sessions, state, and the prefix rule
7. Callbacks: control points without subclassing
8. Safety and human confirmation
9. Memory, artifacts, and context engineering
10. Week 2 build: Guarded Refund Agent

### Week 3 — Orchestration
Graphs, routes, teams. Ship the Refund Desk Workflow.

11. Graph workflows: draw the control flow
12. Routes, fan-out/join, and bounded loops
13. Human-in-the-loop and durable pauses
14. Collaborative teams and dynamic workflows
15. Week 3 build: Refund Desk Workflow

### Week 4 — Production
Eval, traces, deploy. Ship and defend the capstone.

16. Evaluation that gates changes
17. Observability: traces, metrics, and the cost of a turn
18. Security, interop, and choosing a runtime
19. Capstone sprint: build, evaluate, harden
20. Capstone review and what to learn next

## Interactive labs

The labs are deterministic in-browser simulations, not calls to a live model. They are designed to make one concept each inspectable, resettable, and safe to break.

| Lab | Concept | What to try |
| --- | --- | --- |
| Event Loop | One turn at a time | Step through invocation → model events → tool results → state commit; switch to the approval case and watch the pause; try the injection case and watch code block it |
| State Scope | Where state lives | Write all four key types, start a new session, switch users, restart the server; compare in-memory and database modes |
| Refund Router | Code decides control flow | Run order `1042` (`AUTO`), `1088` (`APPROVAL`), `1099` (`DENY`), and missing details (`CLARIFY`); pause, approve/reject, and inspect the run log |
| Pattern Picker | Pick the simplest orchestration | Score fixed steps vs model-chosen steps vs changing teams; see why a deterministic workflow usually wins for known refund rules |
| Eval Gate | Evaluation as a gate | Change trajectory and response thresholds; compare a literal judge with a semantic rubric judge; fail a run before it reaches users |
| Deploy Compass | Runtime tradeoffs | Try local demo, managed runtime, and high-control container scenarios; read the recommendation and the tradeoff it accepts |

## Capstone

**Northstar Support Copilot** must triage a request, look up the order, apply a deterministic refund policy, enforce the `$150` human-approval threshold and `$500` hard cap in code, pause for approval through `RequestInput`, deny ineligible or fraud-flagged requests, and produce a grounded reply with a trace and an evaluation suite.

The capstone page includes:

- Target architecture diagram: deterministic checks fan out to a `JoinNode`, `risk_router` selects a route, and one final LLM node writes the reply.
- Six deliverables: working agent package, orchestration map, safety memo, evaluation set, observability plan, and a five-minute demo.
- A 12-item definition-of-done checklist with local progress.
- A four-level rubric across six axes.
- Markdown export of all course progress.

## Runnable reference implementation

`reference/northstar/` contains the complete Week 3 graph from the course as a runnable ADK project: 13 nodes, 20 edges, 11 model-free tests.

### Agent Runtime deployment

The reference is also deployed to Vertex AI Agent Runtime (Agent Engine) in `us-central1`:

When enabled, the home page includes a **Test the deployed Northstar agent** chat widget. It calls a small public Cloud Run proxy in `chat-proxy/` (`northstar-chat-proxy`), which authenticates to Agent Runtime server-side and handles `RequestInput` approval pauses. Users can try order `1042` (auto refund), `1088` (human approval), and `1099` (denied).

> **Note:** The chat widget is a public demo proxy, responses may take a few seconds, and requests may be rate-limited (10 messages/min per IP). Don’t send personal data.

> **Status:** The live preview is disabled and the Cloud Run proxy service (`northstar-chat-proxy`) has been deleted. The widget makes no Vertex AI calls, and the proxy service account no longer has `roles/aiplatform.user`. To re-enable, redeploy the proxy from `chat-proxy/` (see `chat-proxy/README.md`), restore `roles/aiplatform.user` to its service account, and restore the endpoint in `assets/data/meta.js` with `enabled: true`.

- **Agent Runtime:** `projects/604625787895/locations/us-central1/reasoningEngines/1989708952094375936`
- **Project:** `gen-lang-client-0223527689` (Gemini Project)
- **Console:** https://console.cloud.google.com/vertex-ai/agents/agent-engines/locations/us-central1/agent-engines/1989708952094375936?project=gen-lang-client-0223527689

Redeploy from `reference/` with `agents-cli deploy --project=gen-lang-client-0223527689 --region=us-central1 --no-confirm-project --no-wait`.

### Run locally

```bash
cd reference
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install "google-adk==2.17.1"
copy northstar\.env.example northstar\.env
# set GOOGLE_CLOUD_PROJECT or use the commented Gemini API alternative
adk web northstar
```

Run the tests without a model or key:

```bash
python -m unittest discover -s tests -v
```

See [`reference/README.md`](reference/README.md) for the route table, sample inputs, and assumptions. The reference is optional; the browser course does not import it.

## Research and version basis

Research is primary-source first: official docs, release notes, package metadata, and the installed package, with independent reviews used for corroboration and failure modes.

| Fact | Value at verification |
| --- | --- |
| PyPI `google-adk` | `2.17.1` |
| Python requirement | `>=3.11` |
| ADK Python 2.0 GA | May 19, 2026 |
| `google/adk-python` v2.17.1 release | December 17, 2026 |
| Maintained 1.x release | v1.40.0, December 18, 2026 |
| GitHub stars | 22,898 |
| License | Apache-2.0 |
| `google/agents-cli` | v1.19.0 stable; v2.0.0 alpha |
| Languages listed for ADK 2.0 | Python, TypeScript, Go, Java, Kotlin |
| Official pages fetched | 78 |
| URLs cited across lessons and dossier | 58; all returned HTTP 200 on December 31, 2026 |

Key findings taught in the course:

- **ADK 2 uses a graph workflow runtime.** Agents, tools, and Python functions are nodes; edges define control flow; `START` is the entry point. Legacy `_run_async_impl()` overrides are bypassed by the 2.x engine.
- **Version skew is real.** Python is the reference implementation and has the deepest evaluation/cloud tooling; non-Python feature matrices differ. Pin the SDK version you test.
- **Guardrails belong in code.** Tool confirmation pauses a call, but the docs note it is not supported with DatabaseSessionService or VertexAiSessionService; pair confirmation with in-tool policy, callbacks, or deterministic routing.
- **Evaluate trajectories, not just prose.** ADK ships exact/in-order/any-order trajectory criteria, response matching, rubric scoring, groundedness, safety, and user simulation. Token and call counts are informational efficiency metrics.
- **MCP and A2A are integration boundaries, not orchestration substitutes.** Use a Workflow when your control flow is known; use MCP for tools and A2A for cross-stack agents.
- **Old tutorials go stale quickly.** Claims that ADK 2 supports only Python/Go, that Python 3.10 is enough, or that custom execution should override `_run_async_impl()` are outdated for 2.17.1.

The full dossier, stale-claim table, and source notes are in the app at `#/research` and in [`RESEARCH.md`](RESEARCH.md).

## Project layout

```text
.
├── index.html                  # app shell
├── main.py                     # local static server and browser opener
├── README.md
├── RESEARCH.md
├── assets/
│   ├── styles.css              # responsive editorial design system
│   ├── app.js                  # hash router, lessons, quiz, progress, export
│   ├── labs.js                 # six deterministic lab simulators
│   ├── data/
│   │   ├── meta.js             # course metadata, research dossier, capstone
│   │   ├── week1.js            # days 1–5
│   │   ├── week2.js            # days 6–10
│   │   ├── week3.js            # days 11–15
│   │   └── week4.js            # days 16–20
│   └── fonts/                  # local WOFF2: Bricolage Grotesque, Newsreader, JetBrains Mono
└── reference/
    ├── README.md
    ├── northstar/
    │   ├── __init__.py
    │   ├── agent.py            # ADK web entrypoint
    │   ├── refund_desk.py      # workflow, policy, routing, approval
    │   └── .env.example
    └── tests/
        └── test_policy.py      # model-free policy and router tests
```

The pre-existing project files (`.venv/`, `.idea/`, `pyproject.toml`, `uv.lock`, `.python-version`) were left in place. `main.py` now serves the tutorial instead of the original placeholder.

## Verification notes

Checked on December 31, 2026:

- `node --check` passed for `assets/app.js`, `assets/labs.js`, and all five `assets/data/*.js` files.
- Browser crawl of all 30 routes (home, 20 lessons, lab index, six labs, capstone, research): zero route failures, zero page errors, zero console errors.
- Lab branches verified: event-loop injection/approval/refund, router `AUTO`/`APPROVAL`/`DENY`/risk, state-scope in-memory and database restart behavior, eval-gate threshold/judge behavior, pattern-picker scoring, deploy-compass recommendations.
- Persistence verified across reload: lesson completion, quiz answer, lab checkbox, field note, and capstone check; report export produced a 3,110-byte Markdown file with the expected sections.
- Mobile checked at 390px and 320px across all 30 routes: no horizontal overflow or expanded layout viewport; menu/sidebar open and Escape-close behavior verified.
- Every cited external URL returned HTTP 200; all internal hash links resolved; all external links use `target="_blank"` with `noopener noreferrer`.
- `ruff check main.py reference/` passed.
- Reference implementation: 11 model-free unit tests passed; graph has 13 nodes and 20 edges; `adk web northstar` loaded the agent and `/list-apps` returned `["northstar"]` (startup check used a placeholder key; no live model call was made).

## Limits

- The six browser labs are concept simulators, not the ADK runtime. Use the `reference/` project or your own `adk web` project to run real agents.
- The reference's final `compose_reply` node needs a valid Gemini API key. The deterministic checks and routing tests do not.
- Version-specific behavior is marked in the lessons. Re-verify release notes and APIs before upgrading past `google-adk==2.17.1`.
- This is educational material. Northstar Outdoors is fictional; nothing here moves real money.
