
from graph import Graph
from graph_coloring import dsatur_coloring

# Create graph
graph = Graph()

# Add timetable sessions
sessions = ["S1", "S2", "S3", "S4", "S5"]

for session in sessions:
    graph.add_vertex(session)

# Add conflicts
graph.add_edge("S1", "S2")
graph.add_edge("S1", "S3")
graph.add_edge("S2", "S3")
graph.add_edge("S2", "S4")
graph.add_edge("S3", "S5")
graph.add_edge("S4", "S5")

# Available timetable slots (example colors)
available_slots = [
    "Monday-Period-1",
    "Monday-Period-2",
    "Tuesday-Period-1"
]

# Run DSATUR
result = dsatur_coloring(graph, available_slots)

print("DSATUR Graph Coloring Result")
print("----------------------------")

if result is None:
    print("No valid coloring found.")
else:
    for session, slot in result.items():
        print(f"{session} -> {slot}")

    print("\nTotal sessions:", len(result))
    print("Total available slots:", len(available_slots))
