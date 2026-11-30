#!/usr/bin/env node
// Create the gitignored parameter files from their committed .example files.
// With --fill, copy the endpoint values listed in docs/FEEDS.md into them.
// Never overwrites an existing file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const fill = process.argv.includes("--fill");
const values = {};
if (fill) {
  for (const line of readFileSync("docs/FEEDS.md", "utf8").split("\n")) {
    const m = line.match(/^\|\s*`([A-Z0-9_]+)`\s*\|\s*(\S+)\s*\|/);
    if (m) values[m[1]] = m[2];
  }
}

function create(target, example, transform) {
  if (existsSync(target)) {
    console.log(`kept existing ${target}`);
    return;
  }
  writeFileSync(target, transform(readFileSync(example, "utf8")), { mode: 0o600 });
  console.log(`created ${target} from ${example}${fill ? " (filled from docs/FEEDS.md)" : ""}`);
}

create(".dev.vars", ".dev.vars.example", (s) =>
  s.replace(/^([A-Z0-9_]+)=$/gm, (all, k) => (values[k] ? `${k}=${values[k]}` : all)),
);
create("wrangler.jsonc", "wrangler.jsonc.example", (s) =>
  s.replace(/"([A-Z0-9_]+)": "<[^>]+>"/g, (all, k) => (values[k] ? `"${k}": ${JSON.stringify(values[k])}` : all)),
);
if (!fill) console.log("Fill the feed values from docs/FEEDS.md, or rerun after deleting the files with: npm run setup -- --fill");
console.log("wrangler.jsonc still needs your KV namespace id before a real deploy (see README).");

// wrangler dev needs the assets directory to exist even before the first Vite build.
mkdirSync("dist", { recursive: true });
