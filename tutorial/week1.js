/* Week 1 — Foundations */
window.addLessons([
  {
    id: "1-1",
    week: 1,
    day: 1,
    title: "The agent is the smallest unit — but not the center",
    duration: "45 min",
    kicker: "Mental model",
    summary: "Before writing code, build the right picture: five primitives, two execution styles, and one rule for deciding when the model should control the flow.",
    objectives: [
      "Name the five core ADK primitives and what each one owns.",
      "Decide whether a step belongs in deterministic workflow code or an LLM agent.",
      "Explain the ADK 2.0 graph runtime and three breaking changes from 1.x."
    ],
    sections: [
      { type: "p", html: "Google's Agent Development Kit (ADK) is an open-source, code-first toolkit for building, evaluating, and deploying agents. It is optimized for Gemini but model-agnostic, and it runs natively in Python, TypeScript, Go, Java, and Kotlin. This course is Python-first and targets <strong>ADK 2.x</strong>, where the execution engine was rebuilt around graph workflows." },
      { type: "callout", tone: "key", title: "The question to ask first", html: "Is this step a <strong>known process</strong> or an <strong>unstructured judgment</strong>? Known processes belong in workflow code. Unstructured judgments belong in a model call. Every architecture decision this month follows from that split." },
      { type: "h2", text: "Five primitives, five jobs" },
      { type: "table", headers: ["Primitive", "Owns", "Ask yourself"], rows: [
        ["<strong>Agent</strong>", "Instructions, model, tools, and optionally sub-agents. Makes judgment calls.", "What decision should the model make?"],
        ["<strong>Tool</strong>", "A typed, documented function that reaches data or performs an action.", "What can the agent do that it could not do with text alone?"],
        ["<strong>Session &amp; State</strong>", "One conversation thread and its scratchpad. Events hold history; state holds current facts.", "What must survive the next turn?"],
        ["<strong>Runner &amp; Events</strong>", "Executes the agent loop and streams each step as an event.", "What actually happened, in what order?"],
        ["<strong>Workflow</strong>", "A graph of nodes and edges: functions, agents, tools, human input, nested workflows.", "What must happen in a fixed order, every time?"]
      ]},
      { type: "h2", text: "Two ways to run the same building blocks" },
      { type: "p", html: "An <strong>autonomous agent</strong> is a model loop: think, choose a tool, observe, repeat. It is flexible and good at ambiguity, but it pays tokens and latency for every routing decision and can skip a step when context gets noisy. A <strong>workflow</strong> is explicit code: the runtime chooses the next node, and the model is confined to nodes that genuinely need language understanding. Google's own ADK 2.0 article illustrates this with a refund flow: routing the complaint through a graph cut a benchmark's token usage by roughly half and latency by about a fifth. Treat those numbers as directional, not a guarantee for your workload." },
      { type: "widget", id: "sort-agent-workflow", title: "Route the decision", desc: "For each step, choose whether an LLM agent or deterministic workflow code should own it. Then check your reasoning.", tag: "Interact" },
      { type: "h2", text: "What changed in ADK 2.0" },
      { type: "p", html: "ADK 2.0 keeps the developer ergonomics of 1.x — agents, tools, callbacks, sessions — but changes the engine underneath. Three migration facts matter even for new projects:" },
      { type: "list", ordered: true, items: [
        "<strong>Agents are nodes.</strong> <code>BaseAgent</code> now subclasses <code>BaseNode</code>. Legacy execution overrides such as <code>_run_async_impl()</code> are bypassed by the workflow engine. Use <code>before_agent_callback</code> / <code>after_agent_callback</code> for lifecycle logic.",
        "<strong>Events grew.</strong> The <code>Event</code> schema adds <code>node_info</code> and <code>output</code>. Custom session tables and strict JSON validators must accept them.",
        "<strong>The framework owns event emission.</strong> Do not append directly to <code>session.events</code>; return or yield events through the runtime. Broad <code>except Exception</code> blocks inside tools also hide 2.0's retry machinery."
      ]},
      { type: "callout", tone: "warning", title: "Deprecated, not deleted", html: "<code>SequentialAgent</code>, <code>ParallelAgent</code>, and <code>LoopAgent</code> still work, but current docs mark template workflows deprecated in Python, TypeScript, Go, and Kotlin. New designs should use <code>Workflow</code>, or a plain async function as a dynamic workflow node. You will meet both in existing code; write new code as 2.0." },
      { type: "h2", text: "The smallest useful agent" },
      { type: "code", lang: "python", title: "campus_concierge/agent.py", code: "from google.adk import Agent\n\ndef get_current_time(city: str) -> dict:\n    \"\"\"Return the current time for a city.\n\n    Args:\n        city: The city to look up, for example 'Austin'.\n    \"\"\"\n    return {\"status\": \"success\", \"city\": city, \"time\": \"10:30 AM\"}\n\nroot_agent = Agent(\n    name=\"campus_concierge\",\n    model=\"gemini-flash-latest\",\n    description=\"Answers campus questions.\",\n    instruction=\"You are a helpful campus concierge. Use tools for facts.\",\n    tools=[get_current_time],\n)", caption: "A valid ADK agent is just a name, a model, an instruction, and optional tools." },
      { type: "callout", tone: "tip", title: "Read the docs, not the memory", html: "ADK moves quickly. The official LLM-friendly index lives at <code>adk.dev/llms.txt</code> and the full documentation at <code>adk.dev/llms-full.txt</code>. When an API disagrees with an old tutorial, the official docs and the installed package win." }
    ],
    quiz: [
      { q: "A step must always run after another step, every time, with no exceptions. Where should it live?", options: ["As a line in the system prompt", "As an edge in a deterministic workflow", "As a separate sub-agent with the same model", "Inside a docstring"], answer: 1, explain: "Known, non-negotiable ordering is workflow logic. Prompt instructions are suggestions; graph edges are constraints." },
      { q: "Which ADK 2.0 statement is correct?", options: ["Custom agents should override _run_async_impl() to run.", "Agents execute as nodes in a graph-based workflow engine.", "Sessions no longer store events.", "Template workflows are the recommended replacement for graphs."], answer: 1, explain: "ADK 2.0 evaluates agents as nodes in the workflow graph. Legacy execution overrides are bypassed, and template workflows are deprecated relative to graphs." },
      { q: "What is the best reason to give a sub-agent a narrow scope?", options: ["It makes the code shorter.", "It lets one model see every tool and every token.", "It isolates context and limits the decisions that can go wrong.", "It removes the need for evaluation."], answer: 2, explain: "Specialization isolates context and narrows authority. It does not remove the need for trajectory evaluation." }
    ],
    sources: [
      { label: "ADK 2.0 overview", url: "https://adk.dev/2.0/index.md" },
      { label: "Why we built ADK 2.0", url: "https://developers.googleblog.com/why-we-built-adk-20/" },
      { label: "ADK Python 2.0 release & breaking changes", url: "https://adk.dev/2.0/adk-python/index.md" }
    ]
  },
  {
    id: "1-2",
    week: 1,
    day: 2,
    title: "From zero to `adk web` in one sitting",
    duration: "50 min",
    kicker: "Setup & first run",
    summary: "Create a real ADK project, connect a Gemini key, and run it through both the CLI and the development UI.",
    objectives: [
      "Install ADK in an isolated environment and scaffold an agent project.",
      "Configure a Gemini API key without committing it.",
      "Use `adk run` and `adk web`, and know why the web UI is development-only."
    ],
    sections: [
      { type: "p", html: "The current quickstart is deliberately small: install the package, run <code>adk create</code>, edit <code>agent.py</code>, set a key, run. We use Python 3.11 or newer. The 2.17.1 package metadata lists 3.11+ classifiers; the quickstart still says 3.10+, so 3.11+ satisfies both." },
      { type: "code", lang: "shell", title: "Terminal: scaffold and install", code: "python -m venv .venv\n# Windows PowerShell:\n.venv\\Scripts\\Activate.ps1\n# macOS / Linux:\n# source .venv/bin/activate\n\npip install --upgrade pip\npip install google-adk\n\nadk create campus_concierge", caption: "Run `adk create` from the directory that should contain the project. It generates agent.py, .env, and __init__.py." },
      { type: "p", html: "Open <code>campus_concierge/.env</code>. For Gemini API access from AI Studio, put your key there. For Google Cloud / Agent Platform access, use project, location, and Vertex settings instead. Never commit this file; add <code>.env</code> and <code>.venv/</code> to <code>.gitignore</code>." },
      { type: "code", lang: "shell", title: "campus_concierge/.env", code: "# Gemini API (Google AI Studio) — local development\nGOOGLE_API_KEY=\"your-real-key-here\"\n\n# Google Cloud alternative (do not mix both modes in one run)\n# GOOGLE_CLOUD_PROJECT=\"your-project-id\"\n# GOOGLE_CLOUD_LOCATION=\"us-central1\"\n# GOOGLE_GENAI_USE_VERTEXAI=True", caption: "Pick one auth mode. The key is a secret; treat it like a password." },
      { type: "callout", tone: "danger", title: "Never paste a key into a tutorial field", html: "This site does not ask for API keys and runs entirely in your browser. Keys belong in your local environment or a secret manager — not in source files, screenshots, chat messages, or a frontend bundle." },
      { type: "h2", text: "Run it two ways" },
      { type: "code", lang: "shell", title: "Terminal: talk to your agent", code: "# Interactive terminal session\nadk run campus_concierge\n\n# Development web UI (run from the parent directory)\nadk web --port 8000\n\n# One-shot query\nadk run campus_concierge \"What can you help me with?\"", caption: "`adk web` serves the ADK development UI at http://localhost:8000. It is for testing and debugging, not for production." },
      { type: "p", html: "The web UI is your microscope: chat, session switching, state inspection, raw events, evaluation sets, and a trace viewer with event, request, response, and graph views. It is also explicitly marked <strong>not for production</strong>. Later, in Week 4, you will deploy the API server or a custom FastAPI app instead." },
      { type: "widget", id: "terminal-sim", title: "Command cockpit", desc: "Try the commands from this lesson. This simulator runs locally in the page and prints what you should expect — it does not execute a real shell.", tag: "Simulator" },
      { type: "h2", text: "Your project layout" },
      { type: "code", lang: "text", title: "Minimal ADK project", code: "campus_concierge/\n├── __init__.py      # from . import agent\n├── agent.py         # exposes root_agent\n├── .env             # secrets and runtime configuration (gitignored)\n└── requirements.txt # optional at scaffold time; add google-adk", caption: "The one required contract is that `agent.py` exposes `root_agent`." },
      { type: "callout", tone: "tip", title: "Troubleshooting first", html: "If imports fail, confirm you activated the same virtual environment where <code>google-adk</code> was installed. If the model returns 401/403, re-check the key or Google Cloud auth mode. If <code>adk web</code> shows no agents, run it from the <strong>parent</strong> directory of <code>campus_concierge/</code>." }
    ],
    quiz: [
      { q: "Where should `adk web` be launched for a project at `./agents/campus_concierge`?", options: ["Inside campus_concierge/", "From the parent directory, ./agents", "Only from the repository root", "adk web does not accept a directory"], answer: 1, explain: "Launch ADK Web from the directory containing your agent folder (or point it at the single agent folder when supported)." },
      { q: "Which statement about the ADK web UI is true?", options: ["It is the recommended production frontend.", "It is a development tool for chat, sessions, state, events, evals, and traces.", "It replaces `adk run` permanently.", "It stores all sessions in Cloud SQL by default."], answer: 1, explain: "Official docs mark ADK Web development-only. It is excellent for debugging and evaluation work, not for customer-facing production." },
      { q: "What should be true of `.env`?", options: ["It is committed so teammates can run the project.", "It contains no secrets and only UI themes.", "It is gitignored and its secrets are managed outside source control.", "It must be copied into agent.py before deployment."], answer: 2, explain: "Secrets should never be committed. Use local environment files for development and Secret Manager or workload identity in production." }
    ],
    sources: [
      { label: "Python quickstart", url: "https://adk.dev/get-started/python/index.md" },
      { label: "Use the Web Interface", url: "https://adk.dev/runtime/web-interface/index.md" },
      { label: "Use the Command Line", url: "https://adk.dev/runtime/command-line/index.md" }
    ]
  },
  {
    id: "1-3",
    week: 1,
    day: 3,
    title: "Tools are prompts with type signatures",
    duration: "50 min",
    kicker: "Capability design",
    summary: "A tool is the contract between a probabilistic model and deterministic code. Make the contract obvious, narrow, and hard to misuse.",
    objectives: [
      "Write a tool whose docstring, type hints, and return shape are unambiguous to a model.",
      "Use ToolContext for state and actions without leaking it into the schema.",
      "Recognize common tool design failures before they become hallucinated arguments."
    ],
    sections: [
      { type: "p", html: "When you pass a plain Python function to an agent's <code>tools</code> list, ADK wraps it as a <code>FunctionTool</code>. The framework reads the signature, type hints, defaults, and docstring to produce the declaration the model sees. The model never reads your implementation. A vague docstring becomes a vague capability." },
      { type: "h2", text: "Bad tool, good tool" },
      { type: "code", lang: "python", title: "Avoid: ambiguous contract", code: "def search(q):\n    \"\"\"Search stuff.\"\"\"\n    return db.search(q)  # tuple: not JSON-serializable, shape unknown", caption: "No type hints, no parameter description, no return contract, and a non-JSON return value." },
      { type: "code", lang: "python", title: "Prefer: explicit contract", code: "from typing import Literal\n\ndef search_courses(\n    interest: str,\n    level: Literal[\"intro\", \"intermediate\", \"advanced\"] = \"intro\",\n    limit: int = 3,\n) -> dict:\n    \"\"\"Search the course catalog for classes matching a student interest.\n\n    Use this when the student asks what to take, wants a recommendation,\n    or asks whether a topic is offered.\n\n    Args:\n        interest: Subject area, e.g. 'robotics' or 'creative writing'.\n        level: Course difficulty. Defaults to 'intro'.\n        limit: Maximum number of courses to return (1-10). Defaults to 3.\n\n    Returns:\n        A dict with status ('success' or 'error'). On success, results is\n        a list of objects with course_id, title, and level. On error,\n        error_message explains what went wrong.\n    \"\"\"\n    if not interest.strip():\n        return {\"status\": \"error\", \"error_message\": \"interest must not be empty\"}\n    rows = CATALOG.search(interest, level=level, limit=min(limit, 10))\n    return {\n        \"status\": \"success\",\n        \"results\": [\n            {\"course_id\": r.id, \"title\": r.title, \"level\": r.level}\n            for r in rows\n        ],\n    }", caption: "The docstring is the tool's user manual for the model. Describe when to use it, every argument, and the exact return shape." },
      { type: "h2", text: "Rules that survive real usage" },
      { type: "list", items: [
        "<strong>Required means typed with no default.</strong> <code>Optional[str]</code> alone is still required; add <code>= None</code> to make it optional.",
        "<strong>Do not accept <code>*args</code> or <code>**kwargs</code> for model-facing data.</strong> ADK ignores them when generating the schema, so the model cannot fill them.",
        "<strong>Return JSON-serializable data.</strong> A small, stable dict with <code>status</code> plus either data or an error message is easy for the model to reason about and easy to evaluate.",
        "<strong>Keep tools narrow.</strong> Prefer <code>get_refund_status(order_id)</code> over <code>run_sql(query)</code>. Narrow tools eliminate classes of bad actions deterministically.",
        "<strong>Never rely on the docstring for security.</strong> Enforce authorization, scope, and validation inside the function."
      ]},
      { type: "h2", text: "ToolContext: hidden context injection" },
      { type: "p", html: "Add a parameter typed <code>ToolContext</code> when a tool needs the session, state, or action controls. ADK injects it automatically and hides it from the model's schema." },
      { type: "code", lang: "python", title: "State-aware tool", code: "from google.adk.tools import ToolContext\n\ndef remember_interest(interest: str, tool_context: ToolContext) -> dict:\n    \"\"\"Save the student's stated academic interest for this conversation.\n\n    Args:\n        interest: The subject the student wants to explore.\n    \"\"\"\n    tool_context.state[\"last_interest\"] = interest\n    return {\"status\": \"success\", \"saved\": interest}", caption: "State writes made through ToolContext are managed by the session service. Use this for small, serializable facts." },
      { type: "callout", tone: "tip", title: "Design test", html: "Give your tool declaration to a competent human who has never seen the code. If they cannot predict what arguments are valid and what shape comes back, the model will struggle too. Fix the contract before you tune the prompt." }
    ],
    quiz: [
      { q: "Which parameter is optional to the model?", options: ["`interest: str`", "`level: str`", "`limit: int = 3`", "`tool_context: ToolContext`"], answer: 2, explain: "A parameter is optional only when it has a default. ToolContext is injected and hidden from the model." },
      { q: "What should a tool return when the requested record does not exist?", options: ["Raise an uncaught exception and crash the turn.", "Return a structured error the model can explain to the user.", "Return an empty string and hope.", "Silently create the record."], answer: 1, explain: "A structured error lets the model recover or tell the user what to do. (In ADK 2.0, let genuine infrastructure failures propagate so retry logic can see them.)" },
      { q: "Why is `run_sql(query)` a risky model-facing tool?", options: ["SQL is too short.", "It exposes a broad action space instead of a narrow, validated capability.", "ADK cannot call SQL functions.", "It always uses too many tokens."], answer: 1, explain: "A narrow parameterized tool plus in-tool policy checks is safer than giving the model arbitrary query authority." }
    ],
    sources: [
      { label: "Function tools", url: "https://adk.dev/tools-custom/function-tools/index.md" },
      { label: "Safety and security: in-tool guardrails", url: "https://adk.dev/safety/index.md" }
    ]
  },
  {
    id: "1-4",
    week: 1,
    day: 4,
    title: "Sessions are threads; state is a scratchpad",
    duration: "50 min",
    kicker: "Context & memory",
    summary: "Learn what belongs in a session, what belongs in state, what belongs in memory, and how prefixes change scope and persistence.",
    objectives: [
      "Distinguish Session, State, Memory, and Artifacts.",
      "Choose the right state prefix: session, `user:`, `app:`, or `temp:`.",
      "Access and update state from tools and instructions safely."
    ],
    sections: [
      { type: "p", html: "An ADK <strong>Session</strong> is one conversation thread. It contains the event history and a <code>state</code> dictionary. A <strong>SessionService</strong> creates, fetches, and persists sessions. A <strong>MemoryService</strong> is a separate, searchable, cross-session knowledge store. <strong>Artifacts</strong> are files or blobs attached to a session or user, not chat scratch data." },
      { type: "table", headers: ["Question", "Use"], rows: [
        ["What has happened in this conversation?", "<strong>Session events</strong> (managed by the runtime)."],
        ["What are we in the middle of doing?", "<strong>Session state</strong>, e.g. <code>booking_step</code>."],
        ["What should this user be remembered for next time?", "<strong>User state</strong> with <code>user:</code> prefix, or long-term Memory."],
        ["What should every user of the app share?", "<strong>App state</strong> with <code>app:</code> prefix."],
        ["What only matters inside this one invocation?", "<strong>Temp state</strong> with <code>temp:</code> prefix."],
        ["Where does a generated PDF or image go?", "<strong>Artifacts</strong>."]
      ]},
      { type: "h2", text: "Scopes are encoded in the key" },
      { type: "code", lang: "python", title: "State scopes", code: "# Session-scoped: this conversation only (default)\ntool_context.state[\"last_interest\"] = \"robotics\"\n\n# User-scoped: shared across this user's sessions in the app\ntool_context.state[\"user:preferred_campus\"] = \"north\"\n\n# App-scoped: shared by every user and session\ntool_context.state[\"app:catalog_version\"] = \"2026-12\"\n\n# Invocation-scoped: discarded when this turn finishes\ntool_context.state[\"temp:raw_search_rows\"] = rows", caption: "Use prefixes deliberately. A fact that must survive a new conversation is not session state." },
      { type: "widget", id: "state-sorter", title: "Put it in the right bucket", desc: "Pick the narrowest correct scope for each piece of data.", tag: "Interact" },
      { type: "h2", text: "Injecting state into instructions" },
      { type: "p", html: "An <code>LlmAgent</code> instruction can reference state with <code>{key}</code>. The runtime substitutes the value before calling the model. Use <code>{key?}</code> when the key may be absent, and use an <code>InstructionProvider</code> when you need literal curly braces." },
      { type: "code", lang: "python", title: "Dynamic instruction", code: "agent = Agent(\n    name=\"advisor\",\n    model=\"gemini-flash-latest\",\n    instruction=(\n        \"You are a campus advisor. \"\n        \"The student's current interest is {last_interest?}. \"\n        \"Recommend no more than two courses and cite tool results.\"\n    ),\n    tools=[search_courses],\n)", caption: "State injection personalizes the prompt without rebuilding the agent." },
      { type: "callout", tone: "warning", title: "State is data, not a secret vault", html: "State values must be serializable and may be persisted by a database or managed session service. Do not place API keys, raw credentials, or large binary payloads in state. Do not store live connections or arbitrary class instances." },
      { type: "h2", text: "Persistence is a service choice" },
      { type: "p", html: "<code>InMemorySessionService</code> is ideal for local development and is lost on restart. For production, use <code>DatabaseSessionService</code> (for example SQLite during development or a server database) or <code>VertexAiSessionService</code> on Agent Runtime. The web UI uses local SQLite by default for sessions, but that does not make your deployment persistent." },
      { type: "callout", tone: "key", title: "Memory is not a transcript", html: "Memory is knowledge you choose to ingest and later search. The official docs recommend adding completed sessions to memory only when you want cross-session recall — for example, preferences and facts. Always consider what data retention and privacy policy that implies." }
    ],
    quiz: [
      { q: "A user says, 'I prefer afternoon classes' and wants that remembered in future conversations. Where should it go?", options: ["Session state without a prefix", "User-scoped state (`user:preferred_time`) or Memory", "Temp state", "A tool docstring"], answer: 1, explain: "You need cross-session persistence for that user. Use `user:` state or a MemoryService designed for long-term knowledge." },
      { q: "What does `temp:` state mean?", options: ["It persists for seven days.", "It is shared across all users.", "It is scoped to the current invocation and discarded afterwards.", "It encrypts state values."], answer: 2, explain: "Temp state is for intermediate data within one invocation; it is not for anything that must survive the turn." },
      { q: "Which is the best artifact use case?", options: ["Storing the user's last message", "Saving a generated PDF report", "Choosing a model", "Storing an API key"], answer: 1, explain: "Artifacts handle binary/file payloads. Chat state belongs in session state, and secrets belong in a secret manager." }
    ],
    sources: [
      { label: "Sessions, state, and memory", url: "https://adk.dev/sessions/index.md" },
      { label: "State: scopes and prefixes", url: "https://adk.dev/sessions/state/index.md" }
    ]
  },
  {
    id: "1-5",
    week: 1,
    day: 5,
    title: "Build day: Campus Concierge v0.1",
    duration: "90 min",
    kicker: "Week 1 lab",
    summary: "Assemble a single-agent concierge with three tools, a state update, and a trace you can read. This is the base you will evolve for the next three weeks.",
    objectives: [
      "Run a multi-tool agent against a local project.",
      "Inspect at least one successful tool call and one error path in ADK Web.",
      "Record what worked and what broke for your Week 1 checkpoint."
    ],
    sections: [
      { type: "p", html: "Today is build time. The lab repository already contains the deterministic tools and starter tests in <code>labs/</code>; the goal of this lesson is to understand the agent that connects them. The scenario: a student asks what to study, wants to know if a room is free, and asks you to remember an interest." },
      { type: "lab", title: "Campus Concierge v0.1", time: "60–90 min", intro: "Build one agent with three tools and get it running locally.", steps: [
        "Copy or open <code>labs/campus_concierge/</code>.",
        "Add your local <code>.env</code> with a Gemini API key, or export the key in your shell.",
        "Read <code>tools.py</code> and <code>agent.py</code>. Notice how each tool returns a dict with <code>status</code>.",
        "Run <code>adk run campus_concierge</code> from <code>labs/</code>. Ask: <em>I like robotics—what should I take?</em>",
        "Run <code>adk web</code> from <code>labs/</code>. Open the session, inspect the tool events, and check that <code>last_interest</code> appears in session state.",
        "Break something on purpose: ask about a course that does not exist. Confirm the agent reports the structured error instead of inventing a course."
      ], deliverable: "A running agent, one screenshot of a successful trace, and a one-sentence note on which tool was called first." },
      { type: "h2", text: "Reference implementation" },
      { type: "code", lang: "python", title: "labs/campus_concierge/agent.py", code: "from google.adk import Agent\nfrom google.adk.tools import ToolContext\n\nfrom .tools import check_room_availability, search_courses\n\n\ndef remember_interest(interest: str, tool_context: ToolContext) -> dict:\n    \"\"\"Remember the student's academic interest for this conversation.\n\n    Args:\n        interest: The subject the student wants to explore.\n    \"\"\"\n    cleaned = interest.strip()\n    if not cleaned:\n        return {\"status\": \"error\", \"error_message\": \"interest must not be empty\"}\n    tool_context.state[\"last_interest\"] = cleaned\n    return {\"status\": \"success\", \"remembered\": cleaned}\n\n\nroot_agent = Agent(\n    name=\"campus_concierge\",\n    model=\"gemini-flash-latest\",\n    description=\"Helps students explore courses and find study rooms.\",\n    instruction=(\n        \"You are a concise, friendly campus concierge. \"\n        \"Use search_courses for course recommendations, \"\n        \"check_room_availability for room checks, and \"\n        \"remember_interest when a student states an academic interest. \"\n        \"The student's current interest is {last_interest?}. \"\n        \"Never invent courses or room availability. \"\n        \"If a tool returns status=error, explain the issue and ask one useful follow-up.\"\n    ),\n    tools=[search_courses, check_room_availability, remember_interest],\n)", caption: "The agent is intentionally small. The contract is in the tools and the instruction." },
      { type: "code", lang: "shell", title: "Terminal: run the lab", code: "cd labs\nadk run campus_concierge\n# or\nadk web --port 8000", caption: "Run from `labs/` so ADK finds the `campus_concierge` package." },
      { type: "widget", id: "checklist", title: "Week 1 exit checklist", desc: "Tick each item only after you have seen it with your own eyes.", tag: "Checkpoint", items: [
        "The agent starts without import or authentication errors.",
        "A course question triggers search_courses and cites its result.",
        "A room question with an unknown building returns a clear error.",
        "The state key last_interest is visible in the session after asking the agent to remember an interest.",
        "I can explain why I used tool state instead of a global Python variable."
      ] },
      { type: "callout", tone: "tip", title: "Save your work", html: "Commit your Week 1 project. You will add a structured output, specialist agents, and a graph workflow to this same project in Week 2. Keeping the working baseline makes regressions obvious." }
    ],
    quiz: [
      { q: "Why does `remember_interest` take `ToolContext` instead of asking the model to pass a session ID?", options: ["Session IDs are secret.", "ADK injects the context automatically, hiding it from the model's schema and preventing spoofing.", "ToolContext makes the tool run faster.", "It is required for all Python functions."], answer: 1, explain: "Context injection keeps framework plumbing out of the model-visible contract and prevents the model from choosing which session to mutate." },
      { q: "What is the best next step after a tool returns `status: error`?", options: ["Have the agent guess a plausible answer.", "Let the agent explain the structured error and ask one useful clarification.", "Silently retry forever.", "Delete the error path."], answer: 1, explain: "Structured errors are information. The agent should surface them and recover with a focused follow-up, not hallucinate." },
      { q: "Which output is a valid, JSON-serializable tool result?", options: ["A database connection object", "A Python generator", "`{\"status\": \"success\", \"courses\": [{\"course_id\": \"CS101\"}]}`", "`None` with no explanation"], answer: 2, explain: "Small JSON-serializable dicts with clear success/error shapes are easiest for the model and for tests to handle." }
    ],
    sources: [
      { label: "Python quickstart", url: "https://adk.dev/get-started/python/index.md" },
      { label: "Build your agent: multi-tool tutorial", url: "https://adk.dev/tutorials/index.md" },
      { label: "Function tools", url: "https://adk.dev/tools-custom/function-tools/index.md" }
    ]
  }
]);
