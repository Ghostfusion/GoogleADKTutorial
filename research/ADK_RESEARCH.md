# Google ADK — Research Brief

Research date: **2026-12-31**. Scope: building the 4-week interactive tutorial in `tutorial/` and labs in `labs/`. Primary sources are official ADK docs, Google engineering blogs, PyPI metadata, and Google codelabs. Community posts were used only to find questions; the course teaches the official model.

## 1. Current state (as of this research pass)

| Fact | Finding | Evidence |
|---|---|---|
| Framework | Google ADK is an open-source, code-first toolkit to build, evaluate, and deploy agents. | https://adk.dev/ , https://pypi.org/project/google-adk/ |
| Major version | **ADK 2.0** is GA; Python 2.0 GA date: **May 19, 2026**. The 2.0 runtime executes agents as nodes in a graph-based workflow engine. | https://adk.dev/2.0/adk-python/index.md |
| Latest PyPI release observed | `google-adk` **2.17.1**. PyPI metadata lists Python 3.11+ classifiers; the Python quickstart still says Python 3.10+. The course asks for **Python 3.11+** to stay inside the stricter bound. | https://pypi.org/pypi/google-adk/json |
| Languages | Python, TypeScript, Go, Java, and Kotlin are native ADK implementations; Java 2.0 and Kotlin 2.0 shipped in December 2026. | https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages ; https://developers.googleblog.com/announcing-adk-for-java-20-graph-based-workflows-for-production-jvm-agents/ |
| Interop | Every language has an MCP client; A2A lets remote agents communicate across languages and frameworks. | https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages |
| Debug UI | `adk web` is for development only; it includes chat, sessions, state inspection, event history, evaluation, and trace views. | https://adk.dev/runtime/web-interface/index.md |
| Production UI | Do not ship ADK Web as the production frontend. Deploy the API server or a custom FastAPI app. | https://adk.dev/runtime/web-interface/index.md , https://adk.dev/deploy/cloud-run/index.md |

## 2. The ADK 2.0 idea: put reasoning where it belongs

Google's own rationale for 2.0 is structural: LLMs are poor at deterministic orchestration (routing, scheduling, retries) and good at unstructured reasoning (interpreting an email, classifying a complaint, drafting a response). ADK 2.0 separates those concerns:

- **Graph-based Workflows**: typed nodes and edges, explicit `START`, conditional routing, parallel fan-out/fan-in, retries, nested workflows. Best when the process is known in advance.
- **Dynamic Workflows**: ordinary code (`while`, conditionals, recursion) drives workflow nodes, with automatic checkpointing for resumability. Best when control flow is too complex for a static graph.
- **Collaborative Agents**: a coordinator delegates to sub-agents using modes: `chat` (interactive, manual return), `task` (can ask clarifying questions, auto-return), `single_turn` (no user interaction, auto-return, parallelizable).
- **Template workflows** (`SequentialAgent`, `ParallelAgent`, `LoopAgent`) still exist, but official docs mark them deprecated in favor of graph/dynamic workflows for Python, TypeScript, Go, and Kotlin.

Evidence: https://adk.dev/2.0/index.md , https://adk.dev/graphs/index.md , https://adk.dev/graphs/dynamic/index.md , https://adk.dev/workflows/collaboration/index.md , https://adk.dev/agents/workflow-agents/index.md , https://developers.googleblog.com/why-we-built-adk-20/

**Teaching takeaway:** the first architecture question is not "which model?" It is "which decisions must be deterministic, and which need language reasoning?" The course repeats this heuristic in every week.

## 3. Core API and project model

Official Python quickstart:

```bash
pip install google-adk
adk create my_agent
adk run my_agent
adk web
```

An agent project contains `agent.py` exposing `root_agent`, plus `__init__.py` and `.env`. The model name used throughout current docs is `gemini-flash-latest`; Google AI Studio uses `GOOGLE_API_KEY`, while Google Cloud uses project/location/Vertex environment settings.

Evidence: https://adk.dev/get-started/python/index.md

ADK 2.0 breaking changes that matter to readers:

- `Event` gains `node_info` and `output`; custom rigid session tables and strict JSON validators must be updated.
- `BaseAgent` subclasses `BaseNode`; legacy overrides like `_run_async_impl()` are bypassed by the workflow engine. Use `before_agent_callback` / `after_agent_callback` for custom lifecycle logic.
- Do not append events to the session directly in 2.0.
- Broad `except Exception` inside tools masks framework retries; catching `BaseException` breaks human-in-the-loop interruption.

Evidence: https://adk.dev/2.0/adk-python/index.md

The course is Python-first. Other language runtimes are introduced as an architectural choice, not as lab requirements.

## 4. Tools: the contract between a model and your code

