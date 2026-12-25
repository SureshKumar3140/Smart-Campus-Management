
from backend.app.algorithms.timetable_optimizer import (
    build_conflict_graph
)


WORKING_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday"
]

# Six teaching periods, with lunch between periods 3 and 4.
PERIODS = [
    "09:00-09:55",
    "09:55-10:50",
    "10:50-11:45",
    "12:15-13:10",
    "13:10-14:05",
    "14:05-15:00"
]


def generate_candidates(duration):
    """
    Generate valid day-period blocks.

    A double period cannot cross the lunch break.
    """

    if duration not in (1, 2):
        raise ValueError(
            "Only single and double-period sessions are supported."
        )

    candidates = []

    for day in WORKING_DAYS:
        for start in range(len(PERIODS)):

            end = start + duration

            if end > len(PERIODS):
                continue

            # Do not allow a practical session to cross lunch.
            if duration == 2 and start == 2:
                continue

            candidates.append({
                "day": day,
                "start_period": start + 1,
                "end_period": end,
                "start_time": PERIODS[start].split("-")[0],
                "end_time": PERIODS[end - 1].split("-")[1],
                "duration": duration
            })

    return candidates


def overlaps(slot1, slot2):
    """Check whether two time blocks overlap."""

    if slot1["day"] != slot2["day"]:
        return False

    return not (
        slot1["end_period"] < slot2["start_period"]
        or slot2["end_period"] < slot1["start_period"]
    )


def select_next_session(graph, assignments, sessions):
    """
    DSATUR selection:
    1. Highest saturation degree.
    2. Highest graph degree as tie-breaker.

    Saturation is the number of distinct time blocks
    already occupied by conflicting assigned sessions.
    """

    session_map = {
        session["session_id"]: session
        for session in sessions
    }

    unassigned = [
        vertex
        for vertex in graph.get_vertices()
        if vertex not in assignments
    ]

    if not unassigned:
        return None

    def priority(vertex):

        occupied_blocks = set()

        for neighbor in graph.get_neighbors(vertex):
            if neighbor in assignments:
                slot = assignments[neighbor]

                occupied_blocks.add(
                    (
                        slot["day"],
                        slot["start_period"],
                        slot["end_period"]
                    )
                )

        return (
            len(occupied_blocks),
            graph.get_degree(vertex)
        )

    return max(unassigned, key=priority)


def is_safe(graph, session_id, candidate, assignments):
    """Check time conflicts with already assigned neighbors."""

    for neighbor in graph.get_neighbors(session_id):

        if neighbor not in assignments:
            continue

        if overlaps(candidate, assignments[neighbor]):
            return False

    return True


def solve_timetable(sessions):
    """
    Schedule sessions using DSATUR and backtracking.

    Required session fields:
        session_id
        batch_id

    Optional fields:
        faculty_id
        classroom_id
        duration

    duration:
        1 = single period
        2 = consecutive double period

    Returns:
        Dictionary of session assignments, or None.
    """

    if not sessions:
        return {}

    session_ids = [
        session.get("session_id")
        for session in sessions
    ]

    if len(session_ids) != len(set(session_ids)):
        raise ValueError("Duplicate session IDs found.")

    candidates = {}

    for session in sessions:
        session_id = session["session_id"]
        duration = session.get("duration", 1)

        candidates[session_id] = generate_candidates(duration)

    graph = build_conflict_graph(sessions)

    assignments = {}

    def solve():

        if len(assignments) == len(sessions):
            return True

        session_id = select_next_session(
            graph,
            assignments,
            sessions
        )

        for candidate in candidates[session_id]:

            if is_safe(
                graph,
                session_id,
                candidate,
                assignments
            ):

                assignments[session_id] = candidate

                if solve():
                    return True

                # Backtracking
                del assignments[session_id]

        return False

    if solve():
        return assignments

    return None
