# AFTERSHOCK

**Disaster Response and Adaptive Rescue Optimization**  
Academic software project · Interactive algorithm research and visualization

## 1. Project overview

AFTERSHOCK is an interactive disaster-response routing simulator built around a shared 500 × 500 grid of Evergreen City. The project examines how road damage, congestion, disconnected districts and changes during a rescue mission affect route planning. The simulator supports three rescue modes: Single-Stop Rescue, Live Replanning and Multi-Stop Rescue.

## 2. Interactive preview

The application visualizes the same city under different rescue conditions. Screenshots below are from prior development runs of the simulator; the first and third predate the addition of the Live Replanning navigation tab.

![Single-stop rescue](docs/images/single-stop.png)

![Mid-mission replanning](docs/images/live-replanning.png)

![Multi-stop hybrid optimization](docs/images/multi-stop.png)

## 3. Grid model and disaster scenarios

Each passable grid cell is a vertex, and movement is restricted to its four orthogonal neighbors. Moving into a cell incurs its entry weight. Zero indicates an impassable cell; the initial cell is excluded from route cost. Route steps count movements rather than weighted cost.

| Scenario | Road-network condition |
|---|---|
| Normal | All original crossings are open; baseline road costs. |
| Earthquake | Selected road cells are blocked. |
| Bridge Failure | Two river crossings are closed. |
| Flood | Flooded roads have increased entry weights and a crossing is closed. |
| Isolation | All four river crossings are closed; a cross-river mission may be unreachable. |

Road weights are synthetic model costs, not measured travel times or physical distances.

## 4. Rescue modes

### Single-Stop Rescue

Choose a start and destination, select an algorithm and run the route search. The interface replays recorded search events, highlights the reconstructed route and animates the ambulance along it. Road inspection, road editing, before/after disaster comparison and exact route-cost breakdown are available.

| Algorithm | Objective and implementation | Source |
|---|---|---|
| BFS | Fewest movements; custom FIFO queue and visited mask | [bfs.py](algorithms/bfs/bfs.py) |
| Dijkstra | Minimum weighted cost; custom binary min-heap | [dijkstra.py](algorithms/dijkstra/dijkstra.py) |
| Bellman–Ford | Minimum weighted cost; queue-optimized repeated relaxation | [bellman_ford.py](algorithms/bellman_ford/bellman_ford.py) |
| A* | Minimum weighted cost; binary heap ordered by g + h, with Manhattan heuristic | [astar.py](algorithms/astar/astar.py) |

The four core routing modules implement their own queues or heaps. They do not use `heapq`, built-in sorting or dictionary/set-based main search state. The integrated grid uses positive traversable costs; the Bellman–Ford module does not implement negative-cycle detection.

### Live Replanning — D* Lite

The ambulance initially follows a planned route. A road or bridge can close while the vehicle is moving. D* Lite retains its `g`, `rhs` and priority-queue state, updates affected vertices and computes a route from the current vehicle position. The traveled segment and its accumulated cost are preserved. If no route remains, the ambulance stops and waits until a valid route becomes available.

Select **Live Replanning**, then **Plan & Dispatch**. The automatic collapse option is enabled by default. Manual controls allow road closure ahead, closure of remaining bridges, map-based blocking and repair of the last live closure.

The implementation is in [dstar_lite.js](frontend/js/dstar_lite.js), with the mode interface in [dynamic.js](frontend/js/dynamic.js). A fresh A* result is used as a separate correctness reference, not as the replanning mechanism.

### Multi-Stop Rescue — tour optimization

Choose a base and 3–7 distinct rescue stops. The objective is to visit the scheduled stops and return to the base with low total weighted route cost. A* computes the directed pairwise road-path matrix shared by the three tour optimizers.

| Optimizer | Approach |
|---|---|
| Classical Simulated Annealing (SA) | Random initial tours, swap proposals, Metropolis acceptance and cooling. |
| Quantum Annealing (QA) | Classical simulation of ideal closed-system quantum evolution on the feasible permutation basis, followed by sampling. |
| Hybrid QA + SA | Quantum-sampled candidate tours refined by classical simulated annealing. |

The selected optimizer runs independently. The optional comparison includes greedy-initialized SA as a classical control. A* is the shared road-path calculator, not a separate tour optimizer. The mode does not run a separate brute-force tour solver.

The implementation is in [optimizer.py](optimization/optimizer.py). Recorded road exploration, optimization histories, quantum energy checkpoints, candidate tours and ambulance dispatch are available in the interface. See the [Multi-Stop documentation](optimization/README.md) for parameters and experimental details.

## 5. Run the application

**Requirements:** Python 3.10 or newer and a modern browser. NumPy is optional; the standard-library simulation engine works without it. Node.js is needed only for the optional JavaScript test suites.

1. Clone this repository or extract its ZIP, retaining the directory structure.
2. Install Python if necessary and enable its PATH option.
3. Close older AFTERSHOCK server windows and open the extracted project folder.
4. Double-click `run_windows.bat`, or run it from Command Prompt.
5. Open <http://127.0.0.1:8780/> if the browser does not open automatically. Keep the terminal running while using the simulator.

