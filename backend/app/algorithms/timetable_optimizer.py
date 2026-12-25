
from collections import defaultdict

from backend.app.algorithms.graph import Graph


def build_conflict_graph(sessions):
    """
    Build an undirected conflict graph for timetable sessions.

    Each vertex represents one teaching session.

    Two sessions are connected by an edge if they share:
        1. The same batch
        2. The same faculty member
        3. The same classroom

    Parameters:
        sessions (list): List of session dictionaries.

    Required fields:
        session_id
        batch_id

    Optional fields:
        faculty_id
        classroom_id

    Returns:
        Graph: An undirected conflict graph.
    """

    graph = Graph()

    batch_index = defaultdict(list)
    faculty_index = defaultdict(list)
    classroom_index = defaultdict(list)

    seen_ids = set()

    # Step 1: Validate sessions and create vertices
    for session in sessions:

        session_id = session.get("session_id")
        batch_id = session.get("batch_id")

        if session_id is None:
            raise ValueError(
                "Every session must have a session_id."
            )

        if batch_id is None:
            raise ValueError(
                f"Session {session_id} must have a batch_id."
            )

        if session_id in seen_ids:
            raise ValueError(
                f"Duplicate session_id: {session_id}"
            )

        seen_ids.add(session_id)

        graph.add_vertex(session_id)

    # Step 2: Build conflict edges
    for session in sessions:

        session_id = session["session_id"]

        batch_id = session["batch_id"]
        faculty_id = session.get("faculty_id")
        classroom_id = session.get("classroom_id")

        # Batch conflict
        for other_id in batch_index[batch_id]:
            graph.add_edge(session_id, other_id)

        batch_index[batch_id].append(session_id)

        # Faculty conflict
        if faculty_id is not None:

            for other_id in faculty_index[faculty_id]:
                graph.add_edge(session_id, other_id)

            faculty_index[faculty_id].append(session_id)

        # Classroom conflict
        if classroom_id is not None:

            for other_id in classroom_index[classroom_id]:
                graph.add_edge(session_id, other_id)

            classroom_index[classroom_id].append(session_id)

    return graph
