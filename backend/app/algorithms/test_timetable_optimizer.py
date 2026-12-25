
from backend.app.algorithms.timetable_optimizer import (
    build_conflict_graph
)


# Sample timetable sessions
sessions = [
    {
        "session_id": "S1",
        "batch_id": 101,
        "faculty_id": 1,
        "classroom_id": 201
    },
    {
        "session_id": "S2",
        "batch_id": 101,
        "faculty_id": 2,
        "classroom_id": 202
    },
    {
        "session_id": "S3",
        "batch_id": 102,
        "faculty_id": 1,
        "classroom_id": 203
    },
    {
        "session_id": "S4",
        "batch_id": 103,
        "faculty_id": 3,
        "classroom_id": 201
    },
    {
        "session_id": "S5",
        "batch_id": 104,
        "faculty_id": 4,
        "classroom_id": 204
    }
]


def main():

    # Build conflict graph
    graph = build_conflict_graph(sessions)

    print("\nTIMETABLE CONFLICT GRAPH")
    print("------------------------")

    graph.display()

    print("\nGraph Statistics")
    print("----------------")

    print("Total sessions:", graph.vertex_count())
    print("Total conflict edges:", graph.edge_count())

    print("\nConflict Verification")
    print("---------------------")

    print("S1 and S2:", graph.has_edge("S1", "S2"))
    print("S1 and S3:", graph.has_edge("S1", "S3"))
    print("S1 and S4:", graph.has_edge("S1", "S4"))
    print("S1 and S5:", graph.has_edge("S1", "S5"))

    # Automatic validation
    expected_results = {
        ("S1", "S2"): True,
        ("S1", "S3"): True,
        ("S1", "S4"): True,
        ("S1", "S5"): False
    }

    print("\nTest Results")
    print("------------")

    all_passed = True

    for pair, expected in expected_results.items():

        actual = graph.has_edge(pair[0], pair[1])

        if actual == expected:
            print(f"{pair}: PASSED")
        else:
            print(f"{pair}: FAILED")
            all_passed = False

    print(
        "\nOverall Result:",
        "ALL TESTS PASSED" if all_passed else "TESTS FAILED"
    )


if __name__ == "__main__":
    main()
