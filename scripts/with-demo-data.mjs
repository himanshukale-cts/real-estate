// Runs a command with ALLOW_DEMO_DATA=true.
//
// Phase 1 screens read sample data from src/demo. That module throws unless
// ALLOW_DEMO_DATA is "true", so a plain `npm run build` (the production build)
// fails loudly instead of silently shipping sample data. Use the
// `*:prototype` scripts (and `npm run dev`) to opt in explicitly.
import { spawnSync } from "node:child_process";

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("Usage: node scripts/with-demo-data.mjs <command> [...args]");
  process.exit(1);
}

const result = spawnSync(command, args, {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, ALLOW_DEMO_DATA: "true" },
});

process.exit(result.status ?? 1);
