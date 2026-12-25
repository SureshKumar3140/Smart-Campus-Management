
from backend.app.algorithms.schedule_solver import (
    solve_timetable
)


sessions = [
    {
        "session_id": "S1",
        "batch_id": 101,
        "faculty_id": 1,
        "classroom_id": 201,
        "duration": 1
    },
    {
        "session_id": "S2",
        "batch_id": 101,
        "faculty_id": 2,
        "classroom_id": 202,
        "duration": 1
    },
    {
        "session_id": "S3",
        "batch_id": 102,
        "faculty_id": 1,
        "classroom_id": 203,
        "duration": 2
    },
    {
        "session_id": "S4",
        "batch_id": 103,
        "faculty_id": 3,
        "classroom_id": 201,
        "duration": 1
    },
    {
        "session_id": "S5",
        "batch_id": 104,
        "faculty_id": 4,
        "classroom_id": 204,
        "duration": 1
    }
]


def main():

    print("\nDSATUR TIMETABLE SCHEDULER")
    print("-------------------------")

    result = solve_timetable(sessions)

    if result is None:
        print("No valid timetable found.")
        return

    for session_id, slot in result.items():

        print(
            f"{session_id} -> "
            f"{slot['day']} | "
            f"Period {slot['start_period']}-"
            f"{slot['end_period']} | "
            f"{slot['start_time']}-"
            f"{slot['end_time']}"
        )

    print("\nTotal sessions scheduled:", len(result))

    print(
        "Double-period sessions:",
        sum(
            1 for session in sessions
            if session.get("duration", 1) == 2
        )
    )

    print("\nSchedule validation:")

    valid = True

    for i in range(len(sessions)):

        for j in range(i + 1, len(sessions)):

            first = sessions[i]
            second = sessions[j]

            same_resource = (
                first["batch_id"] == second["batch_id"]
                or (
                    first.get("faculty_id") is not None
                    and first.get("faculty_id")
                    == second.get("faculty_id")
                )
                or (
                    first.get("classroom_id") is not None
                    and first.get("classroom_id")
                    == second.get("classroom_id")
                )
            )

            if not same_resource:
                continue

            first_slot = result[first["session_id"]]
            second_slot = result[second["session_id"]]

            same_day = first_slot["day"] == second_slot["day"]

            overlap = not (
                first_slot["end_period"]
                < second_slot["start_period"]
                or second_slot["end_period"]
                < first_slot["start_period"]
            )

            if same_day and overlap:
                valid = False
                print(
                    "CONFLICT:",
                    first["session_id"],
                    second["session_id"]
                )

    print("PASSED" if valid else "FAILED")


if __name__ == "__main__":
    main()
