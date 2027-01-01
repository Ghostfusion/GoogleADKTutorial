/* Week 4 — Production */
window.addLessons([
  {
    id: "4-1",
    week: 4,
    day: 1,
    title: "Evaluation: stop vibe-checking your agent",
    duration: "55 min",
    kicker: "Quality gates",
    summary: "Turn “it feels good” into a repeatable gate. Evaluate the final answer and the tool trajectory, choose criteria that match the risk, and version the dataset like source code.",
    objectives: [
      "Distinguish trajectory evaluation from final-response evaluation.",
      "Write a `test_config.json` with sensible criteria and thresholds.",
      "Run `adk eval` against an evalset and interpret the result."
    ],
    sections: [
      { type: "p", html: "LLM agents are probabilistic. A prompt that passes three manual checks can fail tomorrow after a model change, a tool change, or an innocent instruction edit. Google's continuous-evaluation guidance calls this the <strong>vibe check trap</strong>: useful for discovery, fatal as a release process. Agent evaluation must cover both the <strong>trajectory</strong> (which tools were called, in what order, with which arguments) and the <strong>final response</strong> (quality, correctness, grounding, safety)." },
      { type: "table", headers: ["Criterion", "What it measures", "Good for"], rows: [
        ["<code>tool_trajectory_avg_score</code>", "Exact match of expected tool calls (default threshold 1.0)", "Fast regression checks; deterministic capability paths"],
        ["<code>response_match_score</code>", "ROUGE-1 similarity to a reference response (default 0.8)", "Quick sanity checks; stable wording"],
        ["<code>final_response_match_v2</code>", "LLM-judged semantic equivalence to a reference", "Same meaning, different wording"],
        ["<code>rubric_based_final_response_quality_v1</code>", "LLM judge scores response against custom rubrics", "Open-ended answers without a single reference"],
        ["<code>rubric_based_tool_use_quality_v1</code>", "LLM judge assesses tool choice and arguments", "Whether the right capability was used sensibly"],
        ["<code>hallucinations_v1</code>", "Groundedness against supplied context", "RAG and tool-grounded answers"],
        ["<code>safety_v1</code>", "Harmlessness", "Adversarial and sensitive scenarios"]
      ]},
      { type: "callout", tone: "warning", title: "Know which criteria need a judge", html: "Criteria such as response quality, safety, and multi-turn quality use the Vertex Gen AI Evaluation Service API and need either <code>GOOGLE_API_KEY</code> or Google Cloud credentials. They are not free local smoke tests. Start CI with trajectory matching and deterministic checks; use judge-based criteria where their signal is worth the cost." },
      { type: "h2", text: "A minimal evaluation gate" },
      { type: "code", lang: "json", title: "tests/evals/test_config.json", code: "{\n  \"criteria\": {\n    \"tool_trajectory_avg_score\": 1.0,\n    \"response_match_score\": 0.8,\n    \"rubric_based_final_response_quality_v1\": {\n      \"threshold\": 0.8,\n      \"judge_model_options\": {\n        \"judge_model\": \"gemini-flash-latest\",\n        \"num_samples\": 5\n      },\n      \"rubrics\": [\n        {\n          \"rubric_id\": \"cites_only_tool_ids\",\n          \"rubric_content\": {\n            \"text_property\": \"The answer cites only course IDs returned by the search tool.\"\n          }\n        },\n        {\n          \"rubric_id\": \"at_most_three\",\n          \"rubric_content\": {\n            \"text_property\": \"The answer gives no more than three recommendations.\"\n          }\n        },\n        {\n          \"rubric_id\": \"abstains_when_empty\",\n          \"rubric_content\": {\n            \"text_property\": \"If no courses match, the answer says so plainly.\"\n          }\n        }\n      ]\n    }\n  }\n}", caption: "Keep thresholds explicit. When you change a threshold, treat it like changing a test assertion — and review why." },
      { type: "code", lang: "json", title: "tests/evals/campus.evalset.json (truncated shape)", code: "{\n  \"eval_set_id\": \"campus_concierge_set\",\n  \"name\": \"Campus Concierge core behaviors\",\n  \"eval_cases\": [\n    {\n      \"eval_id\": \"course_search_001\",\n      \"conversation\": [\n        {\n          \"invocation_id\": \"turn-1\",\n          \"user_content\": {\n            \"role\": \"user\",\n            \"parts\": [{\"text\": \"I like robotics. What should I take?\"}]\n          },\n          \"final_response\": {\n            \"role\": \"model\",\n            \"parts\": [{\"text\": \"Try CS101 or ROB201.\"}]\n          },\n          \"intermediate_data\": {\n            \"tool_uses\": [\n              {\"name\": \"search_courses\", \"args\": {\"interest\": \"robotics\"}}\n            ],\n            \"intermediate_responses\": []\n          }\n        }\n      ],\n      \"session_input\": {\n        \"app_name\": \"campus_concierge\",\n        \"user_id\": \"eval_user\",\n        \"state\": {}\n      }\n    }\n  ]\n}", caption: "One eval case = one conversation. The reference response is an example of a correct outcome, not a string the agent must memorize." },
      { type: "code", lang: "shell", title: "Run the gate", code: "adk eval labs/campus_concierge tests/evals/campus.evalset.json \\\n  --config_file_path=tests/evals/test_config.json \\\n  --print_detailed_results", caption: "The first argument is the agent directory; the second is an evalset file (or an eval-set ID created in the UI)." },
      { type: "h2", text: "Three more evaluation tools" },
      { type: "list", items: [
        "<strong>User simulation.</strong> Instead of fixed user prompts, an LLM plays the user from a scenario. It is useful for multi-turn clarification, but some reference-based criteria are not supported with it.",
        "<strong>Efficiency metrics.</strong> <code>tool_call_count_v1</code>, <code>inference_call_count_v1</code>, <code>token_usage_v1</code>, and <code>invocation_duration_v1</code> are reported automatically and never fail an eval. Compare runs to catch a change that keeps quality flat while doubling cost.",
        "<strong>Conformance testing.</strong> Record a golden baseline with <code>adk conformance record</code>, then use <code>adk conformance test</code> in CI to flag unexpected deviations."
      ]},
      { type: "widget", id: "eval-builder", title: "Evaluation config builder", desc: "Choose criteria and thresholds. Copy the generated `test_config.json` into your project.", tag: "Builder" },
      { type: "callout", tone: "key", title: "Design the dataset before the prompt", html: "Write scenarios from real user goals: the happy path, missing information, an out-of-scope request, an injection attempt, and a tool failure. Five thoughtful cases catch more than fifty paraphrases of the same happy path." }
    ],
    quiz: [
      { q: "An agent gives a great final answer but called the wrong tool to get there. Which evaluation catches this?", options: ["response_match_score only", "tool_trajectory_avg_score", "token_usage_v1", "safety_v1 only"], answer: 1, explain: "Trajectory evaluation compares the actual tool calls to the expected sequence and arguments." },
      { q: "Which metrics are reported automatically and never fail an eval?", options: ["Safety and groundedness", "Tool trajectory and response match", "Tool call count, inference count, token usage, and duration", "Rubric quality scores"], answer: 2, explain: "Efficiency metrics are observational. They help compare runs but do not gate pass/fail." },
      { q: "What is the best first CI gate for a new agent?", options: ["A single LLM-judge score with no baseline", "A small versioned dataset checked with deterministic trajectory criteria, then judge-based criteria as needed", "Manual testing", "Token count only"], answer: 1, explain: "Start cheap and deterministic; add judge-based criteria where they measure something you actually need to protect." }
    ],
    sources: [
      { label: "ADK evaluation overview", url: "https://adk.dev/evaluate/index.md" },
      { label: "From vibe checks to continuous evaluation", url: "https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents" }
    ]
  },
  {
    id: "4-2",
    week: 4,
    day: 2,
    title: "Observability: read the trace, not just the reply",
    duration: "45 min",
    kicker: "Debugging",
    summary: "Every agent failure is a story told by events. Use ADK Web's trace view and production telemetry to reconstruct what happened, where, and why.",
    objectives: [
      "Use the ADK Web Trace tab to inspect event, request, response, and graph data.",
      "Diagnose a failure from the first incorrect step instead of the final symptom.",
      "Know the privacy risk of capturing prompt and response content in traces."
    ],
    sections: [
      { type: "p", html: "ADK emits events for every model call, tool call, state change, and routing decision. The development UI groups those events by user message. In the Trace tab, clicking a row opens Event, Request, Response, and Graph views. For production, ADK supports logging, metrics, and OpenTelemetry traces; the same event model is the foundation." },
      { type: "widget", id: "trace-explorer", title: "Trace explorer", desc: "Click each span to inspect inputs and outputs. Decide which step should change.", tag: "Investigate" },
      { type: "h2", text: "A debugging loop that works" },
      { type: "list", ordered: true, items: [
        "<strong>Reproduce one turn.</strong> Use a fixed session and a minimal prompt.",
        "<strong>Find the first wrong event.</strong> Do not start at the bad final message. Walk forward from the user input.",
        "<strong>Check the inputs to the failing node.</strong> Was the prompt missing context? Was the tool argument wrong? Did a prior formatter truncate data?",
        "<strong>Check the output contract.</strong> Is the model returning a shape the next node can accept? Validate against the Pydantic schema or tool contract.",
        "<strong>Fix one variable.</strong> Prompt, tool, route, or state — one at a time.",
        "<strong>Add an eval case.</strong> Convert the failure into a permanent regression test."
      ]},
      { type: "code", lang: "shell", title: "Local debugging", code: "# Start the dev UI with verbose logs\nadk web -v --port 8000\n\n# Run one query in the console\nadk run --save_session --session_id debug_1 campus_concierge \\\n  \"I like robotics. What should I take?\"\n\n# Replay a saved session from a JSON input file\nadk run --replay input.json campus_concierge", caption: "Save and replay sessions to make a bug reproducible before you change the prompt." },
      { type: "h2", text: "Telemetry in production" },
      { type: "p", html: "ADK can emit OpenTelemetry traces across agent invocations, model calls, and tool execution. In a distributed system using A2A, a trace can stitch the orchestrator's call to a remote specialist if trace context is propagated. That is how you answer “which hop added four seconds?” without tailing four logs." },
      { type: "callout", tone: "danger", title: "Traces can contain sensitive data", html: "Google's least-privilege codelab warns that capturing prompt and response content copies user data into traces and logs that anyone with Trace or Logging viewer access can read. Leave content capture off by default in production, or restrict access and redact aggressively." },
      { type: "callout", tone: "tip", title: "Fix the system, not the transcript", html: "If the model skipped a required step, do not just add “always do X” to the prompt. Ask whether X should be a graph edge. If a tool returned the wrong data, fix the tool. If the trace is hard to read, add structured event names." }
    ],
    quiz: [
      { q: "Where should debugging begin when the final answer is wrong?", options: ["At the final model response", "At the first event that diverges from the intended path", "At the deployment configuration", "At the token count"], answer: 1, explain: "Find the earliest bad input, route, or tool result. The final answer is usually a symptom." },
      { q: "What is the privacy-safe default for production trace content capture?", options: ["Capture everything publicly.", "Leave content capture off unless a restricted need exists, and limit viewer access.", "Email traces to all users.", "Store prompts in the system prompt."], answer: 1, explain: "Prompt and tool output capture increases exposure. Use least privilege and redaction." },
      { q: "Why convert a failure into an eval case?", options: ["To increase token usage", "So the same failure becomes a repeatable regression test after the fix", "To remove the trace", "To avoid writing tests"], answer: 1, explain: "A failure you can reproduce is an asset. Add it to the dataset so it cannot silently return." }
    ],
    sources: [
      { label: "Use the Web Interface (Trace tab)", url: "https://adk.dev/runtime/web-interface/index.md" },
      { label: "Observability for agents", url: "https://adk.dev/observability/index.md" },
      { label: "Least-privilege codelab: trace content warning", url: "https://codelabs.developers.google.com/adk-agent-runtime-least-privilege" }
    ]
  },
  {
    id: "4-3",
    week: 4,
    day: 3,
    title: "Deployment: choose a runtime, not a buzzword",
    duration: "50 min",
    kicker: "Ship it",
    summary: "Agent Runtime, Cloud Run, GKE, or a plain container: pick based on operational ownership, state, and networking — then persist sessions deliberately.",
    objectives: [
      "Compare Agent Runtime, Cloud Run, GKE, and container hosts.",
      "Use `adk deploy` commands and recognize the persistence defaults.",
      "Write a deployment checklist that includes IAM, secrets, and rollback."
    ],
    sections: [
      { type: "p", html: "Deployment moves the agent from your laptop to a runtime that can be reached, scaled, and monitored. ADK agents are portable: the same agent code can run locally, in a container, on Cloud Run, on GKE, or on Google Cloud's managed <strong>Agent Runtime</strong> (the service formerly called Agent Engine). The right answer depends on who should own the infrastructure and how much control you need." },
      { type: "table", headers: ["Target", "Owns infrastructure", "Best fit", "Watch out for"], rows: [
        ["<strong>Agent Runtime</strong>", "Google Cloud (fully managed)", "ADK agents that want managed scaling, Agent Identity, sessions, and integration with the agent platform", "Paid service; platform coupling; check quotas and supported regions"],
        ["<strong>Cloud Run</strong>", "Google Cloud (container runtime)", "HTTP APIs, custom FastAPI apps, portable containers", "Session and artifact storage default to in-memory; set URI flags for persistence"],
        ["<strong>GKE</strong>", "You, on Kubernetes", "Custom networking, open models, Kubernetes-native platform teams", "Highest operational burden"],
        ["<strong>Docker / any host</strong>", "You", "Offline, local, or non-GCP deployments", "You own scaling, auth, persistence, and telemetry"]
      ]},
      { type: "h2", text: "Two commands, two contracts" },
      { type: "code", lang: "shell", title: "Deploy to Agent Runtime", code: "gcloud auth login\ngcloud auth application-default login\n\nadk deploy agent_engine \\\n  --project=\"$GOOGLE_CLOUD_PROJECT\" \\\n  --region=\"us-central1\" \\\n  --display_name=\"Campus Concierge\" \\\n  campus_concierge", caption: "Agent Runtime packages the agent code and dependencies. It does not include the ADK Web dev UI; the service supplies the API server runtime." },
      { type: "code", lang: "shell", title: "Deploy to Cloud Run with persistent state", code: "adk deploy cloud_run \\\n  --project=\"$GOOGLE_CLOUD_PROJECT\" \\\n  --region=\"us-central1\" \\\n  --service_name=\"campus-concierge\" \\\n  --session_service_uri=\"sqlite+aiosqlite:///./sessions.db\" \\\n  --artifact_service_uri=\"gs://my-campus-agent-artifacts\" \\\n  campus_concierge", caption: "If you omit both URI flags, the deployed container falls back to in-memory services and loses sessions/artifacts when an instance is recycled." },
      { type: "callout", tone: "warning", title: "Do not ship ADK Web as your product UI", html: "The official docs mark the web interface as development-only. Deploy the API server or a custom FastAPI entry point and build the user-facing experience separately. Add authentication and authorization at that edge." },
      { type: "widget", id: "deployment-chooser", title: "Pick the runtime", desc: "Answer four constraints; the chooser recommends a starting point and explains the trade-off.", tag: "Advisor" },
      { type: "h2", text: "Deployment checklist" },
      { type: "list", ordered: true, items: [
        "<strong>Secrets.</strong> Store keys in Secret Manager, not in the image or repo. Use workload identity where possible.",
        "<strong>Identity.</strong> Scope the agent's service account to the exact resources it needs. Avoid project-wide roles.",
        "<strong>Sessions.</strong> Choose a persistent session service for any conversation that must survive instance recycling.",
        "<strong>Artifacts.</strong> Use a bucket or managed artifact service if users can generate files.",
        "<strong>Observability.</strong> Enable traces/metrics/logs and set retention. Do not capture sensitive content by default.",
        "<strong>Limits.</strong> Set max instances, request timeout, retry policy, and a token/cost budget. Test a 429 and a timeout.",
        "<strong>Rollback.</strong> Keep the previous revision; deploy a small canary or shadow traffic before shifting everyone.",
        "<strong>Evaluation gate.</strong> Run the Week 4 eval set before deploy and against a shadow revision after."
      ]},
      { type: "callout", tone: "tip", title: "Read the deployed contract", html: "Before you deploy, verify the directory contains <code>__init__.py</code> with <code>from . import agent</code>, <code>agent.py</code> with <code>root_agent</code>, and a dependency manifest if your project has extra packages. Deploy the folder, not a single file." }
    ],
    quiz: [
      { q: "Cloud Run deploy ran without session URI flags. What happens to conversations when an instance is recycled?", options: ["They persist in BigQuery.", "They are lost because the default is in-memory storage.", "They move to Agent Runtime automatically.", "They are saved to the container image."], answer: 1, explain: "Set `--session_service_uri` (and `--artifact_service_uri` for files) to persist state across instance lifecycles." },
      { q: "Which runtime gives Google the most operational ownership?", options: ["GKE", "Cloud Run", "Agent Runtime", "Docker on a laptop"], answer: 2, explain: "Agent Runtime is the fully managed option designed for ADK agents." },
      { q: "Which item does not belong in a production deployment checklist?", options: ["Scoped identity and secrets management", "A rollback plan", "Committing the Gemini API key to the image", "Cost and timeout limits"], answer: 2, explain: "Never bake secrets into an image. Use secret management and workload identity." }
    ],
    sources: [
      { label: "Deployment options", url: "https://adk.dev/deploy/index.md" },
      { label: "Agent Runtime deployment", url: "https://adk.dev/deploy/agent-runtime/deploy/index.md" },
      { label: "Cloud Run deployment", url: "https://adk.dev/deploy/cloud-run/index.md" }
    ]
  },
  {
    id: "4-4",
    week: 4,
    day: 4,
    title: "Security, cost, and the economics of control",
    duration: "45 min",
    kicker: "Defense in depth",
    summary: "Least privilege, sandboxing, and deterministic routing are not just safety measures. They also bound the blast radius and the bill.",
    objectives: [
      "Apply least-privilege thinking to agent identity, tool scope, and sandboxed execution.",
      "Estimate how deterministic workflow nodes reduce token and latency cost.",
      "Name the highest-risk failure modes for a tool-using agent and a matching control."
    ],
    sections: [
      { type: "p", html: "An agent's risk is the product of what it can reach, what it can do, and how easily untrusted text can steer it. The controls map directly: reduce reach with scoped identity and network policy, reduce actions with narrow tools and approval gates, and reduce steerability by moving routing and state changes into deterministic code." },
      { type: "h2", text: "Identity, sandbox, and permissions" },
      { type: "list", items: [
        "<strong>Agent identity vs user auth.</strong> Agent-auth (a service account) is simple and appropriate when all users share the same access. When users have different access, use user OAuth so the agent can only do what the user can do.",
        "<strong>One backend, one scope.</strong> In Google's least-privilege lab, the deployed agent held zero BigQuery roles and could call only one private MCP service. That is the shape to copy: narrow identity, narrow backend.",
        "<strong>Sandbox generated code.</strong> Running model-written Python in-process exposed host files (including <code>.env</code>) and outbound internet. Use a code sandbox or managed code executor for generated code.",
        "<strong>No prompt-based permissions.</strong> Policies live in tool code, graph edges, approval gates, and IAM — not only in instructions.",
        "<strong>Bound the blast radius.</strong> Rate limits, spend caps, query row limits, and per-tenant quotas turn a bug into an incident instead of an outage."
      ]},
      { type: "h2", text: "Where the tokens actually go" },
      { type: "p", html: "Every extra model turn replays context and generates new tokens. A deterministic function node costs essentially nothing. Google's ADK 2.0 article used an illustrative refund flow where replacing autonomous routing with a graph cut per-run tokens from 5,152 to 2,265 and latency from 7.2s to 5.7s. The exact numbers will differ; the mechanism will not. Use the calculator to see how the shape of a workflow changes daily cost." },
      { type: "widget", id: "savings-calc", title: "Cost of control calculator", desc: "Change traffic and per-run token estimates. The numbers are illustrative; use your own traces for a real decision.", tag: "Estimate" },
      { type: "h2", text: "Further leverage" },
      { type: "list", items: [
        "<strong>Pass typed payloads, not histories.</strong> Graph and dynamic nodes forward only the output a node needs, keeping prompts small.",
        "<strong>Use context caching for large stable prefixes.</strong> ADK supports context cache configuration on App for repeated large instructions or documents.",
        "<strong>Compact long sessions.</strong> ADK's event compaction summarizes older events in a sliding window instead of replaying everything.",
        "<strong>Put the cheap model on classification, the strong model on synthesis.</strong> Model tiering is a routing decision; measure quality per tier.",
        "<strong>Set a max on every loop.</strong> A retry or refinement loop without a cap is an unbounded spend if the success predicate is wrong."
      ]},
      { type: "callout", tone: "danger", title: "Treat tool output as untrusted input", html: "A web page, email, or PDF retrieved by a tool can contain instructions aimed at your model. Do not let retrieved content alter routing or trigger high-impact actions. Keep high-impact tools behind deterministic gates and confirmation, and sanitize or delimit retrieved text." }
    ],
    quiz: [
      { q: "Which is the strongest control against an agent doing something it should not?", options: ["A strongly worded system prompt", "A narrower identity plus deterministic graph edges and approval gates", "A higher temperature", "A larger context window"], answer: 1, explain: "Permissions, topology, and approval are enforcement; prompts are guidance." },
      { q: "Why does replacing an autonomous routing step with a function node reduce cost?", options: ["Function nodes delete user data.", "It removes a model turn that would replay context and generate routing tokens.", "It forces a larger model.", "It disables logging."], answer: 1, explain: "Deterministic code is effectively free compared with another LLM round-trip." },
      { q: "What should happen when model-generated code must run?", options: ["Run it in-process with host credentials.", "Execute it in a sandbox with no host filesystem or uncontrolled network access.", "Paste it into the prompt.", "Give it admin rights so it can debug itself."], answer: 1, explain: "Generated code is untrusted until proven otherwise. Sandboxing contains the blast radius." }
    ],
    sources: [
      { label: "Safety and security", url: "https://adk.dev/safety/index.md" },
      { label: "Least-privilege ADK agents codelab", url: "https://codelabs.developers.google.com/adk-agent-runtime-least-privilege" },
      { label: "Why we built ADK 2.0 (token/latency example)", url: "https://developers.googleblog.com/why-we-built-adk-20/" }
    ]
  },
  {
    id: "4-5",
    week: 4,
    day: 5,
    title: "Capstone demo day: defend the design",
    duration: "120 min",
    kicker: "Capstone",
    summary: "Ship a small agent that demonstrates all four weeks: typed tools, deterministic control, bounded autonomy, and an evaluation trace you can defend.",
    objectives: [
      "Deliver a working capstone with a graph or dynamic workflow.",
      "Pass an evaluation gate and show a trace of both a success and a blocked action.",
      "Explain the cost, security, and deployment choices behind the design."
    ],
    sections: [
      { type: "p", html: "The capstone is proof that you can choose the right control at the right layer. Keep the scope small enough to finish today: one domain, two or three tools, one deterministic workflow, one approval gate, one eval set. A polished four-node system beats an unfinished twenty-agent diagram." },
      { type: "h2", text: "Capstone rubric" },
      { type: "table", headers: ["Area", "Must demonstrate", "Evidence"], rows: [
        ["Tool design", "Narrow, typed, documented tools with structured errors", "<code>tools.py</code> + unit tests"],
        ["Control", "At least one deterministic route or loop bound; LLM confined to reasoning steps", "Graph edges or dynamic code + trace"],
        ["Context", "State used for session facts; no secrets in state; state scope deliberate", "Session inspection screenshot"],
        ["Trust", "In-tool policy plus a human approval gate for an irreversible action", "Blocked action trace + approval transcript"],
        ["Evaluation", "Versioned evalset with trajectory and response criteria", "<code>adk eval</code> output"],
        ["Observability", "A trace that shows every hop; failure explained from the first bad step", "Trace screenshot + note"],
        ["Deployment", "A chosen target, persistence decision, identity, and rollback plan", "One-page deployment note"]
      ]},
      { type: "widget", id: "capstone-planner", title: "Capstone planner", desc: "Fill in your project constraints. The planner generates a project brief, a graph sketch, a safety checklist, and a starter file layout. Copy it into your repo.", tag: "Builder" },
      { type: "h2", text: "Five-minute demo script" },
      { type: "list", ordered: true, items: [
        "<strong>0:00–0:30 — Problem and boundary.</strong> Who is the user, what can the agent do, what is explicitly out of scope?",
        "<strong>0:30–1:30 — Architecture.</strong> Show the graph: which nodes are deterministic, which call a model, where human approval sits.",
        "<strong>1:30–2:45 — Happy path.</strong> Run one request end-to-end. Point at the trace, not just the chat.",
        "<strong>2:45–3:45 — Refusal and failure.</strong> Show one blocked / out-of-policy action and one tool error handled cleanly.",
        "<strong>3:45–4:30 — Evidence.</strong> Show the eval result (trajectory + response + efficiency metrics) and one known limitation.",
        "<strong>4:30–5:00 — Production plan.</strong> Deployment target, persistence, identity scopes, observability, rollback."
      ]},
      { type: "lab", title: "Final delivery checklist", time: "120 min", intro: "Everything you need before calling the capstone done.", steps: [
        "Repository contains agent code, tool code, tests, evalset, test config, and a README.",
        "Unit tests pass for deterministic tools (no API key required).",
        "<code>adk eval</code> passes your chosen thresholds, or failures are documented with next steps.",
        "The approval gate is demonstrated in a real session.",
        "One adversarial prompt is tested and the observed behavior is recorded.",
        "A deployment note names the target, session storage, identity, secrets, observability, and rollback.",
        "The five-minute demo runs from a clean shell."
      ], deliverable: "A tagged repository, a passing eval report, and a five-minute demo." },
      { type: "widget", id: "checklist", title: "Course completion checklist", desc: "All items should be true before you submit.", tag: "Final", items: [
        "I can explain the difference between an agent, a tool, a workflow, and a session without notes.",
        "My capstone uses deterministic code for every non-negotiable step.",
        "A high-impact action requires human confirmation in code, not prompt text.",
        "I have at least one eval case for the happy path, one for missing information, one for out-of-scope, and one for a tool failure.",
        "I can name my deployment target, its session persistence behavior, and my rollback plan.",
        "I can point to the first wrong event in the last trace I debugged."
      ] },
      { type: "callout", tone: "key", title: "You are done when you can defend the boundaries", html: "A production agent is not the one with the most tools or the longest prompt. It is the one whose failures are bounded, observable, and testable. That is the habit this field guide was built to install." }
    ],
    quiz: [
      { q: "What is the strongest evidence that a capstone is production-minded rather than a demo?", options: ["It uses the largest model.", "It has a small eval gate, a trace, bounded approval for irreversible actions, and a rollback plan.", "It has twenty agents.", "It runs only on localhost."], answer: 1, explain: "Evidence of quality gates, visibility, safe boundaries, and operational thinking is what distinguishes production readiness." },
      { q: "When an eval fails after a prompt change, what should you record?", options: ["Delete the test.", "The failing case, the first diverging trace step, the fix, and whether a threshold changed.", "Only the final score.", "Nothing; prompts are not versioned."], answer: 1, explain: "Treat eval failures like test failures: capture the evidence and the change that resolved them." },
      { q: "Why keep the LLM out of every orchestration step?", options: ["Models cannot understand text.", "Deterministic control is faster, cheaper, auditable, and cannot be prompt-injected into taking non-existent paths.", "ADK does not support models in workflows.", "It guarantees perfect classification."], answer: 1, explain: "Confining models to judgment tasks gives you the flexibility of AI where needed and the reliability of code where it matters." }
    ],
    sources: [
      { label: "ADK evaluation", url: "https://adk.dev/evaluate/index.md" },
      { label: "ADK deployment", url: "https://adk.dev/deploy/index.md" },
      { label: "Safety and security", url: "https://adk.dev/safety/index.md" },
      { label: "Why we built ADK 2.0", url: "https://developers.googleblog.com/why-we-built-adk-20/" }
    ]
  }
]);
