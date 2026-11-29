import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

type PostList = { posts: string[] };

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? process.cwd();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function loadPosts(): string[] {
  const raw = readFileSync(join(BOT_DIR, "POSTS.json"), "utf8");
  let parsed: PostList;
  try {
    parsed = JSON.parse(raw) as PostList;
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  const posts = parsed.posts;
  if (!Array.isArray(posts)) fail("POSTS.json must hold a posts list");
  if (posts.length < 1 || posts.length > 4) fail("posts list must name 1 to 4 posts");
  const ids = new Set<string>();
  let handle: string | null = null;
  for (const entry of posts) {
    if (typeof entry !== "string") fail("every post must be an address string");
    const match = entry.match(/status\/(\d+)/);
    if (!match) fail("post address has no status id: " + entry);
    if (ids.has(match[1])) fail("post listed twice: " + entry);
    ids.add(match[1]);
    const who = entry.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\//);
    if (who) {
      if (handle === null) handle = who[1].toLowerCase();
      else if (handle !== who[1].toLowerCase()) fail("posts come from different accounts");
    }
  }
  return posts;
}

function main(): void {
  const posts = loadPosts();
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, "POSTS.json"), JSON.stringify({ posts }, null, 2) + "\n");
  const summary = posts.map((p) => ({ url: p, id: p.match(/status\/(\d+)/)![1] }));
  writeFileSync(join(OUT_DIR, "entry.json"), JSON.stringify({ count: posts.length, posts: summary }, null, 2) + "\n");
  console.log("entry written: " + posts.length + " posts");
}

main();
