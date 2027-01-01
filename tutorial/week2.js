/* Week 2 — Control */
window.addLessons([
  {
    id: "2-1",
    week: 2,
    day: 1,
    title: "Structured output beats hopeful parsing",
    duration: "45 min",
    kicker: "Typed contracts",
    summary: "When another node or service consumes a model's answer, make it a schema — not a paragraph you hope to regex later.",
    objectives: [
      "Define a Pydantic output schema and attach it to an agent.",
      "Know the cost of `output_schema`: tool calling and delegation are disabled for that agent.",
      "Use `single_turn` specialist agents as typed nodes inside a larger flow."
    ],
    sections: [
      { type: "p", html: "An LLM response is prose by default. Prose is fine for a human reader and terrible for a downstream branch. ADK lets an <code>LlmAgent</code> return a <strong>Pydantic model</strong> via <code>output_schema</code>, and an <code>output_key</code> can save the structured result into session state for later nodes." },
      { type: "h2", text: "A classifier with no escape hatch" },
      { type: "code", lang: "python", title: "Typed routing decision", code: "from typing import Literal\nfrom pydantic import BaseModel, Field\nfrom google.adk import Agent\n\nclass Triage(BaseModel):\n    \"\"\"Structured decision produced by the triage specialist.\"\"\"\n    route: Literal[\"courses\", \"rooms\", \"unknown\"] = Field(\n        description=\"Which specialist should handle the request.\"\n    )\n    reason: str = Field(description=\"One concise sentence explaining the route.\")\n    student_goal: str = Field(description=\"The student's request, restated cleanly.\")\n\ntriage_agent = Agent(\n    name=\"triage_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    instruction=(\n        \"Classify the student's message into courses, rooms, or unknown. \"\n        \"Use unknown when the request is outside campus advising and room booking.\"\n    ),\n    output_schema=Triage,\n)", caption: "The schema is the contract. The model fills fields; it does not invent a new format." },
      { type: "callout", tone: "warning", title: "The output_schema trade-off", html: "In current ADK, setting <code>output_schema</code> disables tool calling and sub-agent delegation for that agent. That is usually what you want for a classifier or extractor. If the same agent needs tools <em>and</em> structured output, split the work: a tool-using specialist gathers facts, then a second agent (or a plain function) normalizes the result." },
      { type: "widget", id: "schema-builder", title: "Build a schema", desc: "Select fields, toggle constraints, and copy the generated Pydantic model. The widget shows why schema choices are product choices.", tag: "Builder" },
      { type: "h2", text: "Use typed output as a workflow seam" },
      { type: "p", html: "In a graph, a structured agent can sit between deterministic steps. The previous node's output becomes its input; its validated Pydantic object becomes the next node's input. That removes a whole class of parsing bugs and keeps prompts smaller, because the next specialist receives only what it needs." },
      { type: "code", lang: "python", title: "Downstream consumer", code: "class CourseAdvice(BaseModel):\n    course_ids: list[str] = Field(description=\"IDs returned by search_courses, never invented.\")\n    summary: str\n    next_question: str\n\nadvice_agent = Agent(\n    name=\"advice_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    input_schema=CourseAdvice,   # optional documentation of node input\n    instruction=\"Turn the supplied course data into advice for the student.\",\n)", caption: "Typed seams make graph nodes easier to test: feed a fixture object and assert the output shape." },
      { type: "callout", tone: "tip", title: "Field descriptions are prompts", html: "A Pydantic <code>Field(description=...)</code> becomes part of the schema the model sees. Write descriptions that define boundaries, such as “IDs returned by search_courses, never invented,” not vague labels." }
    ],
    quiz: [
      { q: "What happens when an agent sets `output_schema`?", options: ["It gets a faster model automatically.", "It can no longer call tools or delegate sub-agents.", "It stores every response in memory.", "It disables session state."], answer: 1, explain: "Structured output mode trades tool use and delegation for a validated output shape. Split responsibilities when both are needed." },
      { q: "Where should the boundary “never invent course IDs” live?", options: ["Only in the README", "In a field description and the instruction, backed by downstream validation", "Only in the database", "In the model name"], answer: 1, explain: "Field descriptions and instructions guide the model; deterministic validation still enforces the contract." },
      { q: "Why is `mode='single_turn'` useful for a classifier agent inside a workflow?", options: ["It makes the classifier chat with the user.", "It lets the classifier run without user interaction and return control automatically.", "It removes the need for an output schema.", "It permanently disables tools for all agents."], answer: 1, explain: "Single-turn agents are autonomous nodes: one input, one output, no user interaction, automatic return." }
    ],
    sources: [
      { label: "Collaborative agent teams & modes", url: "https://adk.dev/workflows/collaboration/index.md" },
      { label: "Graph-based agent workflows", url: "https://adk.dev/graphs/index.md" },
      { label: "Why we built ADK 2.0", url: "https://developers.googleblog.com/why-we-built-adk-20/" }
    ]
  },
  {
    id: "2-2",
    week: 2,
    day: 2,
    title: "Agent teams: delegate without losing the thread",
    duration: "50 min",
    kicker: "Specialists",
    summary: "Give each specialist one job, one context, and a clear mode. Learn when to transfer control, when to call an agent as a tool, and when to keep the parent in charge.",
    objectives: [
      "Choose between `chat`, `task`, and `single_turn` sub-agents.",
      "Write descriptions and bounded instructions that make delegation reliable.",
      "Compare sub-agent delegation, `AgentTool`, and workflow orchestration."
    ],
    sections: [
      { type: "p", html: "A multi-agent system is not a pile of agents with overlapping prompts. It is a set of <strong>bounded responsibilities</strong>. A coordinator decides who should work; a specialist receives a narrower problem, a narrower toolset, and a narrower context. ADK supports this at two levels: an <code>LlmAgent</code> can declare <code>sub_agents</code> for model-driven delegation, and a <code>Workflow</code> can place agents as explicit nodes for deterministic orchestration." },
      { type: "h2", text: "Modes define how a specialist returns" },
      { type: "table", headers: ["Mode", "Can ask user?", "Returns to parent", "Best for"], rows: [
        ["<code>chat</code>", "Yes", "Manual", "A conversational specialist the user should talk to directly."],
        ["<code>task</code>", "Yes, for clarification", "Automatic", "A bounded task that may need one or two missing details."],
        ["<code>single_turn</code>", "No", "Automatic", "Classification, extraction, drafting, parallel work — no user interaction."]
      ]},
      { type: "code", lang: "python", title: "Coordinator with specialists", code: "from google.adk import Agent\nfrom .tools import search_courses, check_room_availability\n\ncourses_agent = Agent(\n    name=\"courses_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"task\",\n    description=\"Answers questions about course offerings and recommends classes.\",\n    instruction=(\n        \"Help students choose courses. Search before recommending. \"\n        \"If an interest is too broad, ask at most one clarifying question. \"\n        \"Cite course IDs from tool results and never invent a course.\"\n    ),\n    tools=[search_courses],\n)\n\nrooms_agent = Agent(\n    name=\"rooms_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"task\",\n    description=\"Checks study-room availability for a building and day.\",\n    instruction=(\n        \"Check availability before promising a room. If building or day is \"\n        \"missing, ask one brief question. Report unavailable options honestly.\"\n    ),\n    tools=[check_room_availability],\n)\n\nroot_agent = Agent(\n    name=\"campus_concierge\",\n    model=\"gemini-flash-latest\",\n    description=\"Coordinates course and room questions for students.\",\n    instruction=(\n        \"You are the coordinator. Delegate course questions to courses_agent \"\n        \"and room questions to rooms_agent. Never answer campus facts yourself \"\n        \"when a specialist owns the fact. Combine their answers concisely.\"\n    ),\n    sub_agents=[courses_agent, rooms_agent],\n)", caption: "Descriptions matter: a coordinator uses them to pick the right specialist." },
      { type: "callout", tone: "key", title: "Delegation is still a model decision", html: "In a coordinator-with-sub-agents design, the model chooses whom to call. If a routing decision must be deterministic or audited, make it a graph route instead (next lesson). Modes bound <em>how</em> a sub-agent works; they do not make delegation infallible." },
      { type: "widget", id: "delegation-sorter", title: "Pick the operating mode", desc: "For each specialist, pick chat, task, or single_turn.", tag: "Interact" },
      { type: "h2", text: "Transfer, tool, or node?" },
      { type: "table", headers: ["Pattern", "Who keeps control?", "Context impact", "Use when"], rows: [
        ["<code>sub_agents=[...]</code>", "Coordinator (in chat mode), via delegation", "Specialist gets its own loop; result returns to parent", "Model-driven triage among specialists."],
        ["<code>AgentTool(specialist)</code>", "Parent calls specialist and continues", "Intermediate tool calls stay out of the parent context", "Parent must stay in control and get a compact result."],
        ["<code>Workflow</code> node", "Deterministic graph", "Only the node's typed output flows to the next node", "Known order, compliance, fan-out/fan-in, auditability."]
      ]},
      { type: "code", lang: "python", title: "Agent as a tool", code: "from google.adk.tools import AgentTool\n\nresearch_agent = Agent(name=\"research_agent\", mode=\"task\", description=\"Finds course information.\", ...)\n\nroot_agent = Agent(\n    name=\"advisor\",\n    model=\"gemini-flash-latest\",\n    instruction=\"Use the research specialist and then give one recommendation.\",\n    tools=[AgentTool(research_agent, skip_summarization=False)],\n)", caption: "AgentTool keeps the parent in charge; the call is a tool invocation rather than a transfer." },
      { type: "callout", tone: "tip", title: "One job per specialist", html: "If a specialist's description needs “and” three times, split it. Narrow scope improves tool choice, makes evaluation specific, and prevents every prompt from carrying every rule." }
    ],
    quiz: [
      { q: "Which mode is the best fit for a sub-agent that must classify an incoming request without talking to the user?", options: ["chat", "task", "single_turn", "sequential"], answer: 2, explain: "single_turn is autonomous and automatically returns control. It has no user interaction." },
      { q: "Why use `AgentTool` instead of `sub_agents` delegation?", options: ["It allows remote agents only.", "The parent keeps control and the specialist's intermediate work can stay out of the parent's context.", "It disables tool calling.", "It guarantees determinism without a graph."], answer: 1, explain: "AgentTool treats a specialist as a callable capability. The parent remains in control and receives a compact result." },
      { q: "What is the most important field for reliable delegation?", options: ["A long name", "A clear description of the specialist's bounded responsibility", "Maximum output tokens", "The model provider"], answer: 1, explain: "The coordinator chooses delegates based on descriptions. A crisp description is part of the routing contract." }
    ],
    sources: [
      { label: "Build collaborative agent teams", url: "https://adk.dev/workflows/collaboration/index.md" },
      { label: "MCP tools: delegation trade-offs", url: "https://adk.dev/tools-custom/mcp-tools/index.md" }
    ]
  },
  {
    id: "2-3",
    week: 2,
    day: 3,
    title: "Graphs: make the happy path inevitable",
    duration: "55 min",
    kicker: "Deterministic orchestration",
    summary: "Build an ADK 2.0 Workflow with explicit nodes, typed data flow, and branches. The graph is the compliance boundary; the model only works inside its nodes.",
    objectives: [
      "Define a sequential graph with `START` and typed function nodes.",
      "Feed a node's output into the next node without hidden state.",
      "Route a branch with an `Event(route=...)` and a route map."
    ],
    sections: [
      { type: "p", html: "A <code>Workflow</code> is a graph of nodes. Each node can be a Python function, an <code>LlmAgent</code>, a tool, or another workflow. Edges declare what runs next. Values returned by one node flow to the next as its typed input. This is the core of ADK 2.0: <strong>control flow is code; language work is confined</strong>." },
      { type: "code", lang: "python", title: "Sequential graph", code: "from google.adk import Agent, Event, Workflow\nfrom pydantic import BaseModel\n\nclass StudentNeed(BaseModel):\n    interest: str\n    level: str\n\nclass CourseWindow(BaseModel):\n    courses: list[dict]\n    student: StudentNeed\n\nintake_agent = Agent(\n    name=\"intake_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    instruction=\"Extract the student's academic interest and level.\",\n    output_schema=StudentNeed,\n)\n\ndef find_courses(node_input: StudentNeed) -> CourseWindow:\n    rows = catalog.search(node_input.interest, level=node_input.level, limit=3)\n    return CourseWindow(courses=rows, student=node_input)\n\nreport_agent = Agent(\n    name=\"report_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    instruction=(\n        \"Using only the supplied CourseWindow, write a short recommendation. \"\n        \"Mention each course by ID and title. Do not add courses.\"\n    ),\n)\n\nroot_agent = Workflow(\n    name=\"course_discovery\",\n    edges=[(\"START\", intake_agent, find_courses, report_agent)],\n)", caption: "A sequential edge row runs each node once, in order, passing output to input." },
      { type: "callout", tone: "key", title: "No LLM in the middle", html: "The catalog lookup is a typed function node. It is fast, testable, and cannot hallucinate. The LLM handles extraction and prose — the two steps that actually need language understanding." },
      { type: "h2", text: "Routes are explicit dispatch tables" },
      { type: "code", lang: "python", title: "Conditional branch", code: "def route_need(node_input: StudentNeed) -> Event:\n    # Deterministic policy: advanced requests go to a human advisor.\n    if node_input.level == \"advanced\":\n        return Event(route=\"ADVANCED\", output=node_input)\n    return Event(route=\"STANDARD\", output=node_input)\n\nroot_agent = Workflow(\n    name=\"course_route\",\n    edges=[\n        (\"START\", intake_agent, route_need),\n        (route_need, {\n            \"ADVANCED\": human_handoff_node,\n            \"STANDARD\": find_courses,\n        }),\n    ],\n)", caption: "A function node returns Event(route=...); a following route-map edge sends execution to the matching node. Route keys can be strings, numbers, or booleans." },
      { type: "widget", id: "graph-builder", title: "Wire the graph", desc: "A student refund-style request has arrived. Pick the correct next node for each edge. The graph validates order before any model is called.", tag: "Builder" },
      { type: "h2", text: "Why this is safer than a bigger prompt" },
      { type: "list", items: [
        "<strong>Unauthorized paths do not exist.</strong> If the graph has no edge from a node to <code>issue_refund</code>, a prompt injection inside that node cannot invoke it.",
        "<strong>Context stays small.</strong> Each node receives only the prior node's output, not the entire tool history.",
        "<strong>Failures are visible.</strong> A function node raises an exception; the graph can route or retry it. A model loop can silently skip a step.",
        "<strong>Parallel work is a topology choice.</strong> Fan-out and fan-in are edges, not an emergent property of a prompt."
      ]},
      { type: "callout", tone: "warning", title: "Graph nodes still need judgment", html: "A deterministic graph cannot fix a bad classifier. If a route depends on an LLM judgment, evaluate that judgment separately (Week 4) and give it a confidence or fallback route. “Unknown” should be a real destination, not a swallowed error." }
    ],
    quiz: [
      { q: "In a sequential edge `('START', A, B, C)`, what does C receive?", options: ["The original user message only", "The output of B", "The outputs of A and B merged automatically", "Nothing; state must be used"], answer: 1, explain: "Each node's output becomes the next node's input. That is typed data flow without manual state writes." },
      { q: "How does a Python function node trigger a branch?", options: ["It calls a sub-agent.", "It returns `Event(route='...')` and a route-map edge dispatches it.", "It edits the instruction string.", "It raises an exception."], answer: 1, explain: "The router returns an Event with a route value; the following dict edge maps route values to target nodes." },
      { q: "Why is a graph safer against unauthorized actions?", options: ["Graphs use stronger models.", "Only edges that exist can execute; there is no model-chosen path to an unconnected action.", "Graphs do not use prompts.", "They encrypt tool calls automatically."], answer: 1, explain: "The topology is a hard boundary. Prompt injection can influence a node's output, but it cannot add missing edges or nodes." }
    ],
    sources: [
      { label: "Graph-based agent workflows", url: "https://adk.dev/graphs/index.md" },
      { label: "Build graph routes", url: "https://adk.dev/graphs/routes/index.md" },
      { label: "Why we built ADK 2.0", url: "https://developers.googleblog.com/why-we-built-adk-20/" }
    ]
  },
  {
    id: "2-4",
    week: 2,
    day: 4,
    title: "Dynamic workflows: when the graph bends",
    duration: "50 min",
    kicker: "Loops & adaptivity",
    summary: "Some flows need loops, retries, and data-dependent branching. Use dynamic workflow nodes — plain async code with checkpointing — instead of contorting a static graph.",
    objectives: [
      "Write a dynamic node with `@node` and call child nodes via `ctx.run_node`.",
      "Know when to choose a dynamic workflow over a static graph.",
      "Read a trace and identify where a retry or loop should have stopped."
    ],
    sections: [
      { type: "p", html: "Static graph edges are excellent for known processes. They become awkward when the process needs a loop that keeps refining until a judge passes, or a branch based on runtime data assembled across several steps. ADK 2.0's <strong>dynamic workflows</strong> let you drive nodes from ordinary Python control flow. The runtime still executes each node and checkpoints completed work, so resuming after a pause does not redo finished steps." },
      { type: "code", lang: "python", title: "Dynamic workflow with a loop", code: "from typing import Any\nfrom google.adk import Workflow\nfrom google.adk.workflow import node\n\n@node(name=\"draft_fix\")\ndef draft_fix(node_input: Any):\n    \"\"\"Deterministically build a proposed fix from the issue text.\"\"\"\n    return {\"issue\": node_input, \"attempt\": 1}\n\n@node(rerun_on_resume=True)\nasync def refine_until_clean(ctx, node_input: str) -> str:\n    \"\"\"Loop up to three times until a checker says the draft is clean.\"\"\"\n    draft = await ctx.run_node(draft_fix, node_input=node_input)\n    for attempt in range(2):\n        if await ctx.run_node(is_clean, node_input=draft):\n            return draft\n        draft = await ctx.run_node(revise, node_input=draft)\n    return draft\n\nroot_agent = Workflow(\n    name=\"support_refinement\",\n    edges=[(\"START\", refine_until_clean)],\n)", caption: "A dynamic orchestrator calls child nodes. `rerun_on_resume=True` is required for any node that calls `ctx.run_node()`." },
      { type: "callout", tone: "warning", title: "Checkpoint rule", html: "Dynamic orchestrators must set <code>rerun_on_resume=True</code>. On resume, the orchestrator body re-runs, but completed child activations replay from checkpoints rather than executing again. A leaf node does not need this; it defaults to handoff behavior." },
      { type: "h2", text: "Static graph or dynamic code?" },
      { type: "table", headers: ["Situation", "Choose"], rows: [
        ["Stable steps with known order", "Static <code>Workflow</code> edge row"],
        ["Policy routes with explicit keys", "Route map"],
        ["Unknown number of refinement iterations", "Dynamic loop with a max bound"],
        ["Data-dependent fan-out", "Dynamic code calling nodes, or parallel branches"],
        ["Human approval in the middle", "Graph HITL node or tool confirmation"],
        ["Complex recursive task decomposition", "Dynamic workflow"]
      ]},
      { type: "widget", id: "trace-detective", title: "Trace detective", desc: "This run went wrong. Click the first step that is genuinely responsible for the failure — not just the last one that looks bad.", tag: "Investigate" },
      { type: "h2", text: "Bound every loop" },
      { type: "p", html: "Dynamic power needs guardrails. Always cap iterations, define a clear success predicate, and choose an explicit fallback for the exhausted case. Never write <code>while True</code> around a model call. Also let exceptions propagate out of tools and nodes: ADK 2.0 uses them for retries and telemetry. A broad <code>except Exception</code> that swallows failures disables that machinery." },
      { type: "code", lang: "python", title: "Explicit exhaustion path", code: "async def refine_until_clean(ctx, node_input: str) -> str:\n    draft = await ctx.run_node(draft_fix, node_input=node_input)\n    for _ in range(3):\n        verdict = await ctx.run_node(is_clean, node_input=draft)\n        if verdict.ok:\n            return draft\n        draft = await ctx.run_node(revise, node_input=draft)\n    return await ctx.run_node(escalate_to_human, node_input=draft)", caption: "Three attempts, then a visible escalation. No silent end state." }
    ],
    quiz: [
      { q: "When should you choose a dynamic workflow over a static graph?", options: ["Whenever a graph would need one conditional", "When control flow needs loops or runtime-dependent branching that static edges cannot express cleanly", "When you want no logging", "When the process is fully fixed and audited"], answer: 1, explain: "Static graphs suit known topologies. Dynamic workflows are for iterative, adaptive control flow." },
      { q: "What must a node that calls `ctx.run_node()` set?", options: ["`cache=False`", "`rerun_on_resume=True`", "`temperature=0`", "`output_schema=None`"], answer: 1, explain: "The orchestrator reruns on resume so completed children can be replayed from checkpoints." },
      { q: "Why is an unbounded `while True` around an LLM call a production bug?", options: ["It uses async.", "It makes evaluation impossible.", "It can burn tokens and latency forever when the success checker never passes.", "ADK forbids loops."], answer: 2, explain: "Every loop needs a cap and an explicit exhaustion path. This is a cost, reliability, and user-experience requirement." }
    ],
    sources: [
      { label: "Dynamic agent workflows", url: "https://adk.dev/graphs/dynamic/index.md" },
      { label: "ADK Python 2.0 breaking changes: retries", url: "https://adk.dev/2.0/adk-python/index.md" }
    ]
  },
  {
    id: "2-5",
    week: 2,
    day: 5,
    title: "Build day: Campus Concierge v1, a governed graph",
    duration: "90 min",
    kicker: "Week 2 lab",
    summary: "Replace the single-agent routing with a graph: typed triage, explicit routes, course lookup, and a final response. Keep a fallback for out-of-scope requests.",
    objectives: [
      "Run a multi-node graph end-to-end with typed data flow.",
      "Verify that an unknown request takes the fallback route instead of hallucinating.",
      "Inspect the ADK Web trace graph to confirm the path taken."
    ],
    sections: [
      { type: "p", html: "In Week 1 the model chose everything. This week you move routing into code. The graph accepts a student message, classifies it into a typed <code>Triage</code>, routes deterministically, and only then calls the appropriate capability. The unknown branch is a first-class route." },
      { type: "code", lang: "python", title: "campus_concierge/agent.py (v1)", code: "from typing import Literal\nfrom pydantic import BaseModel, Field\nfrom google.adk import Agent, Event, Workflow\nfrom .tools import search_courses, check_room_availability\n\nclass Triage(BaseModel):\n    route: Literal[\"courses\", \"rooms\", \"unknown\"] = Field(description=\"Where to send the request.\")\n    subject: str = Field(description=\"Course interest, building, or 'unknown'.\")\n\ntriage_agent = Agent(\n    name=\"triage_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    instruction=(\n        \"Route the student message. Use 'courses' for course or subject advice, \"\n        \"'rooms' for a building or study room, and 'unknown' for anything else.\"\n    ),\n    output_schema=Triage,\n)\n\ndef router(node_input: Triage) -> Event:\n    return Event(route=node_input.route, output=node_input)\n\ndef lookup_rooms(node_input: Triage) -> dict:\n    # The triage schema carries a building/day hint in real use; keep the lab simple.\n    result = check_room_availability(building=\"library\", day=\"monday\")\n    return {\"kind\": \"rooms\", \"result\": result, \"student_request\": node_input.subject}\n\ndef lookup_courses(node_input: Triage) -> dict:\n    result = search_courses(interest=node_input.subject or \"robotics\")\n    return {\"kind\": \"courses\", \"result\": result, \"student_request\": node_input.subject}\n\ncourses_agent = Agent(\n    name=\"courses_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    description=\"Turns course lookup results into advice.\",\n    instruction=(\"Use only the supplied lookup result. Cite course IDs. If empty, say so.\"),\n)\n\nrooms_agent = Agent(\n    name=\"rooms_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    description=\"Turns room lookup results into an answer.\",\n    instruction=\"Use only the supplied lookup result. Do not invent room numbers.\",\n)\n\nfallback_agent = Agent(\n    name=\"fallback_agent\",\n    model=\"gemini-flash-latest\",\n    mode=\"single_turn\",\n    instruction=\"Politely say you only help with courses and study rooms, and ask one clarifying question.\",\n)\n\nroot_agent = Workflow(\n    name=\"campus_concierge\",\n    edges=[\n        (\"START\", triage_agent, router),\n        (router, {\n            \"courses\": lookup_courses,\n            \"rooms\": lookup_rooms,\n            \"unknown\": fallback_agent,\n        }),\n        (lookup_courses, courses_agent),\n        (lookup_rooms, rooms_agent),\n    ],\n)", caption: "A typed triage feeds deterministic routes. Only the nodes that need language reasoning call a model." },
      { type: "lab", title: "Week 2 build", time: "60–90 min", intro: "Upgrade the working agent from Week 1.", steps: [
        "Create a branch or copy of your Week 1 project so the single-agent version is preserved.",
        "Implement <code>Triage</code>, the router, and the three branches shown above.",
        "Run <code>adk web</code> and ask three requests: one course question, one room question, and one unrelated question.",
        "Open the trace graph for each. Confirm the request took a different branch for each case.",
        "Inspect the output of <code>lookup_courses</code>: it should contain structured data, not prose.",
        "Write one sentence about which decisions are now deterministic that were previously prompt-driven."
      ], deliverable: "Three trace screenshots showing three distinct routes, plus a short architecture note." },
      { type: "widget", id: "checklist", title: "Week 2 exit checklist", desc: "Tick only after observing the behavior.", tag: "Checkpoint", items: [
        "I can explain why triage is an LLM node but routing is a function node.",
        "The unknown branch is implemented and returns a helpful fallback.",
        "No node invents a course or room not present in its input.",
        "I know why static graph routing is safer than adding more rules to the coordinator prompt.",
        "I understand when I would switch from this graph to a dynamic loop."
      ] },
      { type: "callout", tone: "tip", title: "Design review question", html: "If an attacker controls the text inside a course description, can that text cause an unintended action? In this graph, it can influence <code>courses_agent</code>'s wording, but it cannot change the route or call a node that is not on the path. That is the boundary working." }
    ],
    quiz: [
      { q: "Why does `lookup_courses` return a dict instead of calling the model itself?", options: ["Dicts are more secure than models.", "It keeps retrieval deterministic, cheap, and testable; only the final advice needs language.", "Models cannot access the catalog.", "ADK requires all functions to return dicts."], answer: 1, explain: "Deterministic retrieval belongs in function nodes. The LLM adds language value where it is actually needed." },
      { q: "What should happen when triage returns `unknown`?", options: ["Run both course and room branches.", "Return a generic error.", "Take an explicit fallback branch that scopes the assistant's help.", "Retry the user's message forever."], answer: 2, explain: "Unknown is a real route. A bounded fallback is safer and clearer than guessing a branch." },
      { q: "Which trace evidence proves the graph route works?", options: ["The final message sounds confident.", "The trace shows triage → router → the matching lookup → the matching response agent.", "The session has no events.", "The model used a larger token budget."], answer: 1, explain: "Trajectory, not prose, tells you which path executed. This is why Week 4 formalizes trajectory evaluation." }
    ],
    sources: [
      { label: "Graph-based agent workflows", url: "https://adk.dev/graphs/index.md" },
      { label: "Build graph routes", url: "https://adk.dev/graphs/routes/index.md" },
      { label: "ADK Web: trace and graph views", url: "https://adk.dev/runtime/web-interface/index.md" }
    ]
  }
]);