The three modes are available through the navigation bar. Direct access to Live Replanning is available at <http://127.0.0.1:8780/dynamic.html>. The build endpoint, <http://127.0.0.1:8780/api/build>, identifies the application as `live-replanning-final-r2`.

On Linux or macOS, run `python3 optimization/launch_final.py` from the repository root.

For optional NumPy acceleration, run `install_multistop_windows.bat`. No external account, cloud service or quantum device is needed.

## 6. Complexity

Let N = width × height, V = passable vertices, E = directed edges, H = heap size and L = reconstructed path length. The following bounds exclude the optional recorded search trace.

| Core algorithm | Main operation costs | Implementation time | Auxiliary space |
|---|---|---|---|
| BFS | Enqueue amortized O(1); dequeue and visited check O(1) | O(N + V + E) | O(N + V) |
| Dijkstra | Heap insert/extract O(log H); relaxation check O(1) | O(N + (V + E) log V) | O(N + E) |
| Bellman–Ford | Queue insertion amortized O(1); removal and relaxation check O(1) | O(N + VE), worst case | O(N + V) |
| A* | Manhattan heuristic O(1); heap insert/extract O(log H); relaxation check O(1) | O(N + (V + E) log V) | O(N + E) |

The N term accounts for full-grid arrays; reconstruction takes O(L) time and recorded processing events require additional memory. The heap bounds apply to the bounded-degree grid and account for duplicate heap entries.

D* Lite uses constant-time key calculation and bounded-degree neighbor scans, with logarithmic heap insertion/removal of a heap entry. Lazy stale-entry removal may require multiple pops. Total replanning work depends on the affected and reprocessed states; a smaller repair is not guaranteed for every road change.

For n rescue stops, R restarts and K proposals per restart, classical SA uses O(RKn) proposal/scoring work, in addition to initialization. For the explicit simulated QA basis, n! states are represented, with O(n! n²) swap-index storage and O(S n! n²) evolution work for S integration slices, in addition to basis construction and sampling. Hybrid annealing adds the classical refinement cost. Pairwise road-path computation is shared preprocessing and is separate from the optimizer cost.

## 7. Correctness and testing

Run the Python integration and module test suite from the project folder:

```cmd
run_tests_windows.bat
```

Individual commands:

```text
python -m unittest discover -s tests -v
python algorithms/astar/astar.py
python tools/check_frozen.py
```

With Node.js installed, run the following JavaScript suites:

```text
node tests/check_master_map.mjs
node tests/check_insights.mjs
node tests/check_weights.mjs
node tests/check_dstar_lite.mjs
```

The integrated package passed 24 Python unit tests, 15 A* standalone checks, all four JavaScript suites and the three frozen-interface checksum checks. The D* Lite suite includes 1,980 randomized reference checks as well as city-specific closure, isolation and repair cases.

The tests cover valid routes, blocked and unreachable destinations, coincident endpoints, weighted-cost agreement, trace integrity, the five city fixtures, Multi-Stop tour validity and quantum numerical consistency. The A* update preserves the shared function signature and result format. For a small empirical check, use the application benchmark across grid sizes; report algorithm computation time separately from visual playback. Multi-Stop benchmarks vary the number of rescue stops instead.

## 8. Experimental scope and limitations

- The Single-Stop modules implement the core routing algorithms; Live Replanning and Multi-Stop are additional experiments. The extensions use JavaScript Map/Set and Python standard-library helpers, with optional NumPy numerical acceleration for simulated QA; they are not represented as restricted-data-structure implementations of the four core algorithms.
- QA is a numerical simulation, not execution on a quantum processor. Its explicit permutation basis has factorial classical preprocessing and memory requirements. Hybrid initialization may improve observed tour quality under particular settings, but neither global optimality nor quantum hardware speedup is established. Equal sample counts do not imply equal computational effort.
- Processing events, unique processed cells, weighted route cost and runtime are different metrics. Bellman–Ford can process a vertex repeatedly. A* and D* Lite do not necessarily run faster than other approaches. Backend computation times exclude visual replay; D* Lite and Python timing scopes differ.
- The simulator represents a simplified emergency road network, not an operational dispatch or safety system.

## 9. Source organization

```text
algorithms/
  bfs/                      Breadth-first search
  dijkstra/                 Weighted shortest-path search
  bellman_ford/             Queue-optimized relaxation
  astar/                    Heuristic search and standalone tests
integration/                Shared routing contract and HTTP adapter
frontend/                   Three rescue interfaces, map and D* Lite
optimization/               Tour optimizers and application launcher
docs/images/                Simulator screenshots
tests/                      Automated tests and city fixtures
tools/                      Interface checksum verification
run_windows.bat             Windows application launcher
run_tests_windows.bat       Windows test launcher
```

The portfolio layout uses algorithm-based paths. The shared routing contract is unchanged; integrity hashes are refreshed for this layout. Benchmark results in the repository are historical measurements, not newly measured performance.