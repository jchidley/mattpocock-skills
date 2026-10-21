import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const promotedBuckets = new Set(['engineering', 'productivity']);
const noticeDocs = [
  'engineering/code-review', 'engineering/codebase-design', 'engineering/diagnosing-bugs',
  'engineering/domain-modeling', 'engineering/pr', 'engineering/prototype',
  'engineering/research', 'engineering/tdd', 'engineering/wizard',
  'productivity/grilling', 'productivity/writing-for-agents',
];
const invocationPolicyUrl = 'https://github.com/jchidley/mattpocock-skills/blob/pi/.agents/invocation.md';

// Small anchors protect local safeguards from accidental upstream replacement.
// They are structural evidence, not proof of runtime behavior.
const safeguards = {
  'skills/engineering/ask-matt/SKILL.md': [
    'Recommend a route and stop.',
    "Read the candidate's `SKILL.md`",
    'no skill needed',
    'Check personal and trusted project package selections',
    'Distinguish present, enabled, unqualified and blocked.',
    'Missing qualification evidence means unqualified, not approved.',
    'separate user entry',
    'do not grant trust or install resources',
  ],
  'skills/engineering/diagnosing-bugs/SKILL.md': [
    'unknown software root causes',
    'routine documented configuration, installation, or Git issues',
    'run the direct checks first',
    'physical mechanical failures',
    'domain evidence and apply safety judgment',
  ],
  'skills/productivity/wait-what/SKILL.md': [
    'an explanation request, not permission to resume implementation or change configuration',
    'does not authorize external writes, tests against live hardware, or an expanded investigation',
    'without rewriting its file unless the user explicitly requests the rewrite',
    'Ordinary invocation must not modify this skill or the language profile.',
    '## Explain, then recap',
    'Summarize the repaired explanation, not the original reply.',
    'If the explanation is already short and clear, let its final sentence serve as the recap.',
    'Do both parts in one response.',
  ],
};

