// Renders the files for AI agents (a Markdown copy of every page, llms.txt, llms-full.txt,
// sitemap.xml and robots.txt) into src/lib/generated/agents.json, and the ⌘K search index
// into src/lib/generated/search.json; the built server serves both as is. Pages are
// server-rendered through Vite, the same way the dev server does.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { createServer } from "vite";
import type { AgentFile } from "../src/lib/agents";
import type { SearchEntry } from "../src/lib/search/match";

const root = resolve(import.meta.dir, "..");
const out = resolve(root, "src/lib/generated/agents.json");
const searchOut = resolve(root, "src/lib/generated/search.json");

const server = await createServer({
  root,
  configFile: resolve(root, "vite.config.ts"),
  appType: "custom",
  logLevel: "warn",
  server: { middlewareMode: true, hmr: false, ws: false },
});
try {
  const routes = (await server.ssrLoadModule("/src/routes/index.ts")) as {
    renderAgentFiles(): Promise<Record<string, AgentFile>>;
    renderSearchIndex(): Promise<SearchEntry[]>;
  };
  const files = await routes.renderAgentFiles();
  const json = JSON.stringify(files);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, json);
  console.log(`${Object.keys(files).length} agent files, ${(json.length / 1024).toFixed(0)} KB → ${relative(root, out)}`);
  const entries = await routes.renderSearchIndex();
  const search = JSON.stringify(entries);
  writeFileSync(searchOut, search);
  console.log(`${entries.length} search entries, ${(search.length / 1024).toFixed(0)} KB → ${relative(root, searchOut)}`);
} finally {
  await server.close();
}
