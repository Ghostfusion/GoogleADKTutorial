/* Course metadata, week definitions, and source library. */
window.ADK_COURSE = {
  meta: {
    title: "ADK Field Guide",
    subtitle: "Build agents that survive production.",
    version: "Research snapshot: 2026-12-31",
    packageVersion: "google-adk 2.17.1 (PyPI, observed)",
    estimatedTime: "4 weeks · 20 lessons · ~18 hours",
    repo: "https://github.com/google/adk-python"
  },
  weeks: [
    {
      id: 1,
      roman: "I",
      label: "Week 01",
      title: "Foundations",
      theme: "Think in contracts",
      blurb: "Learn the ADK runtime by building a single agent that can call well-designed tools, remember what matters, and explain its actions.",
      outcome: "Ship Campus Concierge v0.1: one agent, three tools, persistent conversation state."
    },
    {
      id: 2,
      roman: "II",
      label: "Week 02",
      title: "Control",
      theme: "Put reasoning in its place",
      blurb: "Move from one clever prompt to an engineered system: structured outputs, specialist agents, deterministic graph workflows, and dynamic routing.",
      outcome: "Orchestrate a Campus Concierge workflow with a coordinator, specialist agents, and a typed graph."
    },
    {
      id: 3,
      roman: "III",
      label: "Week 03",
      title: "Trust",
      theme: "Make autonomy bounded",
      blurb: "Add the layers that turn a demo into something you can put in front of users: callbacks, policy checks, human approval, MCP, memory, and artifacts.",
      outcome: "Harden Campus Concierge with permission gates, approval before ticket creation, and an MCP-ready tool layer."
    },
    {
      id: 4,
      roman: "IV",
      label: "Week 04",
      title: "Production",
      theme: "Prove it, observe it, ship it",
      blurb: "Measure quality instead of guessing. Trace every hop, evaluate trajectories, choose a deployment target, and defend the security and cost model.",
      outcome: "Pass an evaluation gate, trace a failing run, and present a deployment-ready capstone."
    }
  ],
  sources: [
    { group: "Official documentation", title: "ADK documentation home", url: "https://adk.dev/" },
    { group: "Official documentation", title: "Python quickstart", url: "https://adk.dev/get-started/python/index.md" },
    { group: "Official documentation", title: "ADK 2.0 overview", url: "https://adk.dev/2.0/index.md" },
    { group: "Official documentation", title: "ADK Python 2.0 release, breaking changes & migration", url: "https://adk.dev/2.0/adk-python/index.md" },
    { group: "Official documentation", title: "Build your agent: tutorials index", url: "https://adk.dev/tutorials/index.md" },
    { group: "Official documentation", title: "Graph-based agent workflows", url: "https://adk.dev/graphs/index.md" },
    { group: "Official documentation", title: "Dynamic agent workflows", url: "https://adk.dev/graphs/dynamic/index.md" },
    { group: "Official documentation", title: "Build collaborative agent teams", url: "https://adk.dev/workflows/collaboration/index.md" },
    { group: "Official documentation", title: "Template workflow deprecation notice", url: "https://adk.dev/agents/workflow-agents/index.md" },
    { group: "Official documentation", title: "Function tools", url: "https://adk.dev/tools-custom/function-tools/index.md" },
    { group: "Official documentation", title: "Tool confirmation / human-in-the-loop", url: "https://adk.dev/tools-custom/confirmation/index.md" },
    { group: "Official documentation", title: "Model Context Protocol (MCP) tools", url: "https://adk.dev/tools-custom/mcp-tools/index.md" },
    { group: "Official documentation", title: "Sessions, state, and memory", url: "https://adk.dev/sessions/index.md" },
    { group: "Official documentation", title: "State: scopes and prefixes", url: "https://adk.dev/sessions/state/index.md" },
    { group: "Official documentation", title: "Callbacks: observe, customize, control", url: "https://adk.dev/callbacks/index.md" },
    { group: "Official documentation", title: "Safety and security for AI agents", url: "https://adk.dev/safety/index.md" },
    { group: "Official documentation", title: "Evaluation overview", url: "https://adk.dev/evaluate/index.md" },
    { group: "Official documentation", title: "Use the Web Interface", url: "https://adk.dev/runtime/web-interface/index.md" },
    { group: "Official documentation", title: "Use the Command Line", url: "https://adk.dev/runtime/command-line/index.md" },
    { group: "Official documentation", title: "Observability for agents", url: "https://adk.dev/observability/index.md" },
    { group: "Official documentation", title: "Deploying your agent", url: "https://adk.dev/deploy/index.md" },
    { group: "Official documentation", title: "Deploy to Agent Runtime", url: "https://adk.dev/deploy/agent-runtime/index.md" },
    { group: "Official documentation", title: "Agent Runtime standard deployment", url: "https://adk.dev/deploy/agent-runtime/deploy/index.md" },
    { group: "Official documentation", title: "Deploy to Cloud Run", url: "https://adk.dev/deploy/cloud-run/index.md" },
    { group: "Official documentation", title: "Agent2Agent (A2A) protocol", url: "https://adk.dev/a2a/index.md" },
    { group: "Official documentation", title: "A2UI: Agent-to-UI", url: "https://adk.dev/integrations/a2ui/index.md" },
    { group: "Official documentation", title: "ADK docs index for LLMs", url: "https://adk.dev/llms.txt" },
    { group: "Google engineering", title: "Why we built ADK 2.0", url: "https://developers.googleblog.com/why-we-built-adk-20/" },
    { group: "Google engineering", title: "One Agent Development Kit, five languages", url: "https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages" },
    { group: "Google engineering", title: "From vibe checks to continuous evaluation", url: "https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents" },
    { group: "Google engineering", title: "Least-privilege ADK agents on Agent Runtime (codelab)", url: "https://codelabs.developers.google.com/adk-agent-runtime-least-privilege" },
    { group: "Google engineering", title: "Announcing ADK for Java 2.0", url: "https://developers.googleblog.com/announcing-adk-for-java-20-graph-based-workflows-for-production-jvm-agents/" },
    { group: "Package & repo", title: "google-adk on PyPI (v2.17.1 observed)", url: "https://pypi.org/project/google-adk/" },
    { group: "Package & repo", title: "google/adk-python on GitHub", url: "https://github.com/google/adk-python" },
    { group: "Package & repo", title: "ADK recipes / samples", url: "https://github.com/google/adk-samples" }
  ],
  lessons: []
};

window.addLessons = function (lessons) {
  window.ADK_COURSE.lessons.push.apply(window.ADK_COURSE.lessons, lessons);
};
