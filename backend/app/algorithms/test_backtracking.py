
from graph import Graph
from graph_coloring import dsatur_coloring

graph = Graph()

# Add vertices
for session in ["S1", "S2", "S3", "S4", "S5"]:
    graph.add_vertex(session)

# Add conflict edges
graph.add_edge("S1", "S2")
graph.add_edge("S1", "S3")
graph.add_edge("S2", "S4")
graph.add_edge("S3", "S4")
graph.add_edge("S4", "S5")

# Available timetable slots
colors = [
    "Monday-Period-1",
    "Monday-Period-2",
    "Tuesday-Period-1"
]

# Execute DSATUR with backtracking
result = dsatur_coloring(graph, colors)

print("DSATUR + Backtracking Result")
print("----------------------------")

if result:
    for session, slot in result.items():
        print(f"{session} -> {slot}")

    print("\nTotal sessions:", len(result))
    print("Total available slots:", len(colors))

    # Validate all graph edges
    valid = all(
        result[u] != result[v]
        for u, v in graph.get_edges()
    )

    print("Conflict validation:", "PASSED" if valid else "FAILED")
else:
    print("No valid timetable coloring found.")
