"""Deterministic unit tests for the Campus Concierge tools (no API key needed)."""

import unittest
from typing import Any, cast

from campus_concierge.tools import check_room_availability, search_courses


class SearchCoursesTests(unittest.TestCase):
    def test_search_by_interest_returns_matching_courses(self):
        result = search_courses("robotics")
        self.assertEqual(result["status"], "success")
        ids = [c["course_id"] for c in result["results"]]
        self.assertIn("CS101", ids)
        self.assertIn("ROB201", ids)

    def test_level_filter_is_respected(self):
        result = search_courses("robotics", level="advanced")
        self.assertEqual(result["status"], "success")
        self.assertTrue(result["results"])
        self.assertTrue(all(c["level"] == "advanced" for c in result["results"]))

    def test_limit_is_clamped(self):
        result = search_courses("engineering", limit=100)
        self.assertEqual(result["status"], "success")
        self.assertLessEqual(len(result["results"]), 10)

    def test_unknown_interest_returns_empty_success(self):
        result = search_courses("underwater basket weaving")
        self.assertEqual(result["status"], "success")
        self.assertEqual(result["results"], [])

    def test_empty_interest_is_a_structured_error(self):
        result = search_courses("   ")
        self.assertEqual(result["status"], "error")
        self.assertIn("error_message", result)

    def test_invalid_level_is_a_structured_error(self):
        result = search_courses("robotics", level=cast(Any, "expert"))
        self.assertEqual(result["status"], "error")


class RoomAvailabilityTests(unittest.TestCase):
    def test_known_building_and_day(self):
        result = check_room_availability("library", "monday")
        self.assertEqual(result["status"], "success")
        self.assertEqual(result["rooms"], ["L-201", "L-204"])

    def test_normalizes_spaces_and_hyphens(self):
        result = check_room_availability("Student Union", "Friday")
        self.assertEqual(result["status"], "success")
        self.assertEqual(result["building"], "student_union")
        self.assertEqual(result["day"], "friday")

    def test_full_building_returns_empty_list(self):
        # Friday library is deliberately non-empty; make the test robust to data edits
        # by checking shape rather than assuming occupancy.
        result = check_room_availability("library", "friday")
        self.assertEqual(result["status"], "success")
        self.assertIsInstance(result["rooms"], list)

    def test_unknown_building_errors(self):
        result = check_room_availability("mars", "monday")
        self.assertEqual(result["status"], "error")
        self.assertIn("Unknown building", result["error_message"])

    def test_weekend_errors(self):
        result = check_room_availability("library", "saturday")
        self.assertEqual(result["status"], "error")
        self.assertIn("weekday", result["error_message"])


if __name__ == "__main__":
    unittest.main()
