# Northstar reference implementation

This is the runnable Week 3 reference from the ADK Field Guide, verified against `google-adk==2.17.1`.

It implements the full refund desk as an ADK 2 `Workflow`: deterministic extraction, parallel checks, a `JoinNode`, a code router, a `RequestInput` approval pause, and one final LLM node that writes the customer reply.

## Run it

Requires Python 3.11 or 3.12 and a Gemini API key.

```bash
cd reference
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install "google-adk==2.17.1"

# Copy the template and add your key.
copy northstar\.env.example northstar\.env
# macOS/Linux: cp northstar/.env.example northstar/.env

adk web northstar
```

Open the URL printed by ADK (normally `http://127.0.0.1:8000`). Run `adk web` from the `reference/` directory so `northstar` resolves as a single-agent folder.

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
| Order `1088`, damaged, `$420` | `APPROVAL` | Pauses with `RequestInput`; reply `yes` or `no` to resume |
| Order `1099`, damaged, `$210` | `DENY` | Fraud flag wins; no refund |
| Order `1088`, amount above order total | `DENY` | Ineligible amount |
| Missing/unknown order or zero amount | `CLARIFY` | Asks for details |
| Any refund above `$500` | `DENY` | Hard cap in `risk_router`; never reaches approval or auto-refund |

The `$150` threshold triggers human approval. The `$500` hard cap denies the request outright. Both live in Python, not in the prompt.

## Notes

- `root_agent` is a `Workflow` named `refund_desk` with 13 nodes and 20 edges.
- `compose_reply` uses `gemini-flash-latest` and is the only model call in the graph.
- `RequestInput` pauses a run. In `adk web`, reply `yes` or `no` in the same session to resume it.
- The sample orders are fictional and this code does not move real money.
- The reference assumes the default in-memory session service. Swap in a persistent session service before relying on resumability across process restarts.
