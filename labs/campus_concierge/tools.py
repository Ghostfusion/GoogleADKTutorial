"""Deterministic tools for the Campus Concierge lab.

These functions intentionally use local mock data so the unit tests and the
agent's tool contracts can be verified without a model API key.
"""

from __future__ import annotations

from typing import Literal

CATALOG: list[dict] = [
    {
        "course_id": "CS101",
        "title": "Introduction to Robotics",
        "level": "intro",
        "tags": ["robotics", "programming", "ai", "engineering"],
    },
    {
        "course_id": "ROB201",
        "title": "Sensors and Actuators",
        "level": "intro",
        "tags": ["robotics", "hardware", "engineering"],
    },
    {
        "course_id": "ROB501",
        "title": "Advanced Autonomous Systems",
        "level": "advanced",
        "tags": ["robotics", "ai", "graduate"],
    },
    {
        "course_id": "CS110",
        "title": "Creative Coding",
        "level": "intro",
        "tags": ["programming", "art", "creative writing"],
    },
    {
        "course_id": "ENG220",
        "title": "Design Thinking Studio",
        "level": "intermediate",
        "tags": ["design", "engineering", "creative writing"],
    },
    {
        "course_id": "MATH210",
        "title": "Linear Algebra for Engineers",
        "level": "intermediate",
        "tags": ["math", "engineering", "ai"],
    },
]

ROOMS: dict[str, dict[str, list[str]]] = {
    "library": {
        "monday": ["L-201", "L-204"],
        "tuesday": ["L-305"],
        "wednesday": ["L-201"],
        "thursday": ["L-204", "L-305"],
        "friday": ["L-201", "L-305"],
    },
    "engineering": {
        "monday": ["E-110"],
        "tuesday": ["E-110", "E-220"],
        "wednesday": ["E-220"],
        "thursday": ["E-110"],
        "friday": ["E-110", "E-220"],
    },
    "student_union": {
        "monday": ["SU-12"],
        "tuesday": ["SU-12", "SU-14"],
        "wednesday": ["SU-14"],
        "thursday": ["SU-12"],
        "friday": ["SU-12"],
    },
}

_DAYS = ("monday", "tuesday", "wednesday", "thursday", "friday")


def search_courses(
    interest: str,
    level: Literal["intro", "intermediate", "advanced"] | None = None,
    limit: int = 3,
) -> dict:
    """Search the course catalog for classes matching a student interest.

    Use this when a student asks what to take, wants a recommendation, or asks
    whether a topic is offered.

    Args:
        interest: Subject area or course code, e.g. 'robotics' or 'CS101'.
        level: Optional difficulty filter: 'intro', 'intermediate', or
            'advanced'. If omitted, all levels are searched.
        limit: Maximum number of courses to return. Defaults to 3; values are
            clamped to the range 1-10.

    Returns:
        A dict with ``status`` = 'success' or 'error'. On success, ``results``
        is a list of objects with ``course_id``, ``title``, and ``level``.
        On error, ``error_message`` explains what went wrong.
    """
    if not isinstance(interest, str) or not interest.strip():
        return {"status": "error", "error_message": "interest must not be empty"}
    if level is not None and level not in {"intro", "intermediate", "advanced"}:
        return {
            "status": "error",
            "error_message": "level must be intro, intermediate, or advanced",
        }

    try:
        safe_limit = max(1, min(int(limit), 10))
    except (TypeError, ValueError):
        safe_limit = 3

    needle = interest.strip().lower()
    terms = [t for t in needle.replace("-", " ").replace("_", " ").split() if t]

    matches: list[dict] = []
    for course in CATALOG:
        if level is not None and course["level"] != level:
            continue
        haystack = " ".join(
            [course["course_id"], course["title"], " ".join(course["tags"])]
        ).lower()
        if needle in haystack or all(term in haystack for term in terms):
            matches.append(course)

    return {
        "status": "success",
        "results": [
            {
                "course_id": c["course_id"],
                "title": c["title"],
                "level": c["level"],
            }
            for c in matches[:safe_limit]
        ],
    }


def check_room_availability(building: str, day: str) -> dict:
    """Check which study rooms are available in a campus building on a weekday.

    Use this when a student asks for a place to study or whether a room is free.

    Args:
        building: One of 'library', 'engineering', or 'student_union'.
        day: A weekday name: 'monday', 'tuesday', 'wednesday', 'thursday', or
            'friday'.

    Returns:
        A dict with ``status`` = 'success' or 'error'. On success, ``rooms``
        lists available room IDs, or is empty when the building is full.
        On error, ``error_message`` explains the missing or invalid input.
    """
    if not isinstance(building, str) or not building.strip():
        return {"status": "error", "error_message": "building must not be empty"}
    if not isinstance(day, str) or not day.strip():
        return {"status": "error", "error_message": "day must not be empty"}

    b = building.strip().lower().replace(" ", "_").replace("-", "_")
    d = day.strip().lower()

    if b not in ROOMS:
        return {
            "status": "error",
            "error_message": "Unknown building. Try library, engineering, or student_union.",
        }
    if d not in _DAYS:
        return {
            "status": "error",
            "error_message": "day must be a weekday: monday through friday",
        }

    return {
        "status": "success",
        "building": b,
        "day": d,
        "rooms": list(ROOMS[b].get(d, [])),
    }
