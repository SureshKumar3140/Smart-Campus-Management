
from itertools import combinations


def allocate_rooms_backtracking(courses, rooms):
    """
    Allocate separate rooms to courses sharing the same examination slot.

    Each course is represented as:
        {
            "course_id": int,
            "student_count": int
        }

    Each room must contain:
        {
            "classroom_id": int,
            "capacity": int
        }

    Returns:
        {
            course_id: [room, room, ...]
        }

    Returns None if a valid allocation cannot be found.
    """

    if not courses:
        return {}

    if not rooms:
        return None

    ordered_courses = sorted(
        courses,
        key=lambda item: item["student_count"],
        reverse=True
    )

    ordered_rooms = sorted(
        rooms,
        key=lambda room: room["capacity"],
        reverse=True
    )

    allocation = {}
    used_rooms = set()

    def find_room_combinations(required_capacity, available_rooms):
        """
        Generate room combinations that satisfy the required capacity.
        Smaller combinations are considered first.
        """

        candidates = []

        for count in range(1, len(available_rooms) + 1):
            for selected in combinations(available_rooms, count):
                total_capacity = sum(
                    room["capacity"] for room in selected
                )

                if total_capacity >= required_capacity:
                    candidates.append(selected)

            if candidates:
                break

        return sorted(
            candidates,
            key=lambda selected: (
                sum(room["capacity"] for room in selected)
                - required_capacity,
                len(selected)
            )
        )

    def backtrack(index):
        if index == len(ordered_courses):
            return True

        course = ordered_courses[index]
        course_id = course["course_id"]
        required_capacity = course["student_count"]

        available_rooms = [
            room
            for room in ordered_rooms
            if room["classroom_id"] not in used_rooms
        ]

        total_capacity = sum(
            room["capacity"] for room in available_rooms
        )

        if total_capacity < required_capacity:
            return False

        combinations_to_try = find_room_combinations(
            required_capacity,
            available_rooms
        )

        for selected_rooms in combinations_to_try:
            selected_ids = {
                room["classroom_id"] for room in selected_rooms
            }

            used_rooms.update(selected_ids)
            allocation[course_id] = list(selected_rooms)

            if backtrack(index + 1):
                return True

            for room_id in selected_ids:
                used_rooms.remove(room_id)

            allocation.pop(course_id, None)

        return False

    if backtrack(0):
        return allocation

    return None


def color_graph_backtracking(
    graph,
    vertices,
    allowed_colors,
    weights,
    slot_rooms
):
    """
    DSATUR-based graph coloring with backtracking.

    graph:
        {
            course_id: {connected_course_ids}
        }

    vertices:
        List of course IDs.

    allowed_colors:
        {
            course_id: [available_slot_ids]
        }

    weights:
        {
            course_id: enrolled_student_count
        }

    slot_rooms:
        {
            slot_id: [available room dictionaries]
        }

    Two connected courses cannot receive the same color.

    A color represents one examination date/session.

    Room allocation feasibility is checked during coloring,
    so the algorithm can backtrack if courses assigned to a
    session cannot fit into distinct rooms.

    Returns:
        {
            course_id: slot_id
        }

    Returns None if no valid timetable can be found.
    """

    if not vertices:
        return {}

    colors = {}
    color_usage = {}

    # Validate that every course has at least one possible slot.
    for vertex in vertices:
        if not allowed_colors.get(vertex):
            return None

    def get_saturation(vertex):
        return len({
            colors[neighbor]
            for neighbor in graph.get(vertex, set())
            if neighbor in colors
        })

    def select_next_vertex():
        uncolored = [
            vertex for vertex in vertices
            if vertex not in colors
        ]

        return max(
            uncolored,
            key=lambda vertex: (
                get_saturation(vertex),
                len(graph.get(vertex, set())),
                weights.get(vertex, 0)
            )
        )

    def session_is_feasible(color):
        """
        Check whether all courses currently assigned to this
        examination slot can be allocated distinct rooms.
        """

        assigned_courses = [
            {
                "course_id": vertex,
                "student_count": weights[vertex]
            }
            for vertex, assigned_color in colors.items()
            if assigned_color == color
        ]

        if not assigned_courses:
            return True

        rooms = slot_rooms.get(color, [])

        result = allocate_rooms_backtracking(
            assigned_courses,
            rooms
        )

        return result is not None

    def backtrack():
        if len(colors) == len(vertices):
            return True

        vertex = select_next_vertex()

        neighbor_colors = {
            colors[neighbor]
            for neighbor in graph.get(vertex, set())
            if neighbor in colors
        }

        candidates = [
            color
            for color in allowed_colors[vertex]
            if color not in neighbor_colors
        ]

        # Prefer slots with fewer already assigned courses.
        candidates.sort(
            key=lambda color: (
                color_usage.get(color, 0),
                color
            )
        )

        for color in candidates:
            if color not in slot_rooms:
                continue

            colors[vertex] = color
            color_usage[color] = color_usage.get(color, 0) + 1

            if session_is_feasible(color):
                if backtrack():
                    return True

            color_usage[color] -= 1

            if color_usage[color] == 0:
                del color_usage[color]

            del colors[vertex]

        return False

    if backtrack():
        return dict(colors)

    return None
