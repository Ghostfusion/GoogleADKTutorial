# Campus Concierge lab

A runnable starter for the ADK Field Guide. The included starter is the Week 1 single-agent version; the tutorial walks you through evolving it into a graph, hardening it, and evaluating it.

## Layout

```
labs/
├── campus_concierge/
│   ├── __init__.py       # exposes the package to ADK
│   ├── agent.py          # root_agent for Week 1
│   └── tools.py          # deterministic mock tools
├── tests/
│   ├── test_tools.py     # no API key required
│   └── evals/            # Week 4 starter evaluation set + criteria
└── requirements.txt
```

## Setup

```bash
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
```

Create `campus_concierge/.env` with one auth mode:

```bash
# Gemini API from Google AI Studio (local development)
GOOGLE_API_KEY="your-key"
```

or:

```bash
# Google Cloud / Agent Platform
GOOGLE_CLOUD_PROJECT="your-project-id"
GOOGLE_CLOUD_LOCATION="us-central1"
GOOGLE_GENAI_USE_VERTEXAI=True
```

`.env` is a secret. Do not commit it.

## Run

From this `labs/` directory:

```bash
adk run campus_concierge
# Development UI only — not a production frontend
adk web --port 8000
```

Try a course query, a room query, and a state request:

- "I like robotics. What should I take?"
- "Is there a study room in the library on Monday?"
- "Remember that I'm interested in creative writing."

## Tests

From this `labs/` directory:

```bash
python -m unittest discover -s tests -v
```

 The tests cover the deterministic tool contracts and run without credentials.

The starter Week 4 eval files live in `tests/evals/`:

```bash
adk eval campus_concierge tests/evals/campus.evalset.json \
  --config_file_path=tests/evals/test_config.json \
  --print_detailed_results
```

The rubric and hallucination criteria use an LLM judge, so that command needs
the same model credentials as a live run.

## Notes

- `search_courses` is a local mock; replace its body with a real catalog call later.
- The agent uses `gemini-flash-latest`, as in the official ADK quickstart. Do not change model names without checking the current model list.
- Week 2's graph version is in the tutorial lesson `2-5`. Week 3's guardrail and confirmation patterns are in lesson `3-5`.