- Plain Python functions become `FunctionTool`s automatically. ADK builds the declaration from signature, type hints, defaults, and docstring.
- A parameter is required when it has a type hint and no default. `Optional[T]` alone does not make it optional; add `= None`.
- Parameters typed `ToolContext` are injected by ADK and hidden from the LLM. Tools can read/write `state`, access actions, and use artifacts/memory.
- Return JSON-serializable data; clear docstrings describe *what*, *when*, and each argument.
- `*args` / `**kwargs` are ignored for schema generation.
- Confirmation: `FunctionTool(fn, require_confirmation=True)` or a predicate. Advanced confirmation uses `tool_context.request_confirmation(...)`.
- `google_search` is model-internal grounding, not an ordinary function tool; mixing it with function tools disables automatic function calling for all tools in some versions. Prefer sub-agent architecture when combining.

Evidence: https://adk.dev/tools-custom/function-tools/index.md , https://adk.dev/tools-custom/confirmation/index.md

**Teaching takeaway:** tool design is prompt design. The model sees the declaration, not your implementation.

## 5. Context: sessions, state, memory, artifacts

- `Session` = one conversation thread, containing `events` and `state`.
- `State` is a serializable key-value scratchpad. Prefixes define scope: no prefix = session, `user:` = user across sessions in the app, `app:` = all users/sessions, `temp:` = current invocation only.
- `SessionService` manages sessions; `InMemorySessionService` is dev-only and loses data on restart. `DatabaseSessionService` and `VertexAiSessionService` persist.
- `MemoryService` is cross-session searchable knowledge, not a transcript.
- `Artifacts` store files/blobs (e.g., PDFs, images), not chat state.
- `{key}` in an instruction injects session state; use `{key?}` for optional keys or an `InstructionProvider` for literal braces.

Evidence: https://adk.dev/sessions/index.md , https://adk.dev/sessions/state/index.md

## 6. Callbacks, plugins, and safety

Callbacks give interception points: before/after agent, model, and tool. Returning `None` continues; returning a response object can skip or replace the default step.

- `before_model_callback` can block input or return a cached response.
- `after_model_callback` can sanitize output.
- `before_tool_callback` can reject arguments or short-circuit a tool.
- `after_tool_callback` can standardize results.
- `after_agent_callback` appends content; it does not replace the agent output.

Plugins are global hooks for cross-cutting controls such as logging and guardrails; Google recommends plugins over per-agent callbacks for security policies at scale.

Safety is layered: identity and auth (agent identity vs user OAuth), in-tool policy checks, built-in model safety, callbacks/plugins, safety-model screening, sandboxed code execution, evaluation/tracing, and network boundaries (VPC-SC). Prompt injection is both direct and indirect (through tool output).

Evidence: https://adk.dev/callbacks/index.md , https://adk.dev/safety/index.md , https://adk.dev/integrations/model-armor/index.md

**Teaching takeaway:** guardrails are not a paragraph in the system prompt. A guardrail is executable code, scoped permissions, or a deterministic workflow path.

## 7. MCP, OpenAPI, A2A, A2UI

- **MCP**: `McpToolset` connects an agent to local (stdio) or remote (HTTP/SSE) MCP servers. Install `google-adk[mcp]`. Define the toolset synchronously for deployed agents.
- **OpenAPI**: `OpenAPIToolset` turns a spec into tools.
- **MCP vs AgentTool trade-off**: direct MCP tools are cheaper and predictable, but every schema/output enters the primary context. Using an autonomous sub-agent as a tool isolates exploratory reasoning and large outputs, at the cost of latency and more model calls.
- **A2A**: agents can be exposed as A2A services and consumed as remote agents.
- **A2UI**: declarative agent UI components over A2A (public preview).

Evidence: https://adk.dev/tools-custom/mcp-tools/index.md , https://adk.dev/a2a/index.md , https://adk.dev/integrations/a2ui/index.md

## 8. Evaluation

ADK evaluates both the final response and the trajectory:

- `tool_trajectory_avg_score`: exact tool call trajectory (default 1.0).
- `response_match_score`: ROUGE-1 similarity to a reference (default 0.8).
- `final_response_match_v2`: LLM-judged semantic match.
- `rubric_based_final_response_quality_v1` and `rubric_based_tool_use_quality_v1`: rubric-graded.
- `hallucinations_v1`, `safety_v1`: groundedness and harmlessness.
- Multi-turn criteria and user simulation exist.
- Efficiency metrics (tool calls, model calls, token usage, duration) are reported automatically and never fail an eval.
- Run via `adk web` Eval tab, `adk eval`, pytest `AgentEvaluator`, or conformance testing (`adk conformance record` then `adk conformance test`).

CLI shape:

```bash
adk eval <agent_dir> <eval_set.json> \
  --config_file_path=tests/test_config.json \
  --print_detailed_results
```

Evidence: https://adk.dev/evaluate/index.md

Google Cloud's continuous-evaluation article adds the discovery-vs-defense distinction: vibe checks are valid in discovery mode, but production needs versioned datasets, automated gates, and tracking trajectories. It also stresses that a separate judge agent is more reliable than an agent grading its own hallucination.

Evidence: https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents

## 9. Deployment

