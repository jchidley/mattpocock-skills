import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'skills/productivity/wait-what');
const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
assert(frontmatter, 'Skill frontmatter must exist');
assert.match(frontmatter[1], /^name: wait-what$/m);
assert.match(frontmatter[1], /^description: .+$/m);
assert.match(frontmatter[1], /^disable-model-invocation: true$/m);
assert.equal((frontmatter[1].match(/^disable-model-invocation:/gm) ?? []).length, 1);
assert.match(fs.readFileSync(path.join(dir, 'agents/openai.yaml'), 'utf8'), /^  allow_implicit_invocation: false$/m);

const targets = [...text.matchAll(/\]\((references\/[^)]+)\)/g)].map(match => match[1]);
assert(targets.length > 0, 'Supporting references must be linked');
for (const target of targets) {
  assert(fs.statSync(path.join(dir, target)).isFile(), `Missing reference: ${target}`);
}
const scenarios = fs.readFileSync(path.join(dir, 'references/regression-scenarios.md'), 'utf8');
assert.match(scenarios, /inspection|Inspection/);
assert.match(scenarios, /not passing live-evaluation results/);
console.log('PASS: wait-what metadata, explicit-only Codex policy, reference paths, and evaluation labeling.');
console.log('Structural validation only; this does not prove explanation quality or agent behavior.');
