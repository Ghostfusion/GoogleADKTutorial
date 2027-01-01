# Research dossier

Research cut-off and verification date: **December 31, 2026**. Course target: **`google-adk==2.17.1`**. The same content is presented interactively at `#/research` in the tutorial.

## Method

1. Read the official documentation index at [`adk.dev/llms.txt`](https://adk.dev/llms.txt) and fetched 78 official pages across building agents, graph and dynamic workflows, sessions/state, callbacks, safety, evaluation, observability, deployment, and resumability.
2. Checked live release metadata for `google/adk-python`, `google/agents-cli`, PyPI, and GitHub on December 31, 2026.
3. Installed `google-adk==2.17.1` in a clean Python 3.12 environment and verified the APIs taught here: `Agent`, `Workflow`, `Event`, `JoinNode`, `DEFAULT_ROUTE`, `RequestInput`, `FunctionTool`, `ToolContext`, `Runner`, `InMemorySessionService`, `App`, `ResumabilityConfig`, `EvalConfig`, and `ToolConfirmation`.
4. Extracted the Week 1, Week 2, and Week 3 reference code from the lessons and ran the deterministic parts without a model. The Week 3 reference is shipped in [`reference/`](reference/README.md).
5. Compared official claims with independent hands-on reviews and practitioner write-ups. Claims are taught as fact only when supported by a primary source or a reproducible check; all 58 URLs cited across lessons and this dossier returned HTTP 200 on the verification date.

## Version snapshot

| Item | Value at verification |
| --- | --- |
| PyPI `google-adk` latest | `2.17.1` |
| PyPI Python requirement | `>=3.11` |
| ADK Python 2.0 GA | May 19, 2026 |
| `google/adk-python` v2.17.1 | December 17, 2026 |
| Maintained 1.x release | v1.40.0, December 18, 2026 |
| GitHub stars | 22,898 |
| License | Apache-2.0 |
| `google/agents-cli` | v1.19.0 stable; v2.0.0 alpha |
| Languages listed for ADK 2.0 | Python, TypeScript, Go, Java, Kotlin |

## Findings

### 1. ADK 2.x is mature, fast-moving, and still maintains 1.x

On December 31, 2026, PyPI reported `google-adk 2.17.1` and required Python ≥ 3.11. GitHub showed v2.17.1 and v2.17.0 released December 17, plus v1.40.0 on December 18 for teams not ready to migrate. ADK Python 2.0 reached GA on May 19, 2026.

### 2. ADK 2.0 replaced the hierarchical executor with a graph `Workflow` runtime

Agents, tools, and plain Python functions are nodes. Edges define flow. `START` is the entry point. Agents inherit from `BaseNode`, and the engine controls event emission, routing, retries, and resume. Deterministic graphs, dynamic Python orchestration, and collaborative teams share one runtime.

### 3. Five languages, with real version skew

The official ADK 2.0 page lists Python, TypeScript, Go, Java, and Kotlin at v2.0.0, and Google's October 13, 2026 Cloud Blog post documents all five. Feature matrices still differ: Python is the reference implementation with the deepest evaluation and cloud integrations. Pin the SDK version you actually test.

### 4. Old ADK 1.x patterns can fail silently in 2.x

Custom execution overrides such as `_run_async_impl()` are bypassed by the 2.x graph engine. Appending events directly to `session.events` breaks determinism. Catching `Exception` or `BaseException` inside tools can swallow retries or human-in-the-loop interrupts. Event payloads gained `node_info` and `output`, so rigid custom session schemas need migration.

### 5. Evaluate the trajectory as well as the answer

ADK ships criteria for exact, in-order, or any-order tool trajectories; ROUGE-1 and LLM-judged response matching; rubric-based quality; groundedness; safety; and multi-turn user simulation. Token count, model calls, tool calls, and duration are informational efficiency metrics that never fail a case.

### 6. Guardrails belong in code, not only in the prompt

ADK documents in-tool policies, callbacks and plugins, tool confirmation, least-privilege auth, sandboxed code execution, tracing, and network perimeters. Tool confirmation pauses a tool call, but the docs note it is not supported with `DatabaseSessionService` or some managed session services — a constraint to design around.

### 7. MCP is how tools plug in; A2A is how agents talk across stacks

ADK consumes MCP servers through `McpToolset` and can expose ADK tools or apps as MCP servers. A2A lets an agent call remote agents over HTTP across languages and frameworks. Neither replaces internal orchestration: use a `Workflow` when the control flow is yours.

### 8. Independent reviews agree on power and learning curve

InfoWorld called ADK "capable and mostly complete" with better tooling than Amazon Bedrock AgentCore, but flagged a significant learning curve and thinner non-Python examples. Practitioner write-ups highlight the same sharp edges: version drift, state scope mistakes, over-eager LLM orchestration, and evaluation treated as an afterthought.

## Claims already stale

| Claim | Reality at verification |
| --- | --- |
| "ADK 2.x only supports Python and Go." | Outdated. The official ADK 2.0 release page and October 2026 Google Cloud post list Python, TypeScript, Go, Java, and Kotlin. Feature depth still varies by language. |
| "Python 3.10+ is all you need for ADK 2.x." | PyPI metadata for `google-adk 2.17.1` requires Python ≥ 3.11. Use 3.11–3.13 for the smoothest experience; verify wheels before pinning 3.14. |
| "Override `_run_async_impl()` to add custom orchestration." | That is the 1.x pattern. In 2.x the graph engine bypasses legacy execution overrides. Use callbacks, custom nodes, or Workflow edges. |
| "Ask the LLM to decide the whole workflow." | ADK 2.x exists to keep predictable steps in code. Use a function or router edge when the rule is deterministic; spend model calls on reasoning. |

## Reproducible checks

- Installed `google-adk==2.17.1` under Python 3.12.10; imported every API listed under Method.
- Extracted and imported the Week 1, Week 2, and Week 3 reference code. Week 1: `LlmAgent` triage; Week 2: `LlmAgent` guarded refund; Week 3: `Workflow` with 13 nodes and 20 edges.
- Verified model-free policy boundaries: `$150` triggers approval; `$150.01` requires approval; `$500` on an `$89` order is ineligible.
- Verified Week 3 routing: order `1042`/`$89`/damaged → `AUTO`; `1088`/`$420`/damaged → `APPROVAL` and writes `pending_case`; `1099`/`$210`/damaged → `DENY`; missing details → `CLARIFY`; above `$500` → `DENY` before approval.
- `reference/` tests: 11 model-free tests pass. `adk web northstar` starts and `/list-apps` returns `["northstar"]`; this startup check used a placeholder key and made no live model call.
- All 58 cited URLs returned HTTP 200.

## Sources

### Official documentation

- [ADK documentation index (llms.txt)](https://adk.dev/llms.txt) — Canonical map of every ADK page; starting point for the research.
- [Welcome to ADK 2.0](https://adk.dev/2.0/) — Graph workflows, dynamic workflows, collaborative workflows; five-language availability.
- [ADK Python 2.0 release & migration](https://adk.dev/2.0/adk-python/) — GA date, breaking changes, event schema, BaseAgent → BaseNode, retry/HITL pitfalls.
- [Python quickstart](https://adk.dev/get-started/python/) — adk create, root_agent, .env, adk run, adk web.
- [Agents CLI quickstart](https://adk.dev/get-started/agents-cli/) — Scaffold, playground, eval, deploy workflow for coding agents.
- [Graph-based agent workflows](https://adk.dev/graphs/) — Workflow, edges, START, nodes, known limitations.
- [Build graph routes](https://adk.dev/graphs/routes/) — Event routes, route maps, fan-out/fan-in, function nodes.
- [Dynamic workflows](https://adk.dev/graphs/dynamic/) — @node, ctx.run_node, parallel_worker, checkpointing.
- [Collaborative agent teams](https://adk.dev/workflows/collaboration/) — chat / task / single_turn modes and return semantics.
- [Human input for workflows](https://adk.dev/graphs/human-input/) — RequestInput, payload, response_schema, rerun_on_resume.
- [Sessions, state, and memory](https://adk.dev/sessions/) — Session vs state vs memory; state prefixes and services.
- [Callbacks](https://adk.dev/callbacks/) — Lifecycle hooks, guardrails, short-circuiting, best practices.
- [Tool confirmation](https://adk.dev/tools-custom/confirmation/) — Boolean and advanced confirmation; session-service limitations.
- [MCP tools](https://adk.dev/tools-custom/mcp-tools/) — McpToolset, agent-as-MCP-server, context-bloat tradeoffs.
- [A2A protocol](https://adk.dev/a2a/) — Exposing and consuming remote agents over A2A.
- [Why evaluate agents](https://adk.dev/evaluate/) — Trajectory vs response, test files vs evalsets, CLI and UI.
- [Evaluation criteria](https://adk.dev/evaluate/criteria/) — All criteria, thresholds, match types, efficiency metrics.
- [User simulation](https://adk.dev/evaluate/user-sim/) — ConversationScenario, personas, multi-turn evals.
- [Deploying your agent](https://adk.dev/deploy/) — Agent Runtime, Cloud Run, GKE, container-friendly infrastructure.
- [Observability & traces](https://adk.dev/observability/traces/) — OTel GenAI semantic conventions, span schema, exporters, content capture cautions.
- [Safety and security](https://adk.dev/safety/) — Identity, in-tool guardrails, callbacks/plugins, sandbox, network controls.
- [Resume stopped agents](https://adk.dev/runtime/resume/) — ResumabilityConfig, invocation IDs, long-running tools and confirmations.
- [Agent Config](https://adk.dev/agents/config/) — YAML agents with adk create --type=config.

### Google Codelabs & Cloud Blog

- [ADK 2 Orchestration: Graph, Collaborative & Dynamic Workflows](https://codelabs.developers.google.com/adk2/instructions) — Hands-on ladder from one agent to all three ADK 2 orchestration pillars; version-pinning caution.
- [Evaluating Agents with ADK](https://codelabs.developers.google.com/adk-eval/instructions) — Golden datasets, trace inspection, test_config.json, CI integration.
- [One Agent Development Kit, five languages](https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages) — Google Cloud Blog, October 13, 2026; language-specific tool and workflow patterns.
- [Decision models in ADK](https://cloud.google.com/blog/topics/developers-practitioners/decision-models-in-adk) — Classifier API for cheap routing decisions without full LLM calls.

### Releases, repositories & package metadata

- [google/adk-python on GitHub](https://github.com/google/adk-python) — Apache-2.0 source, samples, issues; 22,898 stars on December 31, 2026.
- [google/adk-python releases](https://github.com/google/adk-python/releases) — v2.17.1 and v1.40.0 release notes; security hardening and feature history.
- [google-adk on PyPI](https://pypi.org/project/google-adk/) — Version 2.17.1; requires Python ≥ 3.11.
- [google/agents-cli](https://github.com/google/agents-cli) — Scaffold, evaluate, deploy, observe toolchain; v1.19.0 stable, 2.0 alpha.
- [Agents CLI quickstart tutorial](https://google.github.io/agents-cli/guide/quickstart-tutorial/) — Coding-agent-driven build → evaluate → deploy workflow.

### Independent analysis

- [InfoWorld: Hands-on with the Google Agent Development Kit](https://www.infoworld.com/article/4153857/hands-on-with-the-google-agent-development-kit.html) — April 13, 2026 review; capable framework, learning curve, thinner non-Python samples.
- [DataAspirant: Google ADK Tutorial (2026)](https://dataaspirant.com/blog/google-adk-tutorial/) — Updated November 5, 2026; practical pitfalls, framework comparison, migration traps. Some language/version claims are already stale.
- [Hexcursion: Google ADK, drawn out](https://hexcursion.com/blog/google-adk-explained) — October 7, 2026; runnable ADK 2.11 walkthrough of events, state, memory, transfers, fan-out/join, routing, and HITL.
- [Anthony Wang: Evaluating multi-agent systems with ADK](https://anthonywang.cc/writing/evaluating-multi-agent-systems-adk/) — July 13, 2026; trace-first eval loop, deterministic checks before LLM judges, common failure modes.
