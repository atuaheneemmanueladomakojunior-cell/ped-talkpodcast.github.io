import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const candidates = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
let browser;
for (const candidate of candidates) {
  const found = spawnSync("which", [candidate], { encoding: "utf8" });
  if (found.status === 0 && found.stdout.trim()) { browser = found.stdout.trim(); break; }
}
assert.ok(browser, "A Chromium/Chrome binary is required for the isolated browser simulation.");

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const file = resolve(root, "." + decodeURIComponent(pathname));
    assert.ok(file === root || file.startsWith(root + sep), "Invalid test path");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("not found");
  }
});
await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const port = server.address().port;
try {
  const run = spawnSync(browser, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    "--no-first-run", "--no-default-browser-check", "--virtual-time-budget=2500",
    "--dump-dom", "http://127.0.0.1:" + port + "/security-tests/simulation.html"
  ], { encoding: "utf8", timeout: 20000, maxBuffer: 2 * 1024 * 1024 });
  assert.equal(run.status, 0, "Headless browser failed: " + (run.stderr || run.error || "unknown error"));
  assert.match(run.stdout, /data-test-status="pass"/, "Browser simulation failed; browser=" + browser + "; status=" + run.status + "; stderr=" + (run.stderr || "") + "; stdout=" + (run.stdout || "" ).slice(-1800));
  console.log("PASS: browser simulation neutralized injection canaries, cleaned only synthetic storage/cache markers, and mocked the network.");
} finally {
  await new Promise((resolveClose) => server.close(resolveClose));
}
