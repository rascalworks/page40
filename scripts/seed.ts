/**
 * Seed generator: builds the demo catalogue from mock inputs (no network) and writes
 * seed/bundle.json. With --kv it also loads it into the LOCAL Wrangler KV used by `wrangler dev`.
 * `npm run dev` works without this: the Worker serves the same seed when KV is empty.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { buildSeedBundle } from "../src/worker/seed";
import { validateBundle } from "../src/worker/validate";
import { BUNDLE_KEY } from "../src/worker/store";

const bundle = buildSeedBundle();
const v = validateBundle(bundle);
if (!v.ok) {
  console.error("seed bundle failed validation", v.issues, v.overlong);
  process.exit(1);
}
mkdirSync("seed", { recursive: true });
const json = JSON.stringify(bundle);
writeFileSync("seed/bundle.json", json);
console.log(`seed/bundle.json: ${v.pages} pages, ${v.subpages} subpages, ${(json.length / 1024).toFixed(1)} KB, longest row ${v.longest}`);
if (process.argv.includes("--kv")) {
  execFileSync("npx", ["wrangler", "kv", "key", "put", BUNDLE_KEY, "--path", "seed/bundle.json", "--binding", "PAGE40_KV", "--local"], { stdio: "inherit" });
  console.log(`loaded into local KV under ${BUNDLE_KEY}`);
}
