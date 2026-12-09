# User interface and visualization


The three rescue modes share the illustrated city map, disaster definitions and road-cost model. Search replay, route drawing, mission metrics and ambulance animation are tied to computed results.

| File | Purpose |
|---|---|
| `index.html`, `js/main.js` | Single-Stop interface and search replay |
| `multistop.html`, `js/multistop.js` | Multi-Stop mission selection and optimization replay |
| `dynamic.html`, `js/dynamic.js` | Live road disruption, recovery and ambulance continuation |
| `js/dstar_lite.js` | Incremental D* Lite planner |
| `js/renderer.js` | Shared city and route rendering |
| `js/scenarios.js`, `js/weights.js` | Disaster scenarios and road costs |
| `js/insights.js` | Route analysis and metrics |
| `css/` | Interface styling |

The Python routing interface is provided by `integration/api_client.js`. D* Lite is implemented separately in JavaScript. Launch and testing instructions are in the [main README](../README.md).
