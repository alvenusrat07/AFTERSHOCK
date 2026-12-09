# Shared routing integration

- `integration.py`: Python HTTP server, module loader, shared input validation, result/path reconstruction, and API contract.
- `api_client.js`: fixed frontend-to-Python bridge. Browser calls this module; it never implements an algorithm.
- Input: POST `/api/solve` with `contract: "aftershock-grid-v1"`, `width`, `height`, `start`, `goal`, `algorithm`, `trace`, and `roads:[[index,positive_weight],...]`.
- Each algorithm must implement the **same** `search(cost, width, height, start, goal, collect_trace=True)` function.
- Each algorithm returns a dictionary with `parent`, `expanded`, `edges_checked`, `relaxations`, `visits`.
- The dispatcher reconstructs and validates a four-neighbor route and returns `status`, `path`, `steps`, `cost`, `expanded`, `relaxations`, `edgesChecked`, `runtimeMs`, `visitOrder`, `timeComplexity`, `spaceComplexity`.
- `runtimeMs` measures only the Python algorithm call; frontend search replay, HTTP and rendering are excluded.

The versioned routing interface separates algorithm modules from the user interface. Changes should preserve the existing contract or use a new version.

### Frozen-file verification

Run `python tools/check_frozen.py` from the root. It compares SHA-256 hashes to `FROZEN_SHA256.json`. This **detects** changes; it cannot prevent malicious edits. The hashes describe the current repository layout.
