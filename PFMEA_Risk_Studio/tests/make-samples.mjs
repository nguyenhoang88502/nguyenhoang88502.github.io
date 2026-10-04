// Writes the synthetic fixtures to ../../tmp/ (git-ignored) for manual testing
// in the browser: node tests/make-samples.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { buildXlsx, hdcvSpec, ningboSpec, cpSpec } from "./fixtures.mjs";

const out = new URL("../../tmp/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, spec] of [["synthetic_hdcv.xlsx", hdcvSpec()], ["synthetic_ningbo.xlsx", ningboSpec()], ["synthetic_cp.xlsx", cpSpec()]]) {
  writeFileSync(new URL(name, out), await buildXlsx(spec));
  console.log("wrote", name);
}
