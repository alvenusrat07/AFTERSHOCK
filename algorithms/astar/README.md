# A* Search

**Source:** `astar.py`

## Implementation

A* minimizes weighted route cost by ordering a custom binary min-heap by `f = g + h`, where `g` is accumulated cost and `h` is Manhattan distance to the destination. Every passable entry weight is at least one, making this heuristic admissible and consistent for the four-neighbor grid. The search stops when the goal is extracted. Equal keys are resolved by insertion order.

The module validates blocked and out-of-range endpoints before searching. Coincident valid endpoints return a zero-movement result with one processing event. The core search, heap, tie-breaking and shared `search(cost, width, height, start, goal, collect_trace=True)` contract are retained.

Heuristic and relaxation checks take O(1); heap insertion and extraction take O(log H). Including full-grid arrays, time is O(N + (V + E) log V) and auxiliary space is O(N + E), excluding optional trace storage. N denotes total grid cells, V passable vertices, E directed edges and H heap size.

## Standalone tests

Run `python astar.py` in this directory, or double-click `run_my_tests_windows.bat`. The module includes 15 independent checks:

| Coverage | Checks |
|---|---|
| 4 × 7 teaching grid | Path cost, operation counts, trace integrity |
| Open grid | Manhattan-distance path cost |
| Endpoint and reachability cases | Same endpoint, unreachable, blocked goal, blocked start, out-of-range endpoints |
| High-cost corridor | Weighted detour |
| Trace and repeatability | Trace disabled, deterministic ties, input preservation |
| Heuristic consistency | 50 random weighted grids |
| Reference agreement | 300 random weighted grids with walls |

All 15 checks passed. The reference test uses an independently implemented edge-relaxation solver inside the standalone test code. See the [main README](../../README.md) for project-wide validation.
