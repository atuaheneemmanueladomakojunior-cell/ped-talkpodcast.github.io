import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const cspConfig = JSON.parse(readFileSync("vercel.json", "utf8"));
const headers = cspConfig.headers.find((entry) => entry.source === "/(.*)")?.headers ?? [];
const csp = headers.find((entry) => entry.key === "Content-Security-Policy")?.value ?? "";
assert.ok(csp, "Enforced Content-Security-Policy header must exist");
assert.ok(!headers.some((entry) => entry.key === "Content-Security-Policy-Report-Only"), "Report-only CSP must not remain");

const scriptSrc = csp.split(";").map((part) => part.trim()).find((part) => part.startsWith("script-src ")) ?? "";
assert.ok(scriptSrc, "script-src directive must exist");
assert.ok(!scriptSrc.includes("'unsafe-inline'"), "script-src must not allow unsafe-inline");

const allowedHashes = new Set([...scriptSrc.matchAll(/'sha256-([^']+)'/g)].map((match) => "sha256-" + match[1]));
const inlineScripts = [];
for (const file of ["index.html", "app/index.html"]) {
  const html = readFileSync(file, "utf8");
  for (const match of html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)) {
    if (!/\\bsrc\\s*=/.test(match[1])) inlineScripts.push({ file, hash: "sha256-" + createHash("sha256").update(match[2], "utf8").digest("base64") });
  }
}
const missingHashes = inlineScripts.filter((item) => !allowedHashes.has(item.hash));
assert.equal(missingHashes.length, 0, "Every inline script must have an exact CSP SHA-256 hash: " + JSON.stringify(missingHashes));
console.log("PASS: " + inlineScripts.length + " inline scripts match the enforced CSP.");

const episodeSource = readFileSync("app/episode-detail.js", "utf8");
assert.ok(episodeSource.includes("const allowedTags = new Set("), "Podcast HTML must use an element allowlist");
assert.ok(episodeSource.includes("['https:', 'http:', 'mailto:'].includes(url.protocol)"), "Podcast links must use safe protocols");
assert.ok(!/setAttribute\\(\\s*attr\\.name/.test(episodeSource), "Sanitizer must not copy arbitrary attributes");
console.log("PASS: podcast description sanitizer retains strict element and URL allowlists.");

const sw = readFileSync("service-worker.js", "utf8");
assert.ok(sw.includes("app/streak-recorder.js?v=1"), "Streak recorder must be in the service-worker precache");
console.log("PASS: streak recorder is included in the service-worker precache.");

const appHtml = readFileSync("app/index.html", "utf8");
const oneSignalTag = appHtml.match(/<script\\b[^>]*src=["']https:\\/\\/cdn\\.onesignal\\.com\\/sdks\\/web\\/v16\\/OneSignalSDK\\.page\\.js["'][^>]*>/i)?.[0] ?? "";
assert.ok(oneSignalTag, "Expected pinned OneSignal v16 page SDK URL.");
assert.ok(/crossorigin=["']anonymous["']/i.test(oneSignalTag), "OneSignal page SDK should use anonymous CORS.");
assert.ok(/referrerpolicy=["']no-referrer["']/i.test(oneSignalTag), "OneSignal page SDK should not receive referrer details.");
console.log("PASS: OneSignal page SDK is version-scoped and uses anonymous CORS/no-referrer.");
console.log("NOTE: OneSignal SDK is a mutable vendor CDN resource; SRI is intentionally not fabricated. Service-worker importScripts cannot carry an HTML integrity attribute.");
