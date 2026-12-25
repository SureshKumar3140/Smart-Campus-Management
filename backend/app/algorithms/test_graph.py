
from graph import Graph

graph = Graph()

# Add timetable sessions
graph.add_vertex("S1")
graph.add_vertex("S2")
graph.add_vertex("S3")
graph.add_vertex("S4")

# Add scheduling conflicts
graph.add_edge("S1", "S2")
graph.add_edge("S1", "S3")

# Display graph
print("Graph:")
graph.display()

print("\nTotal vertices:", graph.vertex_count())
print("Total edges:", graph.edge_count())

print("\nNeighbors of S1:", graph.get_neighbors("S1"))
print("Degree of S1:", graph.get_degree("S1"))

print("\nS1 and S2 conflict:", graph.has_edge("S1", "S2"))
print("S1 and S4 conflict:", graph.has_edge("S1", "S4"))
