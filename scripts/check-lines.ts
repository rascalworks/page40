/**
 * Verify that no generated row on any page or subpage is wider than 40 cells.
 *   npm run check:lines              -> seed catalogue (offline)
 *   npm run check:lines -- --live    -> real feeds, endpoints read from .dev.vars
 *   npm run check:lines -- --file x  -> a saved bundle JSON (e.g. from /api/bundle)
 *   add --print to dump every page as text
 */
import { existsSync, readFileSync } from "node:fs";
import type { Bundle } from "../src/shared/types";
import { buildSeedBundle } from "../src/worker/seed";
import { validateBundle } from "../src/worker/validate";
import { loadConfig } from "../src/worker/config";
import { collectInputs } from "../src/worker/feeds/collect";
import { buildCatalog } from "../src/worker/pages/catalog";
import type { Env } from "../src/worker/env";

function readDevVars(): Record<string, string> {
  if (!existsSync(".dev.vars")) throw new Error(".dev.vars not found: run npm run setup -- --fill");
  const out: Record<string, string> = {};
  for (const line of readFileSync(".dev.vars", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  let bundle: Bundle;
  let label: string;
  if (args.includes("--live")) {
    const env = readDevVars() as unknown as Env;
    const inputs = await collectInputs(loadConfig(env));
    bundle = buildCatalog(inputs, { builtAt: new Date().toISOString(), source: "live" });
    label = "live feeds";
    for (const h of inputs.health) console.log(`  feed ${h.ok ? "OK  " : "FAIL"} ${h.label.padEnd(22)} items=${h.items}${h.error ? " " + h.error : ""}`);
  } else if (args.includes("--file")) {
    const f = args[args.indexOf("--file") + 1];
    bundle = JSON.parse(readFileSync(f, "utf8")) as Bundle;
    label = f;
  } else {
    bundle = buildSeedBundle();
    label = "seed";
  }
  const v = validateBundle(bundle);
  if (args.includes("--print")) {
    for (const p of Object.values(bundle.pages).sort((a, b) => a.num - b.num)) {
      p.subpages.forEach((sp, i) => {
        console.log(`\n=== P${p.num} ${i + 1}/${p.subpages.length} ${p.title}`);
        for (let r = 0; r < 22; r++) console.log("|" + (sp.rows[r]?.s.map((s) => s.t).join("") ?? "").padEnd(40) + "|" + (sp.rows[r]?.dh ? " DH" : ""));
        console.log("  fastext: " + p.fastext.map((f) => `${f.label}=${f.page}`).join("  "));
      });
    }
  }
  console.log(
    `${label}: ${v.pages} pages, ${v.subpages} subpages, ${v.rows} rows checked, longest row ${v.longest} cells, ` +
      `${v.overlong.length} rows over 40, ${v.issues.length} other issues, ${(JSON.stringify(bundle).length / 1024).toFixed(1)} KB`,
  );
  for (const o of v.overlong.slice(0, 20)) console.log(`  OVER P${o.page}/${o.subpage} row ${o.row} (${o.length}): ${o.text}`);
  for (const i of v.issues.slice(0, 20)) console.log(`  ISSUE ${i}`);
  process.exit(v.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
