import "server-only";
/**
 * PHASE 1: returns the fixed sample-data reference time so prototype screens
 * are deterministic. Phase 4 switches to the real clock (behind `connection()`
 * where needed) — authoritative time checks always happen in the database.
 */
import { DEMO_NOW } from "@/demo/guard";

export function currentTime(): Date {
  return DEMO_NOW;
}
