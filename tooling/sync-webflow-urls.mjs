import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readmePath = resolve(root, "README.md");
const start = "<!-- cdn-sync -->";
const end = "<!-- /cdn-sync -->";

function git(args) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function repoFromOrigin(url) {
  const match = url.match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/);
  if (!match) {
    throw new Error(`Origin is not a GitHub remote: ${url}`);
  }
  return { owner: match[1], repo: match[2] };
}

function currentVersion() {
  try {
    const tag = git(["describe", "--tags", "--exact-match", "HEAD"]);
    if (tag) return { ref: tag, kind: "tag" };
  } catch {
    // HEAD is not a tag. Fall through to the newest tag, then the commit.
  }

  try {
    const tag = git(["describe", "--tags", "--abbrev=0"]);
    if (tag) return { ref: tag, kind: "tag" };
  } catch {
    // No tags in the repo yet.
  }

  return { ref: git(["rev-parse", "HEAD"]), kind: "commit" };
}

const { owner, repo } = repoFromOrigin(git(["remote", "get-url", "origin"]));
const { ref, kind } = currentVersion();
const prefix = `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${ref}/scripts/`;

const readme = readFileSync(readmePath, "utf8");
const startAt = readme.indexOf(start);
const endAt = readme.indexOf(end);
if (startAt === -1 || endAt === -1 || endAt < startAt) {
  throw new Error("README is missing the <!-- cdn-sync --> block.");
}

const before = readme.slice(0, startAt + start.length);
const block = readme.slice(startAt + start.length, endAt);
const after = readme.slice(endAt);

const note =
  kind === "tag"
    ? `Latest ref: \`${ref}\` on \`${owner}/${repo}\` (tag on HEAD).`
    : `Latest ref: \`${ref}\` on \`${owner}/${repo}\` (commit; tag a release before production).`;

const nextBlock = block
  .replace(/Latest ref:.*$/m, note)
  .replace(
    /https:\/\/cdn\.jsdelivr\.net\/gh\/[^/]+\/[^@]+@[^/]+\/scripts\//g,
    prefix,
  );

const next = `${before}${nextBlock}${after}`;
if (next === readme) {
  console.log(`${owner}/${repo}@${ref} already filled.`);
} else {
  writeFileSync(readmePath, next);
  console.log(`Filled README with ${owner}/${repo}@${ref}.`);
}
