# Bellman–Ford

**Source:** `bellman_ford.py`

## Implementation

The queue-optimized label-correcting search uses a custom circular FIFO work queue and an in-queue mask. Improved distances may cause a vertex to be processed again. The search runs until the queue is empty. The simulator uses positive traversable weights; negative-cycle detection is not implemented.

Queue insertion takes amortized O(1); removal and relaxation checks take O(1). Including full-grid arrays, worst-case time is O(N + VE) and auxiliary space is O(N + V). N is the total number of grid cells, V the passable vertices and E the directed edges. Optional trace storage is additional.

The module follows the shared `search(cost, width, height, start, goal, collect_trace=True)` interface and returns the predecessor array, operation counters and recorded processing order. Endpoint validation and path reconstruction are also performed by the integration layer.

## Tests

Run `python bellman_ford.py` in this directory or double-click `run_my_tests_windows.bat`. The standalone checks include a valid path, coincident endpoints and an unreachable destination. The full project tests are available from the [main README](../../README.md).
