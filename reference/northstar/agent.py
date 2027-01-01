"""ADK entrypoint so `adk web northstar` discovers this single-agent folder."""

from .refund_desk import root_agent

__all__ = ["root_agent"]
