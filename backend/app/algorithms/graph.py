
from typing import Hashable


class Graph:
    """
    Undirected graph using an adjacency list.

    Each vertex represents a timetable session.
    An edge between two vertices means those sessions
    cannot occupy the same time slot.
    """

    def __init__(self):
        self.adjacency_list = {}

    def add_vertex(self, vertex: Hashable):
        """Add a vertex if it does not already exist."""
        if vertex not in self.adjacency_list:
            self.adjacency_list[vertex] = set()

    def add_edge(self, vertex1: Hashable, vertex2: Hashable):
        """Add an undirected edge between two vertices."""
        if vertex1 == vertex2:
            raise ValueError("A vertex cannot have an edge to itself.")

        self.add_vertex(vertex1)
        self.add_vertex(vertex2)

        self.adjacency_list[vertex1].add(vertex2)
        self.adjacency_list[vertex2].add(vertex1)

    def has_edge(self, vertex1: Hashable, vertex2: Hashable) -> bool:
        """Check whether two vertices are connected."""
        return (
            vertex1 in self.adjacency_list
            and vertex2 in self.adjacency_list[vertex1]
        )

    def get_neighbors(self, vertex: Hashable) -> set:
        """Return all neighboring vertices."""
        return self.adjacency_list.get(vertex, set()).copy()

    def get_degree(self, vertex: Hashable) -> int:
        """Return the number of neighbors of a vertex."""
        return len(self.adjacency_list.get(vertex, set()))

    def get_vertices(self) -> list:
        """Return all vertices."""
        return list(self.adjacency_list.keys())

    def get_edges(self) -> list:
        """Return each undirected edge only once."""
        edges = []

        for vertex in self.adjacency_list:
            for neighbor in self.adjacency_list[vertex]:
                if repr(vertex) < repr(neighbor):
                    edges.append((vertex, neighbor))

        return edges

    def vertex_count(self) -> int:
        return len(self.adjacency_list)

    def edge_count(self) -> int:
        return sum(
            len(neighbors)
            for neighbors in self.adjacency_list.values()
        ) // 2

    def display(self):
        """Display the adjacency list."""
        for vertex, neighbors in self.adjacency_list.items():
            print(f"{vertex} -> {sorted(neighbors, key=repr)}")
