# Northstar chat proxy

The public tutorial at https://ghostfusion.github.io/GoogleADKTutorial/ is static. Browsers cannot hold a Google Cloud credential, so this small Cloud Run service proxies the tutorial's chat widget to the deployed Agent Runtime engine.

- Authenticates to Agent Runtime with its Cloud Run service account.
- Creates an Agent Runtime session on the first message.
- Calls `:streamQuery` and returns only `{sessionId, reply, interrupt}`.
- Handles `RequestInput` approvals by sending a matching `adk_request_input` function response.
- Restricts CORS to the tutorial origins and applies a per-IP rate limit.
- Keeps messages out of server logs.

Deployed service: `https://northstar-chat-proxy-604625787895.us-central1.run.app/api/chat`

## Environment

| Variable | Purpose |
| --- | --- |
| `AGENT_RUNTIME_URL` | Full service URL `https://us-central1-aiplatform.googleapis.com/v1/projects/PROJECT/locations/us-central1/reasoningEngines/ID` |
| `ALLOWED_ORIGINS` | Comma-separated browser origins allowed to call `/api/chat` |
| `RATE_LIMIT_PER_MINUTE` | Per-IP request limit; defaults to `10` |

## Local run

```bash
cd chat-proxy
python -m venv .venv
# activate the venv
python -m pip install -r requirements.txt
gcloud auth application-default login
export AGENT_RUNTIME_URL="https://us-central1-aiplatform.googleapis.com/v1/projects/604625787895/locations/us-central1/reasoningEngines/1989708952094375936"
export ALLOWED_ORIGINS="http://127.0.0.1:8000,http://localhost:8000"
python app.py
```

## Deploy

```bash
gcloud run deploy northstar-chat-proxy \
  --source chat-proxy \
  --region us-central1 \
  --project gen-lang-client-0223527689 \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --concurrency 4 \
  --set-env-vars AGENT_RUNTIME_URL=...,ALLOWED_ORIGINS=https://ghostfusion.github.io
```

The Cloud Run service account (`northstar-chat-proxy@gen-lang-client-0223527689.iam.gserviceaccount.com`) has `roles/aiplatform.user` so it can call the Agent Runtime engine.