export function checkCustomizations(root) {
  root = path.resolve(root);
  const errors = [];
  const error = (file, message) => errors.push(`${file}: ${message}`);
  let realRoot;
  try { realRoot = fs.realpathSync(root); }
  catch (cause) { return [`${root}: cannot access repository root (${cause.code}); provide an existing checkout.`]; }
  const read = file => {
    try { return fs.readFileSync(path.join(root, file), 'utf8'); }
    catch (cause) { error(file, `cannot read file (${cause.code}); restore it.`); return ''; }
  };
  const json = file => {
    const text = read(file);
    try { return JSON.parse(text); }
    catch { error(file, 'must contain valid JSON.'); return {}; }
  };
  const entries = dir => {
    try { return fs.readdirSync(path.join(root, dir), { withFileTypes: true }); }
    catch (cause) { error(dir, `cannot list directory (${cause.code}); restore it.`); return []; }
  };
  const exactSet = (file, actual, expected) => {
    if (!Array.isArray(actual) || actual.some(item => typeof item !== 'string')) {
      error(file, 'must be an array of paths.'); return;
    }
    for (const item of new Set(actual)) {
      if (!expected.includes(item)) error(file, `unexpected entry ${item}; remove it.`);
    }
    for (const item of expected) {
      if (!actual.includes(item)) error(file, `missing entry ${item}; add it.`);
    }
  };
  const skills = [];
  const buckets = entries('skills').filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  for (const bucket of buckets) {
    for (const entry of entries(`skills/${bucket}`)) {
      if (!entry.isDirectory()) continue;
      const file = `skills/${bucket}/${entry.name}/SKILL.md`;
      if (fs.existsSync(path.join(root, file))) skills.push(file);
    }
  }
  skills.sort();
  const names = new Map();
  for (const file of skills) {
    const text = read(file);
    const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    if (frontmatter === undefined) error(file, 'missing YAML frontmatter.');
    const nameLines = (frontmatter ?? '').match(/^name\s*:.*$/gm) ?? [];
    const name = nameLines[0]?.replace(/^name\s*:\s*/, '').replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
    if (nameLines.length !== 1 || !name) error(file, 'frontmatter must declare exactly one nonempty name.');
    else if (names.has(name)) error(file, `duplicate name ${name}, also in ${names.get(name)}; use a unique name.`);
    else names.set(name, file);
    const flags = (frontmatter ?? '').match(/^disable-model-invocation\s*:.*$/gm) ?? [];
    if (flags.length !== 1 || !/^disable-model-invocation\s*:\s*true\s*(?:#.*)?$/.test(flags[0])) {
      error(file, 'frontmatter must declare exactly one disable-model-invocation: true.');
    }
    const policyFile = file.replace(/SKILL\.md$/, 'agents/openai.yaml');
    const yaml = read(policyFile);
    const policies = [...yaml.matchAll(/^policy\s*:\s*(?:#.*)?\r?\n((?:[ \t]+[^\n]*\n?|\r?\n)*)/gm)];
    const flagsInYaml = yaml.match(/^\s*allow_implicit_invocation\s*:.*$/gm) ?? [];
    const policyFlags = policies[0]?.[1].match(/^  allow_implicit_invocation\s*:\s*false\s*(?:#.*)?$/gm) ?? [];
    if (policies.length !== 1 || flagsInYaml.length !== 1 || policyFlags.length !== 1) {
      error(policyFile, 'declare exactly one allow_implicit_invocation: false directly inside policy.');
    }
  }
  const promoted = skills.filter(file => promotedBuckets.has(file.split('/')[1]));
  const pkg = json('package.json');
  if (JSON.stringify(pkg.pi?.skills) !== JSON.stringify(['./skills'])) error('package.json', "pi.skills must be exactly ['./skills'].");
  for (const field of ['extensions', 'prompts', 'themes']) {
    if (!Array.isArray(pkg.pi?.[field]) || pkg.pi[field].length) error('package.json', `pi.${field} must be an empty array; do not export executable resources.`);
  }
  const plugin = json('.claude-plugin/plugin.json');
  const directories = promoted.map(file => `./${path.posix.dirname(file)}`);
  exactSet('.claude-plugin/plugin.json skills', plugin.skills, directories);
  if (Array.isArray(plugin.skills) && new Set(plugin.skills).size !== plugin.skills.length) error('.claude-plugin/plugin.json', 'duplicate skills entries; list each directory once.');
  if (typeof pkg.version !== 'string' || !pkg.version || plugin.version !== pkg.version) error('.claude-plugin/plugin.json', 'version must match package.json; run node scripts/sync-plugin-version.mjs.');

  // Repeated prose links are fine. Only SKILL.md targets in the skills tree count.
  const checkLinks = (file, expected) => {
    const links = [...read(file).matchAll(/\[[^\]]*\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g)]
      .map(match => match[1]).filter(target => target.endsWith('SKILL.md') && !/^[a-z]+:/i.test(target))
      .map(target => path.posix.normalize(path.posix.join(path.posix.dirname(file), target)))
      .filter(target => target.startsWith('skills/'));
    exactSet(file, links, expected);
  };
  checkLinks('README.md', promoted);
  for (const bucket of buckets) checkLinks(`skills/${bucket}/README.md`, skills.filter(file => file.split('/')[1] === bucket));
  const docs = promoted.map(file => file.replace(/^skills\//, 'docs/').replace(/\/SKILL\.md$/, '.md'));
  for (const file of docs) {
    const text = read(file);
    for (const section of ['What it does', 'When to reach for it', 'Common questions', "It's working if"]) {
      if (!text.split(/\r?\n/).includes(`## ${section}`)) error(file, `missing section "${section}"; re-sync per .agents/writing-docs.md (report legitimate omissions, do not pad content).`);
    }
  }
  for (const name of noticeDocs) {
    const file = `docs/${name}.md`;
    const skill = name.split('/')[1];
    const notice = `> **Fork policy:** Explicitly invoke \`/skill:${skill}\` in Pi. Automatic-invocation statements below describe upstream, not this fork. See the [shared invocation policy](${invocationPolicyUrl}).`;
    if (!read(file).startsWith(`${notice}\n\n`)) error(file, 'missing standardized fork invocation notice; upstream prose must not imply automatic invocation here.');
  }
  for (const bucket of entries('docs').filter(entry => entry.isDirectory() && entry.name !== 'agents')) {
    for (const entry of entries(`docs/${bucket.name}`)) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const file = `docs/${bucket.name}/${entry.name}`;
      if (!docs.includes(file) && !/^> \*\*Archived\.\*\*/m.test(read(file))) error(file, 'unexpected docs page; remove stale/non-promoted pages or mark removed promoted skills archived per .agents/writing-docs.md.');
    }
  }
  for (const [file, anchors] of Object.entries(safeguards)) {
    const text = read(file);
    for (const anchor of anchors) if (!text.includes(anchor)) error(file, `missing safeguard anchor "${anchor}"; restore the local scope/routing boundary.`);
  }
  const adoption = json('skill-adoption.json');
  for (const field of ['supportingFiles', 'dependencies']) {
    const map = adoption[field];
    if (!map || typeof map !== 'object' || Array.isArray(map)) { error('skill-adoption.json', `${field} must be an owner-to-paths object.`); continue; }
    for (const [owner, targets] of Object.entries(map)) {
      if (!skills.includes(owner)) error('skill-adoption.json', `${field} owner ${owner} is not a known skill entrypoint.`);
      if (!Array.isArray(targets)) { error('skill-adoption.json', `${field}[${owner}] must be an array.`); continue; }
      for (const target of targets) {
        const label = `${field}[${owner}] target ${target}`;
        if (typeof target !== 'string' || path.isAbsolute(target) || /^[a-z]+:/i.test(target) || target.includes('\\')) {
          error('skill-adoption.json', `${label} must be a repository-relative file path.`); continue;
        }
        const resolved = path.resolve(root, target);
        const inside = candidate => candidate.startsWith(`${realRoot}${path.sep}`);
        if (!resolved.startsWith(`${root}${path.sep}`)) { error('skill-adoption.json', `${label} escapes the repository.`); continue; }
        try {
          if (!inside(fs.realpathSync(resolved))) error('skill-adoption.json', `${label} escapes the repository through a symlink.`);
          else if (!fs.statSync(resolved).isFile()) error('skill-adoption.json', `${label} must be a file.`);
        } catch { error('skill-adoption.json', `${label} does not exist; restore it or correct the declaration.`); }
      }
    }
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = checkCustomizations(scriptRoot);
  if (errors.length) {
    console.error(errors.map(error => `FAIL: ${error}`).join('\n'));
    process.exitCode = 1;
  } else console.log('PASS: fork customization structural checks.');
  console.log('Structural checks do not prove agent behavior, workflow compatibility, or qualification.');
}
