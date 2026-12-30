import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

/** Removes artifacts of previous runs and recreates the report folders (all inside test-results/). */
export default function globalSetup(): void {
  const root = join(process.cwd(), "test-results");
  for (const dir of ["screenshots", "exports", "studio"]) {
    const full = join(root, dir);
    rmSync(full, { recursive: true, force: true });
    mkdirSync(full, { recursive: true });
  }
}
