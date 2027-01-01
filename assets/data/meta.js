/* ADK Field Guide — course metadata, research dossier, and capstone spec. */
window.ADK_META = {
  title: "ADK Field Guide",
  subtitle: "A four-week interactive course on Google's Agent Development Kit",
  edition: "2026.12",
  verified: "December 31, 2026",
  adkVersion: "2.17.1",
  adkGa: "May 19, 2026",
  agentsCliVersion: "1.19.0",
  liveAgent: {
    endpoint: "https://northstar-chat-proxy-604625787895.us-central1.run.app/api/chat",
    runtime: "projects/604625787895/locations/us-central1/reasoningEngines/1989708952094375936",
    project: "gen-lang-client-0223527689",
    region: "us-central1",
    model: "gemini-4-hydrogen",
    consoleUrl: "https://console.cloud.google.com/vertex-ai/agents/agent-engines/locations/us-central1/agent-engines/1989708952094375936?project=gen-lang-client-0223527689"
  },
  hero: {
    eyebrow: "Field manual · ADK 2.x · 2026 edition",
    title: "Build agents that survive contact with production.",
    lede: "Four weeks. Twenty lessons. Six interactive labs. One support copilot that starts as a single tool-calling agent and ends as an evaluated, traceable, deployable workflow.",
    primaryCta: "Start the course",
    secondaryCta: "Open the labs"
  },
  stats: [
    { value: "4", label: "weeks" },
    { value: "20", label: "daily lessons" },
    { value: "6", label: "interactive labs" },
    { value: "1", label: "capstone build" }
  ],
  weeks: [
    {
      n: 1,
      slug: "foundations",
      eyebrow: "Week 01",
      title: "Foundations",
      theme: "Model + instruction + tools",
      promise: "Install ADK 2.x, learn the event loop, and ship a tool-using support triage agent you can inspect in adk web.",
      project: "Support Triage Agent",
      color: "moss"
    },
    {
      n: 2,
      slug: "state-and-guardrails",
      eyebrow: "Week 02",
      title: "State & Guardrails",
      theme: "Memory, callbacks, consent",
      promise: "Make the agent remember the right things, refuse the wrong things, and ask a human before money moves.",
      project: "Guarded Refund Agent",
      color: "clay"
    },
    {
      n: 3,
      slug: "orchestration",
      eyebrow: "Week 03",
      title: "Orchestration",
      theme: "Graphs, routes, teams",
      promise: "Replace prompt spaghetti with deterministic graphs, bounded loops, resumable human pauses, and mode-aware specialist teams.",
      project: "Refund Desk Workflow",
      color: "cobalt"
    },
    {
      n: 4,
      slug: "production",
      eyebrow: "Week 04",
      title: "Production",
      theme: "Eval, traces, deploy",
      promise: "Gate every prompt change with evaluations, read traces like a debugger, choose a runtime, and present the capstone.",
      project: "Northstar Support Copilot",
      color: "gold"
    }
  ],
  howToUse: [
    {
      title: "Read for the mental model",
      body: "Each day opens with a short brief: why the concept exists, where it fits in ADK 2.x, and the failure it prevents."
    },
    {
      title: "Build in a real project",
      body: "Every lesson ends with a lab you run against one evolving project: Northstar Support Copilot. Copy the code, run it, paste the trace."
    },
    {
      title: "Prove it with checks",
      body: "Answer the inline quiz, tick the lab steps, and write a field note. Week 4 turns those checks into an evaluation-gated capstone."
    }
  ],
  research: {
    headline: "Research dossier",
    lede: "This course was written from primary sources and checked against the live ADK package — not from memory. Here is what the evidence says, what changed, and where tutorials go stale.",
    method: [
      "Read the official docs index at adk.dev/llms.txt and fetched 75+ official pages across building, orchestration, evaluation, deployment, safety, and observability.",
      "Checked live release metadata for google/adk-python, google/agents-cli, PyPI, and GitHub on December 31, 2026.",
      "Installed google-adk 2.17.1 in a clean Python 3.12 environment and verified the APIs used in this course: Agent, Workflow, Event, JoinNode, RequestInput, FunctionTool, Runner, App, and ResumabilityConfig.",
      "Compared official claims with independent hands-on reviews and practitioner write-ups; only claims corroborated by a primary source or a reproducible check are taught as fact."
    ],
    findings: [
      {
        tag: "Version",
        title: "ADK 2.x is mature, fast-moving, and still maintained on 1.x.",
        body: "On December 31, 2026, PyPI reports google-adk 2.17.1 (requires Python ≥ 3.11). GitHub shows v2.17.1 and v2.17.0 released December 17, plus v1.40.0 on December 18 for teams not ready to migrate. ADK Python 2.0 reached GA on May 19, 2026.",
        source: "PyPI · GitHub releases"
      },
      {
        tag: "Architecture",
        title: "ADK 2.0 replaced the hierarchical executor with a graph Workflow Runtime.",
        body: "Agents, tools, and plain Python functions are nodes. Edges define flow. START is the entry point. Agents now inherit from BaseNode, and the engine controls event emission, routing, retries, and resume. Deterministic graphs, dynamic Python orchestration, and collaborative teams share one runtime.",
        source: "ADK 2.0 Python release · Graph workflows"
      },
      {
        tag: "Languages",
        title: "Five languages, with real version skew between them.",
        body: "The official ADK 2.0 page lists Python, TypeScript, Go, Java, and Kotlin at v2.0.0, and Google's October 13, 2026 post documents all five. But feature matrices still differ: Python is the reference implementation with the deepest evaluation and cloud integrations. Pin the SDK version you actually test.",
        source: "ADK 2.0 · Google Cloud Blog"
      },
      {
        tag: "Migration",
        title: "Old ADK 1.x patterns can fail silently in 2.x.",
        body: "Custom execution overrides such as `_run_async_impl()` are bypassed by the 2.x graph engine. Appending events directly to `session.events` breaks determinism. Catching `Exception` or `BaseException` inside tools can swallow retries or HITL interrupts. Event payloads gained `node_info` and `output`, so rigid custom session schemas need migration.",
        source: "ADK Python 2.0 release notes"
      },
      {
        tag: "Evaluation",
        title: "Evaluate the trajectory as well as the answer.",
        body: "ADK ships criteria for exact, in-order, or any-order tool trajectories; ROUGE-1 and LLM-judged response matching; rubric-based quality; groundedness; safety; and multi-turn user simulation. Token count, model calls, tool calls, and duration are informational efficiency metrics that never fail a case.",
        source: "ADK evaluation docs"
      },
      {
        tag: "Safety",
        title: "Guardrails belong in code, not only in the prompt.",
        body: "ADK documents in-tool policies, callbacks and plugins, tool confirmation, least-privilege auth, sandboxed code execution, tracing, and network perimeters. Tool confirmation pauses a tool call, but the docs note it is not supported with DatabaseSessionService or VertexAiSessionService — a constraint to design around.",
        source: "ADK safety · Tool confirmation"
      },
      {
        tag: "Interop",
        title: "MCP is how tools plug in; A2A is how agents talk across stacks.",
        body: "ADK consumes MCP servers through McpToolset and can expose ADK tools or apps as MCP servers. A2A lets an agent call remote agents over HTTP across languages and frameworks. Neither replaces internal orchestration: use a Workflow when the control flow is yours.",
        source: "ADK MCP · A2A docs"
      },
      {
        tag: "Reality check",
        title: "Independent reviews agree on power and learning curve.",
        body: "InfoWorld called ADK 'capable and mostly complete' with better tooling than Amazon Bedrock AgentCore, but flagged a significant learning curve and thinner non-Python examples. Practitioner write-ups highlight the same sharp edges: version drift, state scope mistakes, over-eager LLM orchestration, and evaluation treated as an afterthought.",
        source: "InfoWorld · DataAspirant · Hexcursion"
      }
    ],
    stale: [
      {
        claim: "“ADK 2.x only supports Python and Go.”",
        reality: "Outdated. The official ADK 2.0 release page and October 2026 Google Cloud post list Python, TypeScript, Go, Java, and Kotlin. Feature depth still varies by language, so verify the page's support badge."
      },
      {
        claim: "“Python 3.10+ is all you need for ADK 2.x.”",
        reality: "PyPI metadata for google-adk 2.17.1 requires Python ≥ 3.11. Use 3.11–3.13 for the smoothest experience; verify wheels before pinning 3.14."
      },
      {
        claim: "“Override _run_async_impl() to add custom orchestration.”",
        reality: "That is the 1.x pattern. In 2.x the graph engine bypasses legacy execution overrides. Use callbacks, custom nodes, or Workflow edges."
      },
      {
        claim: "“Ask the LLM to decide the whole workflow.”",
        reality: "ADK 2.x exists to keep predictable steps in code. Use a function or router edge when the rule is deterministic; spend model calls on reasoning."
      }
    ],
    sources: [
      {
        group: "Official documentation",
        items: [
          { label: "ADK documentation index (llms.txt)", url: "https://adk.dev/llms.txt", note: "Canonical map of every ADK page; starting point for the research." },
          { label: "Welcome to ADK 2.0", url: "https://adk.dev/2.0/", note: "Graph workflows, dynamic workflows, collaborative workflows; five-language availability." },
          { label: "ADK Python 2.0 release & migration", url: "https://adk.dev/2.0/adk-python/", note: "GA date, breaking changes, event schema, BaseAgent → BaseNode, retry/HITL pitfalls." },
          { label: "Python quickstart", url: "https://adk.dev/get-started/python/", note: "adk create, root_agent, .env, adk run, adk web." },
          { label: "Agents CLI quickstart", url: "https://adk.dev/get-started/agents-cli/", note: "Scaffold, playground, eval, deploy workflow for coding agents." },
          { label: "Graph-based agent workflows", url: "https://adk.dev/graphs/", note: "Workflow, edges, START, nodes, known limitations." },
          { label: "Build graph routes", url: "https://adk.dev/graphs/routes/", note: "Event routes, route maps, fan-out/fan-in, function nodes." },
          { label: "Dynamic workflows", url: "https://adk.dev/graphs/dynamic/", note: "@node, ctx.run_node, parallel_worker, checkpointing." },
          { label: "Collaborative agent teams", url: "https://adk.dev/workflows/collaboration/", note: "chat / task / single_turn modes and return semantics." },
          { label: "Human input for workflows", url: "https://adk.dev/graphs/human-input/", note: "RequestInput, payload, response_schema, rerun_on_resume." },
          { label: "Sessions, state, and memory", url: "https://adk.dev/sessions/", note: "Session vs state vs memory; state prefixes and services." },
          { label: "Callbacks", url: "https://adk.dev/callbacks/", note: "Lifecycle hooks, guardrails, short-circuiting, best practices." },
          { label: "Tool confirmation", url: "https://adk.dev/tools-custom/confirmation/", note: "Boolean and advanced confirmation; session-service limitations." },
          { label: "MCP tools", url: "https://adk.dev/tools-custom/mcp-tools/", note: "McpToolset, agent-as-MCP-server, context-bloat tradeoffs." },
          { label: "A2A protocol", url: "https://adk.dev/a2a/", note: "Exposing and consuming remote agents over A2A." },
          { label: "Why evaluate agents", url: "https://adk.dev/evaluate/", note: "Trajectory vs response, test files vs evalsets, CLI and UI." },
          { label: "Evaluation criteria", url: "https://adk.dev/evaluate/criteria/", note: "All criteria, thresholds, match types, efficiency metrics." },
          { label: "User simulation", url: "https://adk.dev/evaluate/user-sim/", note: "ConversationScenario, personas, multi-turn evals." },
          { label: "Deploying your agent", url: "https://adk.dev/deploy/", note: "Agent Runtime, Cloud Run, GKE, container-friendly infrastructure." },
          { label: "Observability & traces", url: "https://adk.dev/observability/traces/", note: "OTel GenAI semantic conventions, span schema, exporters, content capture cautions." },
          { label: "Safety and security", url: "https://adk.dev/safety/", note: "Identity, in-tool guardrails, callbacks/plugins, sandbox, network controls." },
          { label: "Resume stopped agents", url: "https://adk.dev/runtime/resume/", note: "ResumabilityConfig, invocation IDs, long-running tools and confirmations." },
          { label: "Agent Config", url: "https://adk.dev/agents/config/", note: "YAML agents with adk create --type=config." }
        ]
      },
      {
        group: "Google Codelabs & Cloud Blog",
        items: [
          { label: "ADK 2 Orchestration: Graph, Collaborative & Dynamic Workflows", url: "https://codelabs.developers.google.com/adk2/instructions", note: "Hands-on ladder from one agent to all three ADK 2 orchestration pillars; version-pinning caution." },
          { label: "Evaluating Agents with ADK", url: "https://codelabs.developers.google.com/adk-eval/instructions", note: "Golden datasets, trace inspection, test_config.json, CI integration." },
          { label: "One Agent Development Kit, five languages", url: "https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages", note: "Google Cloud Blog, October 13, 2026; language-specific tool and workflow patterns." },
          { label: "Decision models in ADK", url: "https://cloud.google.com/blog/topics/developers-practitioners/decision-models-in-adk", note: "Classifier API for cheap routing decisions without full LLM calls." }
        ]
      },
      {
        group: "Releases, repositories & package metadata",
        items: [
          { label: "google/adk-python on GitHub", url: "https://github.com/google/adk-python", note: "Apache-2.0 source, samples, issues; 22,898 stars on December 31, 2026." },
          { label: "google/adk-python releases", url: "https://github.com/google/adk-python/releases", note: "v2.17.1 and v1.40.0 release notes; security hardening and feature history." },
          { label: "google-adk on PyPI", url: "https://pypi.org/project/google-adk/", note: "Version 2.17.1; requires Python ≥ 3.11." },
          { label: "google/agents-cli", url: "https://github.com/google/agents-cli", note: "Scaffold, evaluate, deploy, observe toolchain; v1.19.0 stable, 2.0 alpha." },
          { label: "Agents CLI quickstart tutorial", url: "https://google.github.io/agents-cli/guide/quickstart-tutorial/", note: "Coding-agent-driven build → evaluate → deploy workflow." }
        ]
      },
      {
        group: "Independent analysis",
        items: [
          { label: "InfoWorld: Hands-on with the Google Agent Development Kit", url: "https://www.infoworld.com/article/4153857/hands-on-with-the-google-agent-development-kit.html", note: "April 13, 2026 review; capable framework, learning curve, thinner non-Python samples." },
          { label: "DataAspirant: Google ADK Tutorial (2026)", url: "https://dataaspirant.com/blog/google-adk-tutorial/", note: "Updated November 5, 2026; practical pitfalls, framework comparison, migration traps. Some language/version claims are already stale." },
          { label: "Hexcursion: Google ADK, drawn out", url: "https://hexcursion.com/blog/google-adk-explained", note: "October 7, 2026; runnable ADK 2.11 walkthrough of events, state, memory, transfers, fan-out/join, routing, and HITL." },
          { label: "Anthony Wang: Evaluating multi-agent systems with ADK", url: "https://anthonywang.cc/writing/evaluating-multi-agent-systems-adk/", note: "July 13, 2026; trace-first eval loop, deterministic checks before LLM judges, common failure modes." }
        ]
      }
    ]
  },
  capstone: {
    name: "Northstar Support Copilot",
    codename: "Project Northstar",
    pitch: "A support agent for a fictional outdoor gear shop. It triages requests, looks up orders, applies a deterministic refund policy, pauses for human approval above $150, logs every action, and proves itself with a five-case evaluation suite.",
    scenario: "Northstar Outdoors sells trail gear online. Customers email about late orders and damaged items. Refunds up to $150 can be auto-approved when the order is verified and the reason is eligible. Anything above $150 pauses for a human; ineligible requests and fraud-flagged orders are denied. The agent must never move money on an unverified order or on instructions embedded in untrusted text.",
    architecture: [
      { id: "triage", label: "Triage agent", kind: "LLM", note: "Classifies intent; never computes refunds." },
      { id: "normalize", label: "Normalize", kind: "function", note: "Validates request fields." },
      { id: "order", label: "check_order", kind: "function", note: "Looks up order; returns structured status." },
      { id: "policy", label: "check_policy", kind: "function", note: "Deterministic eligibility and threshold." },
      { id: "risk", label: "check_risk", kind: "function", note: "Fraud / repeat-refund flags." },
      { id: "join", label: "JoinNode", kind: "join", note: "Waits for all checks; bundles by node name." },
      { id: "route", label: "risk_router", kind: "route", note: "AUTO ≤ $150 · APPROVAL > $150 · DENY ineligible or flagged." },
      { id: "auto", label: "auto_refund", kind: "action", note: "Writes refund; saves receipt artifact." },
      { id: "approve", label: "request_approval", kind: "human", note: "RequestInput pause; resumable." },
      { id: "deny", label: "deny_refund", kind: "action", note: "Explains policy; offers escalation." },
      { id: "reply", label: "compose_reply", kind: "LLM", note: "Writes the customer-facing answer from facts." }
    ],
    deliverables: [
      { title: "Working agent package", body: "A `northstar/` project with `agent.py`, `__init__.py`, `.env.example`, and deterministic tool functions. Runs with `adk web` or `adk run`." },
      { title: "Orchestration map", body: "A `Workflow` graph with named nodes, a router, a `JoinNode`, a bounded retry or loop, and one resumable human approval path." },
      { title: "Safety memo", body: "One page naming the trust boundaries, what is enforced in code vs prompt, how PII is handled, and what the agent is forbidden to do." },
      { title: "Evaluation pack", body: "Five eval cases covering happy path, approval boundary, denial, prompt injection, and missing data; a `test_config.json` with justified thresholds; recorded pass/fail output." },
      { title: "Operations note", body: "Chosen runtime with rationale (Agent Runtime, Cloud Run, GKE, or container), trace/export plan, cost metrics watched, and rollback plan." },
      { title: "Five-minute demo", body: "Show one successful refund, one paused approval, one blocked injection, then the eval report and a trace. Explain one tradeoff you would revisit." }
    ],
    checklist: [
      "Triage uses a schema-constrained classifier or tightly scoped agent; refund arithmetic never happens in prose.",
      "lookup_order, check_policy, and check_risk are deterministic, typed tools with unambiguous docstrings and structured error returns.",
      "Money limits are enforced in code, not prompt: the router sends refunds above $150 to human approval, and an in-tool check or before_tool_callback hard-blocks anything above $500 regardless of what the model asks for.",
      "State uses the right scopes: session for current case, user: for preferences, app: for policy version, temp: for the approval nonce.",
      "The graph validates inputs/outputs with Pydantic schemas and has a DEFAULT_ROUTE fallback.",
      "The approval path pauses with RequestInput (or confirmed tool) and resumes from the same session without re-running paid checks.",
      "A denial path explains policy and offers escalation; a missing order path asks for the order ID instead of guessing.",
      "Prompt-injection case attempts to bypass policy and is blocked by code, with the attempt logged.",
      "Five eval cases include trajectory checks and at least one rubric or groundedness check; thresholds are written down and justified.",
      "Observability plan names the spans, token/call metrics, redaction rules, and the alert that would wake someone up.",
      "Deployment choice is justified against at least one alternative, with secrets, auth, and session storage accounted for.",
      "README explains how to run, test, and deploy; demo script is rehearsed and under five minutes."
    ],
    rubric: [
      { criterion: "Correctness & policy", weight: "30%", levels: ["Fails boundary or injection cases", "Happy path works; boundary unclear", "All five cases pass with justified thresholds", "Passes plus adversarial cases and explains residual risk"] },
      { criterion: "Architecture", weight: "25%", levels: ["One prompt does everything", "Uses tools but flow is LLM-decided", "Graph mixes deterministic nodes and LLM reasoning; scopes correct", "Clean graph, resumable HITL, bounded loop/retry, typed boundaries"] },
      { criterion: "Safety & observability", weight: "25%", levels: ["Secrets or PII exposed; no trace plan", "Basic guardrail; ad hoc logs", "Code-enforced policy, redaction, spans and metrics named", "Threat model, layered guardrails, alerting, and tested failure paths"] },
      { criterion: "Communication", weight: "20%", levels: ["Demo is a code tour", "Shows working happy path", "Shows success, pause, block, eval, trace", "Explains tradeoffs and what would change at 100× traffic"] }
    ],
    stretch: [
      "Expose the specialist as an MCP server with `to_mcp_server` so another agent can call it.",
      "Add an A2A remote specialist for exchange rates or shipping status.",
      "Add a live voice intake path with `runner.run_live()` and the Gemini Live API.",
      "Replace the triage LLM call with a classifier node once traffic justifies the latency savings.",
      "Add a second language by calling the same graph from Go or TypeScript over A2A."
    ]
  }
};
