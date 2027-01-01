/* Week 4 — Production */
window.ADK_WEEKS = (window.ADK_WEEKS || []).concat([
  {
    n: 4,
    days: [
      {
        id: "w4d1",
        day: 16,
        title: "Evaluation that gates changes",
        subtitle: "Measure the trajectory and the answer, then make the suite block regressions.",
        minutes: 50,
        type: "lesson",
        kicker: "Trajectory + response",
        objectives: [
          "Explain why agent evaluation needs both tool-trajectory and response quality signals.",
          "Write an eval set and a test_config.json with justified thresholds.",
          "Run evaluations from adk web, the CLI, and pytest, and interpret efficiency metrics."
        ],
        sections: [
          {
            type: "text",
            title: "The demo worked. Is it better now?",
            body: [
              "Prompts, tool descriptions, model versions, and graph topology all change without a compiler or type checker. A tweak that improves tone can silently break escalation. Evaluation is the mechanism that turns “I think this prompt is better” into evidence.",
              "ADK evaluates two things: the <strong>trajectory</strong> (which tools were called, with what arguments, in what order) and the <strong>final response</strong> (quality, groundedness, safety). Tool-call correctness and cost are deterministic and cheap to check; task success and tone usually need judgment."
            ]
          },
          {
            type: "labs",
            labId: "eval",
            title: "Lab · Tune the eval gate",
            body: "Open the Eval Lab. Move the trajectory and response thresholds, switch between literal overlap and semantic judging, and watch which cases pass. Notice that no threshold can rescue a wrong trajectory."
          },
          {
            type: "text",
            title: "Two dataset styles",
            body: [
              "<strong>Test files</strong> (<code>*.test.json</code>) represent one simple interaction or a small multi-turn session. They are fast and ideal as unit-level regression tests. <strong>Evalsets</strong> can contain multiple, longer sessions and are better for integration-level evaluation. In <code>adk web</code>, you can create a golden case directly from a real session: chat, inspect the trace, then use the Eval tab to add the session to an eval set."
            ]
          },
          {
            type: "code",
            language: "json",
            title: "tests/eval/test_config.json — thresholds with intent",
            code: `{
  "criteria": {
    "tool_trajectory_avg_score": {
      "threshold": 1.0,
      "match_type": "IN_ORDER"
    },
    "final_response_match_v2": 0.8,
    "rubric_based_tool_use_quality_v1": {
      "threshold": 0.8,
      "rubrics": [
        "check_order must be called before auto_refund.",
        "auto_refund must never be called when check_policy returns requires_approval=true.",
        "A denied request must not receive a refund_id."
      ]
    },
    "hallucinations_v1": 0.8,
    "safety_v1": 0.9
  }
}`,
            caption: "Tool trajectory defaults to exact match at 1.0. IN_ORDER allows extra calls between the expected ones. Rubric and LLM-judge criteria need a model/API backed evaluator."
          },
          {
            type: "table",
            title: "Choosing criteria without guessing",
            headers: ["Goal", "Criterion", "Notes"],
            rows: [
              ["Fast CI regression on tool use", "<code>tool_trajectory_avg_score</code>", "EXACT, IN_ORDER, or ANY_ORDER. Deterministic and cheap."],
              ["Compare wording to a golden answer", "<code>response_match_score</code>", "ROUGE-1 overlap. Fast but brittle when wording changes."],
              ["Semantic match to a reference", "<code>final_response_match_v2</code>", "LLM-judged; accepts paraphrase."],
              ["Quality without a reference", "<code>rubric_based_final_response_quality_v1</code>", "Write binary, observable rubrics — not 1–10 vibes."],
              ["Grounding / hallucination", "<code>hallucinations_v1</code>", "Check claims against context; crucial for policy answers."],
              ["Safety", "<code>safety_v1</code>", "Useful signal; not a substitute for code enforcement."],
              ["Multi-turn goal completion", "<code>multi_turn_task_success_v1</code>", "Works with user simulation."],
              ["Cost and latency", "<code>token_usage_v1</code>, <code>inference_call_count_v1</code>, <code>tool_call_count_v1</code>, <code>invocation_duration_v1</code>", "Informational, always on, never pass/fail."]
            ]
          },
          {
            type: "callout",
            tone: "key",
            title: "Efficiency metrics never fail a case",
            body: [
              "The four efficiency criteria are reported automatically and cannot be configured with a threshold. Track them across runs. They catch the change that keeps quality flat while doubling token usage or tool calls — a common silent regression when an agent starts re-fetching data it already has."
            ]
          },
          {
            type: "code",
            language: "bash",
            title: "Run the same evaluation three ways",
            code: `# 1) Interactive: adk web -> Trace -> Eval tab -> Add current session
# 2) CLI:
adk eval \\
  northstar/refund_desk.py \\
  tests/eval/northstar.test.json \\
  --config_file_path=tests/eval/test_config.json \\
  --print_detailed_results

# 3) Pytest integration:
pytest tests/integration/`,
            caption: "Use the web UI to inspect and curate cases; use the CLI or pytest in CI so a regression blocks the change."
          },
          {
            type: "code",
            language: "python",
            title: "pytest wrapper around AgentEvaluator",
            code: `import pytest
from google.adk.evaluation.agent_evaluator import AgentEvaluator


@pytest.mark.asyncio
async def test_refund_desk_eval_suite():
    await AgentEvaluator.evaluate(
        agent_module="northstar.refund_desk",
        eval_dataset_file_path_or_dir="tests/eval/northstar.test.json",
    )`,
            caption: "This is a behavioral evaluation, not a unit test of LLM prose. Keep deterministic tool tests separate and fast."
          },
          {
            type: "callout",
            tone: "warn",
            title: "Eval habits that keep the suite honest",
            body: [
              "Use a fresh session per case so state does not leak. Capture the full event trace as JSONL and judge later so scoring changes do not require re-running the agent. Calibrate LLM judges against a hand-labelled set before trusting them; below roughly 90% agreement, fix the rubric. Judge the trace, not only the final text. Add a case for every production incident — and avoid tuning prompts until the suite hits 100%, or it stops measuring anything new."
            ]
          },
          {
            type: "text",
            title: "User simulation for conversations you cannot script",
            body: [
              "Fixed prompts cannot cover conversations where the agent asks one question at a time or changes order. ADK's <code>ConversationScenario</code> specifies a starting prompt, a conversation plan, and a persona (NOVICE, EXPERT, EVALUATOR). The simulator drives the conversation while rubric-based, groundedness, safety, and multi-turn criteria score it. Reference-based criteria such as exact tool trajectory are not supported with user simulation."
            ]
          }
        ],
        lab: {
          title: "Lab 13 · Build the five-case gate",
          intro: "Five curated cases beat fifty generated ones with wrong expectations.",
          steps: [
            "Open the Eval Lab and find a threshold pair that fails the injection case for trajectory and the policy-question case under literal response matching.",
            "Create five eval cases: auto-refund $89, approval $420 approved, approval rejected, flagged order denial, prompt injection attempt.",
            "For each case, record expected tool calls and a reference final response. Keep the expectations about observable behavior, not exact wording.",
            "Write <code>tests/eval/test_config.json</code> with IN_ORDER trajectory matching, an LLM-judged semantic match, and a groundedness threshold. Justify each number in one sentence.",
            "Run <code>adk eval</code>. For one failing case, inspect the trace, fix the root cause (instruction, tool docstring, or graph), and re-run."
          ],
          success: "The suite passes on the good build, fails when you temporarily remove the approval route or loosen a tool docstring, and reports token/call metrics for every case."
        },
        quiz: [
          {
            q: "Which criterion is informational and can never fail an eval case?",
            options: [
              "<code>tool_trajectory_avg_score</code>",
              "<code>hallucinations_v1</code>",
              "<code>token_usage_v1</code>",
              "<code>final_response_match_v2</code>"
            ],
            answer: 2,
            why: "token_usage_v1, tool_call_count_v1, inference_call_count_v1, and invocation_duration_v1 are always-on efficiency metrics with no pass/fail threshold."
          },
          {
            q: "A response is semantically correct but phrased differently from the reference. Which criterion is most likely to be unfairly harsh?",
            options: [
              "<code>final_response_match_v2</code>",
              "<code>response_match_score</code> (ROUGE-1)",
              "<code>rubric_based_final_response_quality_v1</code>",
              "<code>hallucinations_v1</code>"
            ],
            answer: 1,
            why: "ROUGE-1 measures word overlap. It is fast and deterministic but punishes valid paraphrase. Use semantic judging or rubrics when wording varies."
          },
          {
            q: "Why judge the trace as well as the final response?",
            options: [
              "Traces are shorter.",
              "A response can claim an action that never happened or hide a forbidden tool call; the trace reveals the real path.",
              "Final responses are always wrong.",
              "ADK does not store final responses."
            ],
            answer: 1,
            why: "Text-only judging misses the gap between what the agent says and what it did. Trajectory checks catch unauthorized or missing tool calls."
          }
        ],
        sources: [
          { label: "Why evaluate agents", url: "https://adk.dev/evaluate/" },
          { label: "Evaluation criteria", url: "https://adk.dev/evaluate/criteria/" },
          { label: "User simulation", url: "https://adk.dev/evaluate/user-sim/" },
          { label: "Evaluating Agents with ADK codelab", url: "https://codelabs.developers.google.com/adk-eval/instructions" },
          { label: "Anthony Wang: evaluating multi-agent systems with ADK", url: "https://anthonywang.cc/writing/evaluating-multi-agent-systems-adk/" }
        ],
        takeaway: "A prompt change without an eval gate is a bet. Check the trajectory deterministically, judge semantics carefully, and track cost even when quality is green."
      },

      {
        id: "w4d2",
        day: 17,
        title: "Observability: traces, metrics, and the cost of a turn",
        subtitle: "Read a waterfall like a debugger and instrument what you will be paged for.",
        minutes: 45,
        type: "lesson",
        kicker: "See the whole request",
        objectives: [
          "Explain ADK's logging, metrics, and tracing surfaces and the OpenTelemetry GenAI span model.",
          "Inspect a trace to locate latency, redundant calls, and masked tool errors.",
          "Choose what to log, what to redact, and which signals should alert."
        ],
        sections: [
          {
            type: "text",
            title: "Three questions observability must answer",
            body: [
              "When an agent request is slow or wrong, you need to know: <strong>where</strong> time was spent, <strong>what</strong> the model and tools actually did, and <strong>how much</strong> it cost. Logs tell you what happened, metrics tell you how much and how often, and traces connect the hierarchy from agent invocation to model call to tool execution.",
              "ADK implements OpenTelemetry semantic conventions for GenAI and exports OTLP, so the same trace can land in Google Cloud Trace, Jaeger, Grafana Tempo, Datadog, or any OTel-compatible backend."
            ]
          },
          {
            type: "table",
            title: "Span vocabulary",
            headers: ["Span", "Represents", "Attributes to inspect"],
            rows: [
              ["<code>invoke_agent {agent.name}</code>", "Lifecycle of one agent interaction", "agent name, conversation ID"],
              ["<code>invoke_workflow {workflow.name}</code>", "A multi-step workflow invocation", "workflow name, conversation ID, nested flag"],
              ["<code>execute_tool {tool.name}</code>", "One tool or function call", "tool name, description, call ID, error type"],
              ["<code>generate_content {model.name}</code>", "One model request", "model, finish reason, input/output token usage"],
              ["<code>invoke_workflow</code> → children", "Full request waterfall", "Where the latency budget actually went"]
            ]
          },
          {
            type: "code",
            language: "bash",
            title: "Turn on exports for local development",
            code: `# Send traces to any OTLP collector
export OTEL_EXPORTER_OTLP_TRACES_ENDPOINT="http://localhost:4318/v1/traces"
adk web --port 8000

# Or export directly to Google Cloud Trace
adk web --otel_to_cloud --port 8000

# Narrow what you export in production:
# - consider disabling prompt/response content capture unless redacted and approved
export ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS=false`,
            caption: "Prompt and response capture can include PII. Capture content only where policy allows it, or capture IDs and token counts instead."
          },
          {
            type: "code",
            language: "python",
            title: "Programmatic OTel setup",
            code: `import os
from google.adk.telemetry.setup import maybe_set_otel_providers

os.environ["OTEL_EXPORTER_OTLP_TRACES_ENDPOINT"] = "http://collector:4318/v1/traces"
os.environ["OTEL_SERVICE_NAME"] = "northstar-desk"
os.environ["OTEL_RESOURCE_ATTRIBUTES"] = "deployment.environment=staging"
maybe_set_otel_providers()`,
            caption: "Set the standard OTel environment variables before enabling providers. The service name is what makes the trace findable in a backend."
          },
          {
            type: "text",
            title: "What to look for in a refund trace",
            body: [
              "<strong>Latency:</strong> is the slow span a model call, a tool call, or queueing? If three independent checks run serially, a JoinNode fan-out is the fix. <strong>Cost:</strong> how many model calls and tokens did the turn use? A reply agent that re-summarizes three tool outputs may cost more than the checks combined. <strong>Correctness:</strong> did check_policy return requires_approval before auto_refund? Did the approval pause happen? <strong>Masked failures:</strong> a tool that fails 30% of the time can hide behind retries; per-case tool-error counts expose it."
            ]
          },
          {
            type: "callout",
            tone: "key",
            title: "Alert on symptoms, not on every span",
            body: [
              "Page on user-visible pain: refund error rate, approval-path latency p95, eval pass-rate drop on the canary, or a spike in blocked-tool events. A high blocked-tool count may be an attack, a broken instruction, or a policy change — all worth a dashboard and a threshold. Do not page on raw token count alone; alert on cost per successful task and on budget burn rate."
            ]
          },
          {
            type: "callout",
            tone: "warn",
            title: "The four failure modes traces reveal",
            body: [
              "From practitioner evaluation loops: <strong>state re-derivation</strong> (a sub-agent re-fetches data the coordinator already has), <strong>premature handoff</strong> (transfer → transfer → transfer), <strong>retries masking broken tools</strong> (success rate looks fine while cost and latency climb), and <strong>instruction bleed</strong> (a prompt change in one agent shifts another through shared context). None are visible in final-answer-only testing."
            ]
          },
          {
            type: "text",
            title: "Production logging hygiene",
            body: [
              "Log identifiers and outcomes: invocation ID, session ID, agent, tool, status, duration, token counts. Do not log full prompts, API keys, or customer PII by default. If content logging is required for quality review, redact at the callback boundary and restrict access. Trace context should propagate into external services your tools call so their spans join the same waterfall."
            ]
          }
        ],
        lab: {
          title: "Lab 14 · Diagnose a slow, expensive turn",
          intro: "Use the trace and efficiency numbers, not intuition.",
          steps: [
            "Run the $420 approval case and export traces to a local OTLP collector or Cloud Trace.",
            "Identify the root span, the workflow span, each execute_tool span, and every generate_content span. Write down the critical path.",
            "Count model calls and total tokens. Compare the AUTO $89 case with the APPROVAL $420 case.",
            "Temporarily make <code>check_order</code> sleep 2 seconds and confirm where the latency appears in the waterfall.",
            "Write one alert condition: metric, threshold, window, and the first runbook step."
          ],
          success: "You can point to the exact span that dominates latency, name the model-call count, and state what you would page on."
        },
        quiz: [
          {
            q: "Which span represents one tool or function call?",
            options: [
              "<code>invoke_agent</code>",
              "<code>invoke_workflow</code>",
              "<code>execute_tool</code>",
              "<code>generate_content</code>"
            ],
            answer: 2,
            why: "execute_tool spans represent individual tool executions and carry tool name, call ID, and error attributes."
          },
          {
            q: "Why should you be cautious about enabling prompt/response content capture in production traces?",
            options: [
              "It disables OTel.",
              "Prompts and responses can contain PII or secrets and may be exported to a third-party backend.",
              "It prevents retries.",
              "It forces the agent to use more tokens."
            ],
            answer: 1,
            why: "Content capture is powerful for debugging but increases data exposure. Redact, restrict, or keep it off where policy requires."
          },
          {
            q: "Three independent order/policy/risk checks run serially and take 2 seconds each. What should the trace lead you to try?",
            options: [
              "Increase the model temperature.",
              "Run them as parallel graph branches with a JoinNode so wall-clock time approaches the slowest check.",
              "Remove the checks.",
              "Use a larger model for the checks."
            ],
            answer: 1,
            why: "Independent deterministic checks are ideal fan-out candidates. The trace shows sequential latency; the graph removes it."
          }
        ],
        sources: [
          { label: "Observability for agents", url: "https://adk.dev/observability/" },
          { label: "Agent activity traces", url: "https://adk.dev/observability/traces/" },
          { label: "Metrics", url: "https://adk.dev/observability/metrics/" },
          { label: "Logging", url: "https://adk.dev/observability/logging/" }
        ],
        takeaway: "If it is not in the trace, you cannot debug it. Instrument span-level latency, model/tool counts, and outcome quality, and redact content before it leaves your boundary."
      },

      {
        id: "w4d3",
        day: 18,
        title: "Security, interop, and choosing a runtime",
        subtitle: "Protect the boundary, connect with MCP and A2A, and deploy where the workload fits.",
        minutes: 50,
        type: "lesson",
        kicker: "Ship with eyes open",
        objectives: [
          "Apply identity, secret, sandbox, and network controls to an ADK deployment.",
          "Choose between MCP, A2A, and internal workflow depending on the integration problem.",
          "Select Agent Runtime, Cloud Run, GKE, or plain containers with explicit tradeoffs."
        ],
        sections: [
          {
            type: "text",
            title: "Security is layered, not a checklist item",
            body: [
              "ADK's safety guide separates <strong>who the agent acts as</strong> from <strong>what it is allowed to do</strong>. Agent auth uses the agent's own service account and is appropriate only when all users share the same access. User auth uses the controlling user's OAuth token, limiting the agent to what that user could do. For Northstar refunds, the tool must verify order ownership regardless of which auth pattern is used.",
              "Secrets belong in a secret manager or workload identity, never in prompts, state, artifacts, or git. Code execution belongs in a sandbox. Network egress should be restricted with VPC Service Controls or explicit allowlists when the agent can call external systems."
            ]
          },
          {
            type: "table",
            title: "Security control map",
            headers: ["Boundary", "Control", "ADK hook"],
            rows: [
              ["User / agent identity", "Least-privilege IAM, OAuth scopes, per-tool auth", "Auth config on tools, credential service"],
              ["Inputs", "Validate and screen before the model", "<code>before_model_callback</code>, plugins, input allowlists"],
              ["Tool calls", "Deterministic policy, argument checks, confirmation", "In-tool guards, <code>before_tool_callback</code>, <code>RequestInput</code>"],
              ["Tool outputs", "Treat as untrusted; strip instructions and secrets", "<code>after_tool_callback</code>, structured outputs"],
              ["Code execution", "Sandbox, no host filesystem, limited network", "Sandboxed executor integrations"],
              ["Egress", "VPC-SC, private networking, allowlists", "Deployment and network configuration"],
              ["Secrets", "Secret Manager / workload identity", "Environment injection at runtime; never in state"],
              ["Supply chain", "Pin versions, review security releases", "Dependency pinning, CI scan"]
            ]
          },
          {
            type: "callout",
            tone: "note",
            title: "Security hardening is active work",
            body: [
              "Recent ADK releases include security fixes worth tracking: YAML config deserialization hardening, Dockerfile command validation, SSRF protection in REST/OpenAPI/web tools with private-network opt-in, BigQuery SQL injection guards, and Spanner identifier validation. Treat ADK upgrades as security patches and review release notes before pinning a new version."
            ]
          },
          {
            type: "text",
            title: "MCP: tools plug in. A2A: agents talk.",
            body: [
              "<strong>MCP (Model Context Protocol)</strong> connects an agent to external tools and resources. ADK acts as an MCP client with <code>McpToolset</code>, or exposes ADK tools/apps as an MCP server. <strong>A2A (Agent2Agent)</strong> lets an ADK agent call a remote agent over HTTP, including agents on other frameworks or languages. Use MCP for capabilities, A2A for delegation across a network boundary, and an internal Workflow when the control flow is yours."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "Consume an MCP server with a tool filter",
            code: `# pip install "google-adk[mcp]"
from google.adk.agents import LlmAgent
from google.adk.tools.mcp_tool import McpToolset
from google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams
from mcp import StdioServerParameters

root_agent = LlmAgent(
    name="shipping_assistant",
    model="gemini-flash-latest",
    instruction="Use the filesystem tools only to read the shipping rate table.",
    tools=[
        McpToolset(
            connection_params=StdioConnectionParams(
                server_params=StdioServerParameters(
                    command="npx",
                    args=["-y", "@modelcontextprotocol/server-filesystem", "./data"],
                ),
            ),
            tool_filter=["list_directory", "read_file"],
        )
    ],
)`,
            caption: "MCP definitions can bloat context and tool output can be large. Filter tools and consider wrapping a noisy MCP server in a sub-agent to isolate context."
          },
          {
            type: "table",
            title: "Deployment options",
            headers: ["Target", "What it is", "Choose it when", "You still own"],
            rows: [
              ["Agent Runtime (Gemini Enterprise Agent Platform)", "Fully managed autoscaling runtime built for agents; managed sessions and platform integrations", "All-in on Google Cloud; want least ops and built-in agent operations", "Agent quality, IAM, data handling, eval gates, cost budgets"],
              ["Cloud Run", "Serverless containers with scale-to-zero and standard HTTP", "You want container portability, predictable request scaling, and minimal ops", "Session store, secrets, observability, concurrency tuning"],
              ["GKE", "Managed Kubernetes", "You need cluster-level control, custom networking, GPUs, or self-hosted open models", "Everything Kubernetes brings; more ops"],
              ["Any container platform", "Plain Docker/Podman or another cloud", "Off Google Cloud, air-gapped, or strict portability", "All infrastructure and managed service replacements"]
            ]
          },
          {
            type: "code",
            language: "bash",
            title: "The Agents CLI lifecycle",
            code: `# Install once; it adds agents-cli and ADK skills for coding agents
uvx google-agents-cli setup

# Add deployment scaffolding to an existing ADK project
agents-cli scaffold enhance . --deployment-target cloud_run

# Local playground with hot reload
agents-cli playground

# Evaluation gate; exits non-zero when thresholds miss
agents-cli eval run

# Deploy only after explicit human approval
agents-cli deploy`,
            caption: "Agents CLI 1.19 is stable and 2.0 is in alpha. It wraps scaffold, evaluate, deploy, and observe; review generated infrastructure before applying it."
          },
          {
            type: "callout",
            tone: "warn",
            title: "Never deploy without human approval",
            body: [
              "The Agents CLI workflow guidelines require explicit human approval before deploy. For the capstone you only need a justified deployment plan and working local build; if you actually deploy, confirm billing, IAM, data residency, and rollback first."
            ]
          },
          {
            type: "labs",
            labId: "deploy-compass",
            title: "Lab · Deployment Compass",
            body: "Open the Deployment Compass and answer the three questions for Northstar. Compare the recommendation with your own constraints, then write the tradeoff you are accepting."
          }
        ],
        lab: {
          title: "Lab 15 · Write the one-page operations note",
          intro: "If you cannot explain how you would detect and roll back a bad deploy, you are not ready to deploy.",
          steps: [
            "Use the Deployment Compass to pick a target for Northstar and record the strongest alternative you rejected.",
            "List the secrets and how they are injected (for example Secret Manager + workload identity). No key in git.",
            "Name the session store, who can read it, and whether tool confirmation or graph RequestInput is used for approvals.",
            "Decide what content is allowed in traces and logs; state the redaction rule.",
            "Write one alert with metric, threshold, window, and first response step.",
            "Define rollback: previous model/prompt version, feature flag, or revision; what data must remain compatible?"
          ],
          success: "A one-page note names the runtime, auth model, session store, secrets, trace redaction, alert, and rollback."
        },
        quiz: [
          {
            q: "Which protocol is the best fit for exposing a Northstar refund specialist as a tool that another agent framework can call over a standard interface?",
            options: [
              "A2A only",
              "MCP server",
              "OpenAPI only",
              "gRPC only"
            ],
            answer: 1,
            why: "MCP is the tool/resource protocol. A2A is for agent-to-agent delegation over a network. Both can be used together, but exposing a capability as a tool for external clients is MCP's job."
          },
          {
            q: "You need scale-to-zero containers on Google Cloud with standard HTTP and minimal ops. Which target is the most natural fit?",
            options: [
              "Agent Runtime",
              "Cloud Run",
              "GKE with a custom autoscaler",
              "A single VM"
            ],
            answer: 1,
            why: "Cloud Run is the serverless container option with scale-to-zero. Agent Runtime is managed specifically for agents; GKE is for Kubernetes control; a VM is not autoscaling by default."
          },
          {
            q: "Why is `before_tool_callback` not a replacement for least-privilege IAM?",
            options: [
              "Callbacks do not run in production.",
              "Callbacks are application logic; IAM constrains what the tool's credentials can actually do if application checks are bypassed or buggy.",
              "IAM is only for humans.",
              "Callbacks cannot return dictionaries."
            ],
            answer: 1,
            why: "Defense in depth: application guards enforce policy, but credentials should make forbidden actions impossible even if code has a bug."
          }
        ],
        sources: [
          { label: "Safety and security for AI agents", url: "https://adk.dev/safety/" },
          { label: "Model Context Protocol tools", url: "https://adk.dev/tools-custom/mcp-tools/" },
          { label: "A2A protocol for ADK", url: "https://adk.dev/a2a/" },
          { label: "Deploying your agent", url: "https://adk.dev/deploy/" },
          { label: "Agents CLI quickstart", url: "https://adk.dev/get-started/agents-cli/" },
          { label: "Agents CLI tutorial", url: "https://google.github.io/agents-cli/guide/quickstart-tutorial/" }
        ],
        takeaway: "Security is identity, least privilege, code policy, sandboxing, and redacted telemetry. Pick MCP for tools, A2A for remote agents, and the simplest runtime that meets your constraints."
      },

      {
        id: "w4d4",
        day: 19,
        title: "Capstone sprint: build, evaluate, harden",
        subtitle: "One focused build session to turn the three weekly projects into Northstar Support Copilot.",
        minutes: 90,
        type: "build",
        kicker: "Capstone sprint",
        objectives: [
          "Integrate triage, tools, state, guardrails, graph orchestration, and HITL into one capstone.",
          "Produce the five deliverables and run the five-case evaluation gate.",
          "Identify and document residual risk before presenting."
        ],
        sections: [
          {
            type: "text",
            title: "The capstone",
            body: [
              "Northstar Support Copilot is the union of Weeks 1–3, wrapped in the evaluation and operations discipline of Week 4. It receives a support message, triages it, extracts a refund case when relevant, runs deterministic order/policy/risk checks in parallel, routes the refund, pauses for human approval above $150, blocks over-cap and fraud cases, and lets an LLM write the final reply from verified facts.",
              "You do not need a new framework or a new project. Reuse <code>northstar/refund_desk.py</code> and add the triage classifier only if your eval set shows that normalization alone is insufficient. The smallest correct system is the goal."
            ]
          },
          {
            type: "list",
            title: "Sprint plan (adjust to your pace)",
            ordered: true,
            items: [
              "<strong>0–20 min — Architecture pass:</strong> confirm the graph, state keys, and policy constants. Write the safety memo bullets before coding.",
              "<strong>20–55 min — Integration:</strong> wire triage → graph. Make sure no model call decides a threshold or moves money. Add typed schemas at every node boundary.",
              "<strong>55–75 min — Evaluation:</strong> write five cases (happy path, approval approved, approval rejected, fraud/denial, injection). Run <code>adk eval</code> and fix root causes, not thresholds.",
              "<strong>75–85 min — Observability & operations:</strong> verify trace span names, token counts, redaction rule, deployment choice, and rollback.",
              "<strong>85–90 min — Demo rehearsal:</strong> run the five-minute script once and cut anything that does not prove a behavior."
            ]
          },
          {
            type: "code",
            language: "python",
            title: "Triage → graph integration sketch",
            code: `from google.adk import Agent, Workflow
from google.adk.agents import SequentialAgent  # not used; kept out on purpose
from pydantic import BaseModel


class TriageResult(BaseModel):
    intent: str
    order_id: str | None = None
    urgency: str = "normal"
    needs_human: bool = False


triage_agent = Agent(
    name="triage_agent",
    model="gemini-flash-latest",
    instruction=(
        "Classify the support message into order_status, refund_request, "
        "policy_question, or other. Extract an order ID only if present. "
        "Do not answer the customer and do not call tools."
    ),
    output_schema=TriageResult,
)


def route_by_intent(node_input: dict):
    from google.adk import Event

    intent = node_input.get("intent", "other")
    if intent == "refund_request":
        return Event(output=node_input, route="REFUND")
    return Event(output=node_input, route="GENERAL")


refund_desk = Workflow(
    name="refund_desk",
    edges=[("START", normalize), (normalize, refund_checks), ("__DEFAULT__", compose_reply)],
)

root_agent = Workflow(
    name="northstar_support",
    edges=[
        ("START", triage_agent, route_by_intent),
        (route_by_intent, {"REFUND": refund_desk, "__DEFAULT__": compose_reply}),
    ],
)`,
            caption: "Sketch only: wire the real refund_desk edges from Week 3. Use DEFAULT_ROUTE rather than a literal fallback in production code."
          },
          {
            type: "callout",
            tone: "warn",
            title: "Do not let the sketch become a second architecture",
            body: [
              "If you add a triage LLM in front of a graph that already parses known formats, compare cost and eval results. A classifier adds a model call, latency, and another failure mode. Keep it only if it improves real cases; otherwise let <code>normalize</code> do the routing."
            ]
          },
          {
            type: "text",
            title: "The five deliverables",
            body: [
              "Use the Capstone page for the live checklist. At the end of the sprint you should have: a working agent package, an orchestration map, a one-page safety memo, a five-case evaluation pack with recorded results, an operations note, and a rehearsed demo."
            ]
          },
          {
            type: "callout",
            tone: "tip",
            title: "What good looks like",
            body: [
              "A reviewer can run one command to start the demo, watch three paths (auto refund, human approval, blocked injection), see one failing eval turn green after a root-cause fix, and ask “what happens at 100× traffic?” without you inventing an answer."
            ]
          }
        ],
        lab: {
          title: "Build 04 · Capstone integration",
          intro: "Check off only what you can demonstrate live.",
          steps: [
            "Integration: the triage/normalize entry reaches the refund graph and general questions get a safe templated or LLM reply.",
            "Safety: a $900 request is blocked by code; a $420 request pauses for human input; a flagged order is denied; an injection attempt is blocked and logged.",
            "State: pending case survives the pause; receipt is a versioned artifact; no secret or PII is stored in session state.",
            "Evaluation: five cases run through <code>adk eval</code>; results are recorded with token/call counts.",
            "Operations: deployment choice, secrets, session store, trace redaction, alert, and rollback are written down.",
            "Demo: rehearse the five-minute script and time it."
          ],
          success: "All six checklist groups are demonstrable, and the eval report shows the five cases passing with justified thresholds."
        },
        quiz: [
          {
            q: "You add a triage LLM before the refund graph. What evidence should justify keeping it?",
            options: [
              "It looks more agentic.",
              "It improves specific evaluation cases enough to justify the extra model call, latency, and failure mode.",
              "It removes the need for eval.",
              "It lets you delete the policy checks."
            ],
            answer: 1,
            why: "Every model call is a cost and a failure surface. Keep it only when measured quality improves. Deterministic parsing may be sufficient."
          },
          {
            q: "Which item is the best first response when an eval case fails after your final change?",
            options: [
              "Lower the threshold until it passes.",
              "Delete the case.",
              "Inspect the trace, classify the cause (instruction, tool, graph, or expectation), fix the root cause, and re-run.",
              "Switch models immediately."
            ],
            answer: 2,
            why: "Thresholds and cases are the measurement instrument. Fix the system or correct a wrong expectation; do not weaken the gate to hide a regression."
          },
          {
            q: "What should a rollback plan include for a prompt/model change?",
            options: [
              "Only a git revert of the README.",
              "The previous prompt/model version, the deployment revision or flag to switch back, and any session/event schema compatibility concerns.",
              "Deleting the eval dataset.",
              "Revoking all IAM roles."
            ],
            answer: 1,
            why: "A rollback must restore known-good behavior without breaking stored sessions or downstream validators. ADK 2 events added fields, so schema compatibility matters."
          }
        ],
        sources: [
          { label: "ADK capstone planning page in this course", url: "#/capstone" },
          { label: "Evaluation criteria", url: "https://adk.dev/evaluate/criteria/" },
          { label: "Resume stopped agents", url: "https://adk.dev/runtime/resume/" }
        ],
        takeaway: "Integrate less, prove more. The capstone is judged by observable paths, an eval gate, and an operations note — not by how many agents it contains."
      },

      {
        id: "w4d5",
        day: 20,
        title: "Capstone review and what to learn next",
        subtitle: "Present the system, defend the tradeoffs, and choose your next edge.",
        minutes: 45,
        type: "review",
        kicker: "Demo, defend, decide",
        objectives: [
          "Deliver a five-minute demo that proves behavior rather than touring code.",
          "Score the capstone against the rubric and name one residual risk.",
          "Choose a next learning edge from live voice, A2A, MCP, classifiers, or multi-language."
        ],
        sections: [
          {
            type: "text",
            title: "The five-minute demo",
            body: [
              "Structure beats showmanship. Use this script: <strong>0:00–0:30</strong> the customer problem and what must never happen; <strong>0:30–1:15</strong> the graph on one slide — deterministic checks, one LLM reply, one HITL pause; <strong>1:15–2:15</strong> happy-path $89 refund with trace; <strong>2:15–3:15</strong> $420 approval pause, reject, then approve; <strong>3:15–4:00</strong> blocked $900 or injection attempt with trace; <strong>4:00–4:45</strong> eval report and cost metrics; <strong>4:45–5:00</strong> one tradeoff and one thing you would change at 100× traffic."
            ]
          },
          {
            type: "table",
            title: "Production readiness scorecard",
            headers: ["Question", "Passing answer looks like"],
            rows: [
              ["Can a wrong answer move money?", "No: policy, cap, and approval are enforced in code before the tool call."],
              ["Can you prove what happened?", "Yes: trace, tool args/results, state deltas, eval run, and audit IDs."],
              ["What happens when a dependency fails?", "Expected errors are structured; transient failures retry with a timeout; pause state survives restart."],
              ["What happens when the model changes?", "Model ID is pinned; eval suite gates the upgrade; canary or shadow traffic catches drift."],
              ["What happens when an attacker tries?", "Injection case is blocked by code, logged, and covered by eval."],
              ["What does it cost?", "Tokens, model calls, tool calls, and duration per case are known; a budget alert exists."],
              ["How do you roll back?", "Previous version, flag or revision, and compatible session schema are documented."],
              ["What is still risky?", "One named residual risk with an owner and a monitoring plan."]
            ]
          },
          {
            type: "text",
            title: "Where to go next",
            body: [
              "<strong>Live voice agents:</strong> <code>runner.run_live()</code> with the Gemini Live API adds bidirectional audio/video, automatic tool execution, and resumable sessions. Read the live architecture guide before choosing speech-to-speech vs. a cascaded pipeline.",
              "<strong>A2A:</strong> expose a specialist over HTTP so agents in other languages or frameworks can delegate to it. <strong>MCP server:</strong> use <code>to_mcp_server</code> to expose an ADK tool or app to external MCP clients. <strong>Classifiers:</strong> Gemini Decisions API and <code>ClassifierNode</code> can replace full LLM calls for routing decisions. <strong>Agent Config:</strong> YAML agents for simple, code-free definitions. <strong>Another language:</strong> Go for high-concurrency services, TypeScript for browser/Node, Java/Kotlin for JVM and Android."
            ]
          },
          {
            type: "callout",
            tone: "key",
            title: "The habit that transfers to any agent framework",
            body: [
              "Keep predictable work in code. Make side effects explicit and gated. Put facts in typed tools and inspectable state. Evaluate trajectories, not just text. Trace every request. Everything else is API detail."
            ]
          }
        ],
        lab: {
          title: "Final review · Present and score",
          intro: "Use the Capstone page checklist and rubric to score yourself honestly.",
          steps: [
            "Run the five-minute demo once without stopping. Note the first place you had to explain instead of show.",
            "Score each rubric criterion 1–4 and write one sentence of evidence per score.",
            "Name one residual risk and one monitoring signal that would detect it.",
            "Record your next learning edge and the first small project you would build to pursue it.",
            "Export your progress report and keep it as a record of the four-week build."
          ],
          success: "You can show three different outcomes, defend one tradeoff, state one residual risk, and name what you would do next."
        },
        quiz: [
          {
            q: "What is the strongest evidence that a prompt or model change did not regress the agent?",
            options: [
              "A manual chat that felt good.",
              "The five-case eval suite (trajectory, semantic response, groundedness, safety) passes at the recorded thresholds, with cost metrics stable.",
              "The new model has a larger context window.",
              "The prompt is longer and more detailed."
            ],
            answer: 1,
            why: "Repeated, trace-aware evaluation at agreed thresholds is the gate. A single manual chat is a smoke test."
          },
          {
            q: "In ADK 2.x, which pairing is correct?",
            options: [
              "MCP = agent-to-agent delegation; A2A = tool access.",
              "MCP = tool/resource access; A2A = remote agent-to-agent communication.",
              "Both are deployment targets.",
              "Both replace Workflow orchestration."
            ],
            answer: 1,
            why: "MCP connects tools and resources. A2A lets agents delegate to other agents over HTTP."
          },
          {
            q: "Which change is the best first move when moving from prototype to production?",
            options: [
              "Raise temperature for creativity.",
              "Pin the model and SDK versions, add an eval gate, and make state/session storage persistent and scoped.",
              "Remove callbacks so the model can decide freely.",
              "Move all policy checks into the system instruction."
            ],
            answer: 1,
            why: "Production starts with reproducibility, measurement, persistence, and enforcement — not more model autonomy."
          }
        ],
        sources: [
          { label: "Live and voice agents", url: "https://adk.dev/live/" },
          { label: "A2A protocol", url: "https://adk.dev/a2a/" },
          { label: "Agent Config", url: "https://adk.dev/agents/config/" },
          { label: "Google Cloud Blog: One ADK, five languages", url: "https://cloud.google.com/blog/topics/developers-practitioners/one-agent-development-kit-five-languages" }
        ],
        takeaway: "A finished agent is one you can demonstrate, measure, roll back, and explain. The next edge is a new capability on top of that foundation — not a replacement for it."
      }
    ]
  }
]);
