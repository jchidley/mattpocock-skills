import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { extname } from "node:path";

const checkedExtensions = new Set([".js", ".json", ".md", ".mjs", ".ts"]);
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter((file) => file && existsSync(file) && checkedExtensions.has(extname(file)));

const violations = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    if (line.includes("\u2014")) violations.push(`${file}:${index + 1}:${line}`);
  }
}

if (violations.length > 0) {
  console.error("Em dashes are not allowed in repository prose or code comments:");
  console.error(violations.join("\n"));
  process.exit(1);
}

console.log(`Checked ${files.length} tracked prose and source files: no em dashes found.`);
