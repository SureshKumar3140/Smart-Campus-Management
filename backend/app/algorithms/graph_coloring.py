
def select_vertex(graph, coloring):
    """
    Select the uncolored vertex with:
    1. Highest saturation degree.
    2. Highest graph degree as a tie-breaker.
    """

    uncolored = [
        vertex
        for vertex in graph.get_vertices()
        if vertex not in coloring
    ]

    if not uncolored:
        return None

    def priority(vertex):
        colored_neighbor_colors = {
            coloring[neighbor]
            for neighbor in graph.get_neighbors(vertex)
            if neighbor in coloring
        }

        saturation = len(colored_neighbor_colors)
        degree = graph.get_degree(vertex)

        return saturation, degree

    return max(uncolored, key=priority)


def is_safe(graph, vertex, color, coloring):
    """Check whether a color is valid for a vertex."""

    for neighbor in graph.get_neighbors(vertex):
        if coloring.get(neighbor) == color:
            return False

    return True


def dsatur_coloring(graph, colors):
    """
    DSATUR graph coloring with backtracking.

    Parameters:
        graph: Graph object containing vertices and edges.
        colors: Available colors (timetable slots).

    Returns:
        Dictionary mapping vertices to colors,
        or None if no valid coloring is found.
    """

    if not colors and graph.vertex_count() > 0:
        return None

    coloring = {}

    def solve():
        if len(coloring) == graph.vertex_count():
            return True

        vertex = select_vertex(graph, coloring)

        for color in colors:
            if is_safe(graph, vertex, color, coloring):
                coloring[vertex] = color

                if solve():
                    return True

                # Backtrack
                del coloring[vertex]

        return False

    if solve():
        return coloring

    return None
