# Northstar reference implementation

This is the runnable Week 3 reference from the ADK Field Guide, verified against `google-adk==2.17.1`.

It implements the full refund desk as an ADK 2 `Workflow`: deterministic extraction, parallel checks, a `JoinNode`, a code router, a `RequestInput` approval pause, and one final LLM node that writes the customer reply.

## Deployed reference

The agent is deployed to Vertex AI Agent Runtime (Agent Engine) in `us-central1`:

- **Agent Runtime ID:** `projects/604625787895/locations/us-central1/reasoningEngines/1989708952094375936`
- **Project:** `gen-lang-client-0223527689` (Gemini Project)
- **Console:** https://console.cloud.google.com/vertex-ai/agents/agent-engines/locations/us-central1/agent-engines/1989708952094375936?project=gen-lang-client-0223527689
- **Agent card:** https://us-central1-aiplatform.googleapis.com/reasoningEngines/v1/projects/604625787895/locations/us-central1/reasoningEngines/1989708952094375936/api/a2a/northstar/.well-known/agent-card.json

Redeploy from `reference/` after code changes:

```bash
agents-cli deploy --project=gen-lang-client-0223527689 --region=us-central1 --no-confirm-project --no-wait
agents-cli deploy --status --project=gen-lang-client-0223527689 --region=us-central1 --no-confirm-project
```

The deployment uses `NORTHSTAR_MODEL=gemini-4-hydrogen`, verified available in the Vertex AI `global` location. The local Gemini API default remains `gemini-flash-latest`.

## Run locally

Requires Python 3.11 or 3.12.

```bash
cd reference
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install "google-adk==2.17.1"

# Copy the template and set either a Gemini API key or Vertex AI ADC.
copy northstar\.env.example northstar\.env
# macOS/Linux: cp northstar/.env.example northstar/.env

adk web northstar
```

Open the URL printed by ADK (normally `http://127.0.0.1:8000`). Run `adk web` from the `reference/` directory so `northstar` resolves as a single-agent folder.

For the Agent Runtime/FastAPI server path, use the root `reference/.env` (copy from `.env.example`) and run:

```bash
agents-cli run "Order 1042 arrived damaged; I paid $89."
```

## Run the model-free tests

The deterministic policy and routing tests use a fake context and make no model calls.

```bash
cd reference
python -m unittest discover -s tests -v
```

## Behavior

| Input | Code path | Result |
| --- | --- | --- |
| Order `1042`, damaged, `$89` | `AUTO` | Refund `RF-1042` |
| Order `1088`, damaged, `$420` | `APPROVAL` | Pauses with `RequestInput`; resume with a function response (`yes`/`no`) |
| Order `1099`, damaged, `$210` | `DENY` | Fraud flag wins; no refund |
| Order `1088`, amount above order total | `DENY` | Ineligible amount |
| Missing/unknown order or zero amount | `CLARIFY` | Asks for details |
| Any refund above `$500` | `DENY` | Hard cap in `risk_router`; never reaches approval or auto-refund |

The `$150` threshold triggers human approval. The `$500` hard cap denies the request outright. Both live in Python, not in the prompt.

## Notes

- `root_agent` is a `Workflow` named `refund_desk` with 13 nodes and 20 edges.
- `compose_reply` is the only model call in the graph. `NORTHSTAR_MODEL` selects the model alias; default is `gemini-flash-latest`, while deployed Vertex AI uses `gemini-4-hydrogen`.
- `RequestInput` pauses a run and emits an `adk_request_input` function call. Resume it with a matching function response (`id` plus `response: {"result": "yes"}` or `"no"`); `agents-cli run --session-id` sends plain text and starts a new turn instead of resuming the interrupt.
- The sample orders are fictional and this code does not move real money.
- The reference assumes the default in-memory session service locally. Agent Runtime supplies its managed session service automatically.
