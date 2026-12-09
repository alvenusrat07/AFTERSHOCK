# Multi-Stop Rescue

**Source:** `optimizer.py`, `server.py`, `launch_final.py`

## Mission model

The mission contains one base and 3–7 distinct stops. The directed cost matrix and road paths are computed by A* using the shared weighted grid. Every scheduled stop is serviced, and the vehicle returns to the base. An unreachable leg prevents optimization and dispatch. Passing a location en route is distinct from servicing it in the scheduled tour order.

## Optimization methods

- **SA:** Random feasible permutations, swap proposals, Metropolis acceptance and geometric cooling. The best observed candidate is retained.
- **Simulated QA:** Ideal closed-system Schrödinger evolution under H(s) = (1 − s)H_driver + sH_cost. The driver consists of position-swap operators; the diagonal cost Hamiltonian is constructed from the directed route matrix. A uniform feasible-permutation state is evolved with symmetric second-order operator splitting, then sampled. Integration error depends on the slice count.
- **Hybrid QA + SA:** Samples from the evolved state initialize classical annealing refinement. Reported hybrid time includes quantum simulation setup, evolution, sampling and refinement.

The optional comparison includes a greedy-seeded SA control. No separate exact tour optimizer is run. The default experiment uses 5 stops, 30 classical moves, 128 samples/restarts, 200 integration slices, duration 40 model units and seed 42. The interface permits parameter changes.

## Interface and measurements

Launch the application with the root `run_windows.bat` and open <http://127.0.0.1:8780/>. Select Multi-Stop, choose locations and an optimizer, then run the rescue tour. The interface replays the shared classical road searches and recorded optimizer history before drawing the route and dispatching the ambulance. Pause, resume, skip, road editing, route inspection, comparison, benchmark and JSON export are available.

NumPy is optional. The standard-library engine implements the same evolution scheme; sampling may differ between engines. The optional benchmark varies the stop count and measures trace-disabled optimizer runs (one warm-up and three measured runs per size, capped at 32 samples and 100 slices).

## Experimental scope

Best observed cost, mean cost, worst cost, relative mean savings and execution time are distinct metrics. The frequency of matching a method's own best result is not a global-optimality success rate. Equal sample counts are not equal computational budgets. The explicit permutation basis requires factorial classical setup and memory. For n stops and S slices, swap-index storage is O(n! n²) and evolution work is O(S n! n²), excluding basis setup and sampling. Classical refinement adds O(RKn) proposal/scoring work for R restarts of K moves. Pairwise A* work is shared preprocessing.

No quantum hardware or quantum speedup is claimed. The quantum simulation uses standard-library permutation and indexing helpers, with optional NumPy acceleration. The four core routing modules remain separate.

The project test suite covers tour validity, unreachable missions, reproducibility, state normalization, fallback execution and trace integrity. See the [main README](../README.md) for test commands.
