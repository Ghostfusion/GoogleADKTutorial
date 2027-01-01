"""Week 1 starter: a single-agent Campus Concierge built with ADK 2.x."""

from google.adk import Agent
from google.adk.tools import ToolContext

from .tools import check_room_availability, search_courses


def remember_interest(interest: str, tool_context: ToolContext) -> dict:
    """Remember the student's academic interest for this conversation.

    Use this when a student says what they want to study so future responses
    can stay relevant.

    Args:
        interest: The subject the student wants to explore, e.g. 'robotics'.
    """
    cleaned = interest.strip()
    if not cleaned:
        return {"status": "error", "error_message": "interest must not be empty"}
    tool_context.state["last_interest"] = cleaned
    return {"status": "success", "remembered": cleaned}


root_agent = Agent(
    name="campus_concierge",
    model="gemini-flash-latest",
    description="Helps students explore courses and find study rooms.",
    instruction=(
        "You are a concise, friendly campus concierge. "
        "Use search_courses for course recommendations, "
        "check_room_availability for room checks, and "
        "remember_interest when a student states an academic interest. "
        "The student's current interest is {last_interest?}. "
        "Never invent courses or room availability. "
        "If a tool returns status=error, explain the issue and ask one useful follow-up."
    ),
    tools=[search_courses, check_room_availability, remember_interest],
)
