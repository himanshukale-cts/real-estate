import "server-only";

/**
 * Phase 1 sample data must never reach a production build by accident.
 * Importing anything from src/demo runs this check; `npm run build` (without
 * the `:prototype` suffix) therefore fails until real data sources replace it.
 */
if (process.env.ALLOW_DEMO_DATA !== "true") {
  throw new Error(
    "Sample (demo) data is disabled. Phase 1 prototype screens use src/demo; " +
      "run `npm run dev` or `npm run build:prototype`, or replace the demo source with live data.",
  );
}

/**
 * Fixed "current time" for sample data so prototype screens render
 * deterministically (and prerender cleanly). Live features use the real clock.
 */
export const DEMO_NOW = new Date("2026-12-17T06:30:00Z");
