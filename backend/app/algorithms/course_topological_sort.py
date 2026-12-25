
from collections import deque


def topological_sort_courses(courses, prerequisite_pairs):
    """
    Generate a valid course sequence using Kahn's Algorithm.

    prerequisite_pairs contains:
        (course_id, prerequisite_course_id)

    Example:
        (3, 2) means course 2 must be completed before course 3.

    Returns:
        List of courses in topological order.

    Raises:
        ValueError if circular dependencies are detected.
    """

    adjacency = {}
    indegree = {}
    course_map = {}

    # Initialize graph vertices
    for course in courses:
        course_id = course["course_id"]

        adjacency[course_id] = []
        indegree[course_id] = 0
        course_map[course_id] = dict(course)

    # Build directed graph
    for course_id, prerequisite_id in prerequisite_pairs:

        if course_id not in course_map:
            continue

        if prerequisite_id not in course_map:
            continue

        # Edge: prerequisite -> dependent course
        adjacency[prerequisite_id].append(course_id)
        indegree[course_id] += 1

    # Sort adjacent vertices for deterministic output
    for prerequisite_id in adjacency:
        adjacency[prerequisite_id].sort(
            key=lambda cid: (
                course_map[cid]["semester"],
                course_map[cid]["course_code"]
            )
        )

    # Find all vertices with zero indegree
    zero_indegree = [
        course_id
        for course_id, degree in indegree.items()
        if degree == 0
    ]

    zero_indegree.sort(
        key=lambda cid: (
            course_map[cid]["semester"],
            course_map[cid]["course_code"]
        )
    )

    queue = deque(zero_indegree)
    ordered_courses = []

    # Kahn's Topological Sorting Algorithm
    while queue:

        current_id = queue.popleft()

        ordered_courses.append(course_map[current_id])

        for dependent_id in adjacency[current_id]:

            indegree[dependent_id] -= 1

            if indegree[dependent_id] == 0:
                queue.append(dependent_id)

    # Detect cycles
    if len(ordered_courses) != len(courses):
        raise ValueError(
            "Circular course prerequisites detected."
        )

    return ordered_courses
