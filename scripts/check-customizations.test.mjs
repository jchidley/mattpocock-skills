import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { checkCustomizations } from './check-customizations.mjs';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ask = 'skills/engineering/ask-matt/SKILL.md';
const policy = 'skills/engineering/ask-matt/agents/openai.yaml';
const doc = 'docs/engineering/ask-matt.md';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'customizations-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(source, root, {
    recursive: true,
    filter: file => !['.git', 'node_modules'].includes(path.basename(file)),
  });
  return root;
}
function replace(root, file, before, after) {
  const target = path.join(root, file);
  const original = fs.readFileSync(target, 'utf8');
  assert.ok(original.includes(before), `fixture must contain ${before} in ${file}`);
  fs.writeFileSync(target, original.replace(before, after));
}
function mutateJson(root, file, mutate) {
  const target = path.join(root, file);
  const value = JSON.parse(fs.readFileSync(target, 'utf8'));
  mutate(value);
  fs.writeFileSync(target, JSON.stringify(value, null, 2));
}
function addSkill(root, bucket = 'misc') {
  const dir = path.join(root, `skills/${bucket}/fixture-skill`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: fixture-skill\ndisable-model-invocation: true\n---\n');
}

test('baseline copied repository passes, including all buckets and archived docs', t => {
  assert.deepEqual(checkCustomizations(fixture(t)), []);
});
test('missing repository returns an actionable error rather than throwing', t => {
  const root = fixture(t);
  assert.match(checkCustomizations(path.join(root, 'missing')).join('\n'), /provide an existing checkout/);
});
test('CLI uses its own repository, not cwd, and labels structural limits', t => {
  const root = fixture(t);
  const run = spawnSync(process.execPath, [path.join(root, 'scripts/check-customizations.mjs')], { cwd: os.tmpdir(), encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /PASS/);
  assert.match(run.stdout, /do not prove agent behavior/);
  replace(root, ask, 'disable-model-invocation: true', 'disable-model-invocation: false');
  const failed = spawnSync(process.execPath, [path.join(root, 'scripts/check-customizations.mjs')], { cwd: os.tmpdir(), encoding: 'utf8' });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /ask-matt\/SKILL.md.*disable-model-invocation/);
});

const regressions = [
  ['wrong discovery flag', root => replace(root, ask, 'disable-model-invocation: true', 'disable-model-invocation: false'), /disable-model-invocation: true/],
  ['duplicate discovery flag', root => replace(root, ask, 'disable-model-invocation: true', 'disable-model-invocation: true\ndisable-model-invocation: true'), /exactly one disable/],
  ['missing name', root => replace(root, ask, 'name: ask-matt\n', ''), /exactly one nonempty name/],
  ['duplicate name field', root => replace(root, ask, 'name: ask-matt', 'name: ask-matt\nname: other'), /exactly one nonempty name/],
  ['duplicate skill names', root => replace(root, 'skills/misc/scaffold-exercises/SKILL.md', 'name: scaffold-exercises', 'name: ask-matt'), /duplicate name ask-matt/],
  ['wrong implicit policy', root => replace(root, policy, 'allow_implicit_invocation: false', 'allow_implicit_invocation: true'), /exactly one allow_implicit/],
  ['duplicate implicit policy', root => replace(root, policy, 'allow_implicit_invocation: false', 'allow_implicit_invocation: false\n  allow_implicit_invocation: false'), /exactly one allow_implicit/],
  ['policy outside policy object', root => replace(root, policy, 'policy:', 'unrelated:'), /inside policy/],
  ['nested policy is not direct', root => replace(root, policy, '  allow_implicit_invocation: false', '  nested:\n    allow_implicit_invocation: false'), /inside policy/],
  ['new skill without policy', root => addSkill(root), /fixture-skill\/agents\/openai.yaml: cannot read/],
  ['unsafe skill exports', root => mutateJson(root, 'package.json', pkg => pkg.pi.skills.push('./other')), /pi.skills must be exactly/],
  ...['extensions', 'prompts', 'themes'].map(field => [`unsafe ${field} export`, root => mutateJson(root, 'package.json', pkg => pkg.pi[field] = ['./unsafe']), new RegExp(`pi.${field} must be an empty array`)]),
  ['missing export array', root => mutateJson(root, 'package.json', pkg => delete pkg.pi.extensions), /pi.extensions must be an empty array/],
  ['missing top-level listing', root => replace(root, 'README.md', '[ask-matt](./skills/engineering/ask-matt/SKILL.md)', '[ask-matt](./skills/engineering/ask-matt/)'), /README.md: missing entry skills\/engineering\/ask-matt/],
  ['extra top-level listing', root => fs.appendFileSync(path.join(root, 'README.md'), '\n[bad](./skills/misc/scaffold-exercises/SKILL.md)\n'), /README.md: unexpected entry skills\/misc/],
  ['missing bucket listing', root => replace(root, 'skills/engineering/README.md', 'ask-matt/SKILL.md', 'ask-matt/'), /skills\/engineering\/README.md: missing entry/],
  ['extra bucket listing', root => fs.appendFileSync(path.join(root, 'skills/misc/README.md'), '\n[bad](../engineering/ask-matt/SKILL.md)\n'), /skills\/misc\/README.md: unexpected entry/],
  ['missing plugin listing', root => mutateJson(root, '.claude-plugin/plugin.json', plugin => plugin.skills.pop()), /plugin.json skills: missing entry/],
  ['extra plugin listing', root => mutateJson(root, '.claude-plugin/plugin.json', plugin => plugin.skills.push('./skills/misc/scaffold-exercises')), /plugin.json skills: unexpected entry/],
  ['duplicate plugin listing', root => mutateJson(root, '.claude-plugin/plugin.json', plugin => plugin.skills.push(plugin.skills[0])), /duplicate skills entries/],
  ['missing docs', root => fs.unlinkSync(path.join(root, doc)), /docs\/engineering\/ask-matt.md: cannot read/],
  ['missing fork notice', root => replace(root, 'docs/engineering/domain-modeling.md', '> **Fork policy:**', '> **Upstream:**'), /missing standardized fork invocation notice/],
  ...['What it does', 'When to reach for it', 'Common questions', "It's working if"].map(section => [`missing docs section ${section}`, root => replace(root, doc, `## ${section}`, '## Changed'), /missing section/]),
  ['extra unarchived docs', root => fs.writeFileSync(path.join(root, 'docs/engineering/unknown.md'), '## What it does\n'), /unexpected docs page/],
  ['version mismatch', root => mutateJson(root, '.claude-plugin/plugin.json', plugin => plugin.version = '0.0.0'), /version must match package.json/],
  ['invalid JSON', root => fs.writeFileSync(path.join(root, 'package.json'), '{'), /must contain valid JSON/],
  ...['supportingFiles', 'dependencies'].flatMap(field => [
    [`missing ${field} target`, root => mutateJson(root, 'skill-adoption.json', adoption => adoption[field][ask].push('missing.md')), /target missing.md does not exist/],
    [`escaping ${field} target`, root => mutateJson(root, 'skill-adoption.json', adoption => adoption[field][ask].push('../outside.md')), /escapes the repository/],
    [`absolute ${field} target`, root => mutateJson(root, 'skill-adoption.json', adoption => adoption[field][ask].push('/tmp/outside.md')), /repository-relative file path/],
    [`unknown ${field} owner`, root => mutateJson(root, 'skill-adoption.json', adoption => adoption[field]['unknown/SKILL.md'] = []), /not a known skill entrypoint/],
  ]),
  ['symlink supporting file escape', root => {
    fs.symlinkSync(os.tmpdir(), path.join(root, 'external'));
    mutateJson(root, 'skill-adoption.json', adoption => adoption.supportingFiles[ask].push('external'));
  }, /escapes the repository through a symlink/],
  ['router safeguard loss', root => replace(root, ask, 'Recommend a route and stop.', 'Execute the route.'), /missing safeguard anchor "Recommend a route and stop/],
  ['router qualification safeguard loss', root => replace(root, ask, 'Missing qualification evidence means unqualified, not approved.', ''), /missing safeguard anchor "Missing qualification/],
  ...["Read the candidate's `SKILL.md`", 'no skill needed', 'Check personal and trusted project package selections', 'Distinguish present, enabled, unqualified and blocked.', 'separate user entry', 'do not grant trust or install resources'].map(anchor => [
    `router safeguard loss: ${anchor}`, root => replace(root, ask, anchor, ''), /missing safeguard anchor/,
  ]),
  ['diagnosis boundary loss', root => replace(root, 'skills/engineering/diagnosing-bugs/SKILL.md', 'run the direct checks first', 'start diagnosis immediately'), /missing safeguard anchor "run the direct checks first/],
  ...['## Explain, then recap', 'Summarize the repaired explanation, not the original reply.', 'If the explanation is already short and clear, let its final sentence serve as the recap.', 'Do both parts in one response.'].map(anchor => [
    `explanation recap contract loss: ${anchor}`, root => replace(root, 'skills/productivity/wait-what/SKILL.md', anchor, ''), /missing safeguard anchor/,
  ]),
  ['explanation-only scope loss', root => replace(root, 'skills/productivity/wait-what/SKILL.md', 'an explanation request, not permission to resume implementation or change configuration', 'permission to implement'), /missing safeguard anchor "an explanation request/],
];
for (const [name, mutate, expected] of regressions) {
  test(`rejects ${name}`, t => {
    const root = fixture(t);
    mutate(root);
    const errors = checkCustomizations(root);
    assert.match(errors.join('\n'), expected, errors.join('\n'));
  });
}

test('supporting prose links, repeated skill links, and upstream invocation prose are allowed', t => {
  const root = fixture(t);
  fs.appendFileSync(path.join(root, 'README.md'), '\n[support](./skills/engineering/ask-matt/PHASE-BOUNDARIES.md)\n[other scope](./.agents/SKILL.md)\n[ask](./skills/engineering/ask-matt/SKILL.md)\n');
  fs.appendFileSync(path.join(root, doc), '\nType `/ask-matt`, or the agent reaches for it automatically when a task fits.\n');
  assert.deepEqual(checkCustomizations(root), []);
});
test('adoption maps need not have empty entries for every skill', t => {
  const root = fixture(t);
  mutateJson(root, 'skill-adoption.json', adoption => {
    delete adoption.supportingFiles['skills/engineering/research/SKILL.md'];
    delete adoption.dependencies['skills/engineering/research/SKILL.md'];
  });
  assert.deepEqual(checkCustomizations(root), []);
});

test('agent documentation is not mistaken for a skill docs page', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'docs/agents'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/agents/fixture.md'), '# Agent reference\n');
  assert.deepEqual(checkCustomizations(root), []);
});

test('non-promoted buckets still cannot acquire unarchived skill docs', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'docs/misc'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/misc/scaffold-exercises.md'), '## What it does\n');
  assert.match(checkCustomizations(root).join('\n'), /unexpected docs page/);
});
