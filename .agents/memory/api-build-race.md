---
name: API build race
description: Concurrent API workflow and E2E startup can race over the shared build output.
---

Avoid starting the API artifact workflow and the E2E Playwright web server at the same time when both invoke the API build.

**Why:** Both builds remove and recreate the same API `dist` directory. One process can delete the bundle after the other finishes building but before it starts, leaving the API workflow failed and browser API requests returning 502.

**How to apply:** Before diagnosing gateway or auth failures, check whether the API workflow failed with a missing built entrypoint during an E2E startup. Restart the API after the competing E2E process has stopped, or isolate/serialize the build outputs when changing the workflow design.