| Target | Fit | Trade-offs |
|---|---|---|
| **Agent Runtime** (formerly Agent Engine) | Fully managed auto-scaling for ADK agents, integrated with Gemini Enterprise Agent Platform. | Paired service; best when you want managed runtime, evaluation, identity, and observability. Deploy with `adk deploy agent_engine`. |
| **Cloud Run** | Container-based, portable, standard HTTP; good for custom FastAPI apps. | You manage session/artifact persistence via URI flags; in-memory defaults lose data on instance recycling. Deploy with `adk deploy cloud_run`. |
| **GKE** | Maximum control, Kubernetes-native, open models, custom networking. | Highest operational burden. |
| **Docker / any container host** | Local or disconnected deployments. | You own scaling, auth, and persistence. |

Evidence: https://adk.dev/deploy/index.md , https://adk.dev/deploy/agent-runtime/index.md , https://adk.dev/deploy/agent-runtime/deploy/index.md , https://adk.dev/deploy/cloud-run/index.md

Cloud Run persistence note from official docs: when `--session_service_uri` and `--artifact_service_uri` are not set, the deployed service uses in-memory storage and loses sessions/artifacts when an instance is recycled. Set them for any stateful deployment.

## 10. Observability and security

- ADK emits logs, metrics, and OpenTelemetry traces. `adk web` has an interactive trace view with event/request/response/graph tabs; evaluation captures traces too.
- Production lessons from Google's least-privilege codelab: do not let model-written Python execute in-process with host file/network access; use a code sandbox. Capture of prompt/response content in traces is sensitive; leave it off in production or restrict viewers. Scope agent identity to one backend; do not grant project-wide roles. Verify each hop in traces.
- For production, separate credentials from code (Secret Manager), use read-only/least-privilege identities, and apply network boundaries.

Evidence: https://adk.dev/observability/index.md , https://codelabs.developers.google.com/adk-agent-runtime-least-privilege

## 11. Community and samples

- Official recipes/samples: https://github.com/google/adk-samples (redirects to `google/adk-recipes`) with runnable patterns for memory, guardrails, RAG, and vertical agents.
- Core repo: https://github.com/google/adk-python
- Docs index for LLM ingestion: https://adk.dev/llms.txt (summary) and https://adk.dev/llms-full.txt (full docs).
- Authoritative API reference: https://adk.dev/api-reference/

## 12. Course design decisions derived from research

1. **Python-first, 2.0-native.** Labs use `Agent`, `Workflow`, graph edges, `mode`, callbacks, confirmation, and `adk eval` rather than deprecated 1.x template workflows.
2. **Deterministic first.** Day 8–9 and the capstone force a graph or dynamic workflow with LLM nodes only where reasoning is needed.
3. **Evidence over vibes.** Every week ends with a concrete artifact and Week 4 makes evaluation, tracing, and deployment gates explicit.
4. **Security is architecture.** Week 3 treats guardrails as permission boundaries, confirmation gates, and sandboxing—not prompt wishes.
5. **No dead-end demos.** The interactive site requires learners to write, test, evaluate, and plan deployment. Labs include deterministic unit tests that run without an API key; live model runs are clearly separated.
6. **No paid services are required for the core course.** The capstone can be completed locally; deployment is an optional track with cost warnings.

## 13. Source list (annotated)

1. ADK docs home — https://adk.dev/
2. Python quickstart — https://adk.dev/get-started/python/index.md
3. ADK 2.0 overview — https://adk.dev/2.0/index.md
4. ADK Python 2.0 release & breaking changes — https://adk.dev/2.0/adk-python/index.md
5. Why we built ADK 2.0 — https://developers.googleblog.com/why-we-built-adk-20/
6. Graph workflows — https://adk.dev/graphs/index.md
7. Dynamic workflows — https://adk.dev/graphs/dynamic/index.md
8. Collaborative agent teams — https://adk.dev/workflows/collaboration/index.md
9. Template workflow deprecation — https://adk.dev/agents/workflow-agents/index.md
10. Function tools — https://adk.dev/tools-custom/function-tools/index.md
11. Tool confirmation — https://adk.dev/tools-custom/confirmation/index.md
12. Sessions, state, and memory — https://adk.dev/sessions/index.md
13. State — https://adk.dev/sessions/state/index.md
14. Callbacks — https://adk.dev/callbacks/index.md
15. Safety and security — https://adk.dev/safety/index.md
16. MCP tools — https://adk.dev/tools-custom/mcp-tools/index.md
17. Evaluation — https://adk.dev/evaluate/index.md
18. Web interface — https://adk.dev/runtime/web-interface/index.md
19. CLI — https://adk.dev/runtime/command-line/index.md
20. Deployment options — https://adk.dev/deploy/index.md
21. Agent Runtime deploy — https://adk.dev/deploy/agent-runtime/deploy/index.md
22. Cloud Run deploy — https://adk.dev/deploy/cloud-run/index.md
23. Observability — https://adk.dev/observability/index.md
24. Least-privilege Agent Runtime codelab — https://codelabs.developers.google.com/adk-agent-runtime-least-privilege
25. Five-language ADK article — https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages
26. Continuous evaluation article — https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents
27. PyPI package metadata — https://pypi.org/pypi/google-adk/json
28. ADK recipes/samples — https://github.com/google/adk-samples
29. ADK Python repo — https://github.com/google/adk-python
30. Full docs for LLM context — https://adk.dev/llms-full.txt
