"""ADK entrypoint for local `adk web` and the Agent Runtime FastAPI server."""

from google.adk.apps import App, ResumabilityConfig

from .refund_desk import root_agent

app = App(
    root_agent=root_agent,
    name="northstar",
    resumability_config=ResumabilityConfig(is_resumable=True),
)

__all__ = ["root_agent", "app"]
