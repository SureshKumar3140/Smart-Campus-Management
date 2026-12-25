
from backend.app.algorithms.schedule_solver import solve_timetable


def test_impossible_schedule():
    """Three mutually conflicting sessions cannot use two slots."""

    sessions = [
        {
            "session_id": "A",
            "batch_id": 1,
            "faculty_id": 1,
            "classroom_id": 1,
            "duration": 1
        },
        {
            "session_id": "B",
            "batch_id": 1,
            "faculty_id": 2,
            "classroom_id": 2,
            "duration": 1
        },
        {
            "session_id": "C",
            "batch_id": 1,
            "faculty_id": 3,
            "classroom_id": 3,
            "duration": 1
        }
    ]

    # Temporarily restrict the solver to two slots.
    import backend.app.algorithms.schedule_solver as solver

    original_days = solver.WORKING_DAYS
    original_periods = solver.PERIODS

    solver.WORKING_DAYS = ["Monday"]
    solver.PERIODS = ["09:00-09:55", "09:55-10:50"]

    try:
        result = solve_timetable(sessions)
        assert result is None
        print("Test 1 - Impossible schedule: PASSED")
    finally:
        solver.WORKING_DAYS = original_days
        solver.PERIODS = original_periods


def test_double_period_conflict():
    """Two sessions sharing a faculty member must not overlap."""

    sessions = [
        {
            "session_id": "PRACTICAL",
            "batch_id": 1,
            "faculty_id": 10,
            "classroom_id": 100,
            "duration": 2
        },
        {
            "session_id": "LECTURE",
            "batch_id": 2,
            "faculty_id": 10,
            "classroom_id": 200,
            "duration": 1
        }
    ]

    result = solve_timetable(sessions)

    assert result is not None

    practical = result["PRACTICAL"]
    lecture = result["LECTURE"]

    overlap = (
        practical["day"] == lecture["day"]
        and not (
            practical["end_period"] < lecture["start_period"]
            or lecture["end_period"] < practical["start_period"]
        )
    )

    assert not overlap
    assert practical["duration"] == 2
    assert practical["end_period"] == practical["start_period"] + 1

    print("Test 2 - Double-period conflict: PASSED")


def test_multiple_batches():
    """Independent batches should be allowed to share a time slot."""

    sessions = [
        {
            "session_id": "CSE-DBMS",
            "batch_id": 101,
            "faculty_id": 1,
            "classroom_id": 201,
            "duration": 1
        },
        {
            "session_id": "ECE-NETWORKS",
            "batch_id": 102,
            "faculty_id": 2,
            "classroom_id": 202,
            "duration": 1
        }
    ]

    result = solve_timetable(sessions)

    assert result is not None

    assert (
        result["CSE-DBMS"]["day"]
        == result["ECE-NETWORKS"]["day"]
    )

    assert (
        result["CSE-DBMS"]["start_period"]
        == result["ECE-NETWORKS"]["start_period"]
    )

    print("Test 3 - Multiple batches: PASSED")


def main():
    print("\nTIMETABLE CONSTRAINT TESTS")
    print("-------------------------")

    test_impossible_schedule()
    test_double_period_conflict()
    test_multiple_batches()

    print("\nAll constraint tests passed!")


if __name__ == "__main__":
    main()
