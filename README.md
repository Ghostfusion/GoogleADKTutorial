# ADK Field Guide — a 4-week interactive tutorial

 A self-contained, browser-based course that teaches Google's **Agent Development Kit (ADK 2.x)** by building one evolving project: **Campus Concierge**, a student-services agent.

 **Live tutorial:** https://ghostfusion.github.io/GoogleADKTutorial/

 Research snapshot: **2026-12-31**. Package observed: `google-adk 2.17.1` on PyPI. Python-first.

## Start the tutorial

No build step, no npm install, no API key required for the interactive course.

```bash
# from the repository root
cd tutorial
python -m http.server 8000
# open http://localhost:8000
```

Or open `tutorial/index.html` directly in a browser. Everything runs client-side; progress, quiz results, notes, and checklists are stored in your browser via `localStorage`.

## What is inside

| Path | What it is |
|---|---|
| `tutorial/` | The 20-lesson interactive course: 4 weeks, quizzes, notes, progress tracking, interactive widgets, and a capstone planner. |
| `labs/` | Runnable Campus Concierge starter with deterministic tools, unit tests that need no API key, and starter Week 4 eval files. |
| `research/ADK_RESEARCH.md` | Annotated research brief with 30 numbered primary references and the design decisions derived from them. |

### Course map

| Week | Theme | Lessons | Weekly build |
|---|---|---|---|
| 1 · Foundations | Think in contracts | Agent mental model, setup, tool contracts, sessions/state, build day | Campus Concierge v0.1: one agent, three tools, state |
| 2 · Control | Put reasoning in its place | Structured output, agent teams, graph workflows, dynamic workflows, build day | Campus Concierge v1: typed triage + deterministic graph routes |
| 3 · Trust | Make autonomy bounded | Callbacks/plugins, guardrails + confirmation, MCP, memory/artifacts/grounding, build day | Hardened agent: input screen, policy, approval gate |
| 4 · Production | Prove it, observe it, ship it | Evaluation, observability, deployment, security/cost, capstone demo day | Eval gate, trace, deployment note, 5-minute demo |

### Interactive pieces

The tutorial is not a wall of text. It includes:

- **Decision widgets** that validate architecture choices (agent vs workflow, state scope, delegation mode, integration boundary).
- **A schema builder** that emits a Pydantic output model.
- **A graph wiring exercise**, **trace detective**, and **trace explorer**.
- **An approval simulator** for human-in-the-loop tool confirmation.
- **An evaluation config builder** that emits `test_config.json`.
- **A deployment chooser** and an illustrative **cost-of-control calculator**.
- **A capstone planner** that generates a project brief, graph sketch, safety checklist, eval plan, and file layout.
- Per-lesson quizzes with explanations, local notes, completion tracking, and a reset control.

## Run the lab (optional live model track)

The site and the tool unit tests work without credentials. A live ADK agent needs a Gemini API key or Google Cloud credentials.

```bash
cd labs
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Create `labs/campus_concierge/.env` with either a Gemini API key from Google AI Studio:

```bash
GOOGLE_API_KEY="your-key"
```

or Google Cloud / Agent Platform settings:

```bash
GOOGLE_CLOUD_PROJECT="your-project"
GOOGLE_CLOUD_LOCATION="us-central1"
GOOGLE_GENAI_USE_VERTEXAI=True
```

Then, from `labs/`:

```bash
adk run campus_concierge
# or the development UI (not for production)
adk web --port 8000
```

Never commit `.env`. Add `.env` and `.venv/` to `.gitignore`.

### Deterministic tests (no key needed)

```bash
cd labs
python -m unittest discover -s tests -v
```

## Research method

The brief was built from official ADK documentation, Google engineering blogs, the ADK package metadata, Google codelabs, and the ADK repositories. Key findings that shaped the course:

1. **ADK 2.0 is graph-first.** Python 2.0 reached GA on 2026-05-19. Agents execute as nodes in a workflow graph; legacy template workflows are deprecated in current docs.
2. **Determinism is a security control.** Graph routes remove unauthorized paths and shrink context, not just latency.
3. **Structured output has a trade-off.** `output_schema` disables tool calling and delegation, so specialists should be split.
4. **Session state is not memory.** Prefixes and services define scope and persistence; production persistence must be configured explicitly, including on Cloud Run.
5. **Evaluation is two-dimensional.** Trajectory quality and final-response quality both matter. LLM-judge criteria are useful but require credentials and cost; deterministic gates come first.
6. **Observability has a privacy cost.** Trace content capture can expose prompts and user data; production should default it off or restrict access.
7. **Managed does not mean automatic.** Agent Runtime, Cloud Run, and GKE trade operational control against ownership. Session and artifact persistence is a deliberate choice.

See `research/ADK_RESEARCH.md` for the full evidence and source links.

## Official links

- ADK docs: https://adk.dev/
- Docs index for LLMs: https://adk.dev/llms.txt
- Python quickstart: https://adk.dev/get-started/python/index.md
- ADK 2.0 guide: https://adk.dev/2.0/index.md
- Repository: https://github.com/google/adk-python
- Samples/recipes: https://github.com/google/adk-samples
