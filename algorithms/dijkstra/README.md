# Dijkstra

**Source:** `dijkstra.py`

## Implementation

The module minimizes total positive entry cost using a handwritten binary min-heap, distance relaxation, predecessor tracking and stale-entry rejection. Search stops when the destination is extracted and settled.

Heap insertion and extraction take O(log H), with H the current heap size. Relaxation checks take O(1). Including full-grid arrays, time is O(N + (V + E) log V) and auxiliary space is O(N + E). N is the total number of grid cells, V the passable vertices and E the directed edges. Optional trace storage is additional.

The module follows the shared `search(cost, width, height, start, goal, collect_trace=True)` interface and returns the predecessor array, operation counters and recorded processing order. Endpoint validation and path reconstruction are also performed by the integration layer.

## Tests

Run `python dijkstra.py` in this directory or double-click `run_my_tests_windows.bat`. The standalone checks include a valid path, coincident endpoints and an unreachable destination. The full project tests are available from the [main README](../../README.md).
