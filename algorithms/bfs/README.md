# Breadth-First Search (BFS)

**Source:** `bfs.py`

## Implementation

The module uses a custom circular FIFO queue, marks a cell as seen when enqueued and records predecessors. It minimizes the number of movements, not weighted route cost.

Enqueue takes amortized O(1); dequeue and visited checks take O(1). Including full-grid arrays, time is O(N + V + E) and auxiliary space is O(N + V). N is the total number of grid cells, V the passable vertices and E the directed edges. Optional trace storage is additional.

The module follows the shared `search(cost, width, height, start, goal, collect_trace=True)` interface and returns the predecessor array, operation counters and recorded processing order. Endpoint validation and path reconstruction are also performed by the integration layer.

## Tests

Run `python bfs.py` in this directory or double-click `run_my_tests_windows.bat`. The standalone checks include a valid path, coincident endpoints and an unreachable destination. The full project tests are available from the [main README](../../README.md).
