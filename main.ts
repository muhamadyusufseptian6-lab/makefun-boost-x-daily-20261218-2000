// Boost-X Daily 18 Dec 2026 entry program.
// Validates POSTS.json (1-4 distinct X status URLs, one account) and
// copies it byte-for-byte into the output directory.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const raw = readFileSync(join(botDir, "POSTS.json"));
const data: unknown = JSON.parse(raw.toString("utf8"));

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

if (typeof data !== "object" || data === null || !("posts" in data)) {
  fail('expected an object like {"posts": ["https://x.com/<handle>/status/<id>"]}');
}
const posts = (data as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail("posts must be a list of 1 to 4 addresses");
}

const pattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;
const seenIds = new Set<string>();
let handle: string | null = null;
for (const item of posts) {
  if (typeof item !== "string") fail("every post address must be a string");
  const match = pattern.exec(item);
  if (!match) fail(`not an X status address: ${item}`);
  const [, account, id] = match;
  if (/^0+$/.test(id)) fail("placeholder post id — replace POSTS.json with the live quote addresses");
  if (handle === null) handle = account.toLowerCase();
  if (account.toLowerCase() !== handle) fail("all posts must come from one X account");
  if (seenIds.has(id)) fail(`post ${id} is listed twice`);
  seenIds.add(id);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw);
console.log(`ok: ${posts.length} post(s) from @${handle} copied to ${join(outDir, "POSTS.json")}`);
