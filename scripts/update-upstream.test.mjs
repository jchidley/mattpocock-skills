import { test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { quote } from './lib/fork-updater.mjs';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const implementation = readFileSync(join(scriptsDir, 'update-upstream.mjs'), 'utf8');
const vendoredModule = readFileSync(join(scriptsDir, 'lib/fork-updater.mjs'));
const vendoredLock = readFileSync(join(scriptsDir, 'lib/fork-updater.sha256'));
const vendoredDigest = vendoredLock.toString('utf8').trim();

test('vendored shared updater module matches its SHA-256 lock', () => {
  assert.equal(createHash('sha256').update(vendoredModule).digest('hex'), vendoredDigest);
});

function readEvidence(output) {
  const line = output.split('\n').find(value => value.startsWith('Preparation evidence: '));
  assert.ok(line, `missing preparation evidence in output:\n${output}`);
  return JSON.parse(line.slice('Preparation evidence: '.length));
}

function fixture(t, seed = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'upstream-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const remote = join(root, 'remote');
  const source = join(root, 'source');
  const home = join(root, 'home');
  const bin = join(root, 'bin');
  mkdirSync(remote);
  mkdirSync(home);
  mkdirSync(bin);
  const env = { ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}`, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' };
  // Avoid inheriting repository-specific Git state from the test runner.
  for (const key of Object.keys(env)) if (key.startsWith('GIT_') && !['GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_GLOBAL', 'GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'].includes(key)) delete env[key];
  function git(cwd, ...args) {
    const result = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  function put(cwd, path, contents) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), contents);
  }
  git(remote, 'init', '-b', 'main');
  put(remote, 'scripts/update-upstream.mjs', implementation);
  put(remote, 'scripts/lib/fork-updater.mjs', vendoredModule);
  put(remote, 'scripts/lib/fork-updater.sha256', vendoredLock);
  put(remote, 'package.json', JSON.stringify({ scripts: { check: 'node scripts/check.mjs', test: 'node scripts/check.mjs test' } }));
  put(remote, 'scripts/check.mjs', `import { appendFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
if (process.env.MUTATE_HEAD) execFileSync('git', ['commit', '--allow-empty', '-m', 'concurrent commit'], { cwd: process.env.MUTATE_HEAD });
if (process.env.MUTATE_BRANCH) execFileSync('git', ['checkout', '-b', 'concurrent-branch'], { cwd: process.env.MUTATE_BRANCH });
appendFileSync(process.env.HOME + '/checks', 'repo ' + process.cwd() + '\\n');
if (process.env.MUTATE_SOURCE) writeFileSync(process.env.MUTATE_SOURCE + '/concurrent', 'changed');
if (process.env.FAIL_REPO || (process.env.FAIL_TEST && process.argv[2] === 'test')) process.exit(1);
`);
  put(remote, 'shared.txt', 'base\n');
  put(remote, '.claude-plugin/plugin.json', '{}\n');
  put(remote, '.claude-plugin/marketplace.json', '{}\n');
  seed({ remote, put });
  git(remote, 'add', '.');
  git(remote, 'commit', '-m', 'base');
  git(root, 'clone', remote, source);
  git(source, 'remote', 'rename', 'origin', 'upstream');
  put(home, '.pi/agent/lib/skill-adoption.mjs', `import { appendFileSync } from 'node:fs';
appendFileSync(process.env.HOME + '/checks', 'adoption ' + JSON.stringify(process.argv.slice(2)) + ' cwd=' + process.cwd() + '\\n');
if (process.env.FAIL_ADOPTION) process.exit(1);
`);
  put(home, '.pi/agent/settings.json', '{"unchanged":true}\n');
  put(bin, 'claude', `#!/usr/bin/env node
const fs = require('node:fs');
fs.appendFileSync(process.env.HOME + '/checks', 'claude ' + JSON.stringify(process.argv.slice(2)) + ' cwd=' + process.cwd() + '\\n');
process.exit(99); // Any Claude execution is a regression for Pi-only maintenance.
`);
  chmodSync(join(bin, 'claude'), 0o755);
  const head = git(source, 'rev-parse', 'HEAD');
  const branch = git(source, 'symbolic-ref', 'HEAD');
  function advance(path = 'upstream.txt', contents = 'upstream\n') {
    put(remote, path, contents);
    git(remote, 'add', '.');
    git(remote, 'commit', '-m', 'upstream change');
  }
  function run(extra = {}, cwd = source) {
    const result = spawnSync(process.execPath, [join(source, 'scripts/update-upstream.mjs')], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
    return { ...result, output: result.stdout + result.stderr };
  }
  function stages() { return readdirSync(root).filter(name => name.startsWith('source-upstream-')).map(name => join(root, name)); }
  function unchanged() {
    assert.equal(git(source, 'rev-parse', 'HEAD'), head);
    assert.equal(git(source, 'symbolic-ref', 'HEAD'), branch);
    assert.equal(git(source, 'status', '--porcelain'), '');
    assert.equal(readFileSync(join(source, 'shared.txt'), 'utf8'), 'base\n');
    assert.equal(readFileSync(join(home, '.pi/agent/settings.json'), 'utf8'), '{"unchanged":true}\n');
    assert.equal(existsSync(join(source, 'upstream.txt')), false);
  }
  function checks() { return existsSync(join(home, 'checks')) ? readFileSync(join(home, 'checks'), 'utf8') : ''; }
  return { root, remote, source, home, bin, head, git, put, advance, run, stages, unchanged, checks };
}

function commitRemote(f) {
  f.git(f.remote, 'add', '-A');
  f.git(f.remote, 'commit', '-m', 'upstream change');
}

function requireReview(f, file) {
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'review-required');
  assert.ok(result.output.includes(JSON.stringify(file).slice(0, -1)), result.output);
  assert.equal(f.checks(), '');
  assert.equal(f.stages().length, 1);
  for (const label of ['Repository checks', 'Regression tests', 'Diff whitespace checks', 'Activation adoption check']) {
    assert.ok(evidence.notRun.some(check => check.label === label));
  }
  assert.ok(evidence.prerequisites.some(item => item.label === 'review-required'));
  f.unchanged();
  return result;
}

// The wrapper emits synthetic URL-bearing diagnostics but delegates only to the local fixture.
// No remote test needs DNS, a service, or a real credential.
function stubRemoteOutput(f, failFetch = false) {
  const realGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' });
  assert.equal(realGit.status, 0, realGit.stderr);
  const fakeUrl = 'https://fixture-user:fixture-only-sentinel@example.invalid/repository.git';
  f.put(f.bin, 'git', `#!/bin/sh
operation="$1"
subcommand="$2"
if [ "$operation" = "-c" ]; then operation="$3"; subcommand="$4"; fi
if [ "$operation" = "remote" ] && [ "$subcommand" = "get-url" ]; then
  printf '%s\\n' ${quote(fakeUrl)}
  printf '%s\\n' ${quote('synthetic remote diagnostic: ' + fakeUrl)} >&2
  exit 0
fi
if [ ${failFetch ? '1' : '0'} = 1 ] && [ "$operation" = "fetch" ]; then
  printf '%s\\n' ${quote('synthetic fetch output: ' + fakeUrl)}
  printf '%s\\n' ${quote('synthetic fetch error: ' + fakeUrl)} >&2
  exit 1
fi
exec ${quote(realGit.stdout.trim())} "$@"
`);
  chmodSync(join(f.bin, 'git'), 0o755);
  return fakeUrl;
}

test('invalid UTF-8 extensionless nonexecuting shebang path blocks before checks and retains stage', t => {
  const f = fixture(t);
  const file = Buffer.concat([Buffer.from(f.remote + '/helper-'), Buffer.from([0xff])]);
  writeFileSync(file, '#!/bin/sh\nexit 99\n', { mode: 0o644 });
  f.git(f.remote, 'add', '-A');
  f.git(f.remote, 'commit', '-m', 'invalid pathname fixture');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /Invalid UTF-8 in Git pathname\/ref output/);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'validation-failed');
  assert.equal(evidence.stale, undefined);
  assert.equal(evidence.stage, f.stages()[0]);
  assert.equal(f.stages().length, 1);
  const retained = Buffer.concat([Buffer.from(f.stages()[0] + '/helper-'), Buffer.from([0xff])]);
  assert.equal(readFileSync(retained, 'utf8'), '#!/bin/sh\nexit 99\n');
  assert.equal(f.git(f.stages()[0], 'rev-parse', 'HEAD'), f.git(f.remote, 'rev-parse', 'HEAD'));
  assert.equal(f.checks(), '');
  assert.equal(evidence.checks.some(check => ['npm', 'node'].includes(check.command)), false);
  assert.equal(evidence.notRun.length, 4);
  f.unchanged();
});

for (const file of ['helper-\uFFFD', '\uFEFFhelper-雪 space\t\n  ']) {
  test('valid Unicode extensionless shebang remains a review blocker: ' + JSON.stringify(file), t => {
    const f = fixture(t);
    f.advance(file, '#!/bin/sh\nexit 99\n');
    const result = f.run();
    assert.equal(result.status, 1, result.output);
    const evidence = readEvidence(result.output);
    assert.equal(evidence.status, 'review-required');
    assert.ok(result.output.includes(JSON.stringify(file)), result.output);
    assert.equal(f.stages().length, 1);
    assert.equal(f.checks(), '');
    f.unchanged();
  });
}

test('clean already-current checkout skips staging and validators', t => {
  const f = fixture(t);
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /Already up to date/);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'already-current');
  assert.equal(evidence.source.path, f.source);
  assert.equal(evidence.source.head, f.head);
  assert.equal(evidence.source.branch, 'refs/heads/main');
  assert.deepEqual(f.stages(), []);
  assert.equal(f.checks(), '');
  f.unchanged();
});

for (const dirty of ['tracked', 'untracked', 'staged']) {
  test(`rejects ${dirty} source changes before fetching`, t => {
    const f = fixture(t);
    f.advance();
    const before = f.git(f.source, 'rev-parse', 'upstream/main');
    f.put(f.source, dirty === 'untracked' ? 'new.txt' : 'shared.txt', 'dirty\n');
    if (dirty === 'staged') f.git(f.source, 'add', 'shared.txt');
    const result = f.run();
    assert.equal(result.status, 1);
    assert.match(result.output, /must be clean/);
    const evidence = readEvidence(result.output);
    assert.equal(evidence.status, 'activation-blocked');
    assert.equal(evidence.source.head, f.head);
    assert.equal(evidence.source.branch, 'refs/heads/main');
    assert.equal(evidence.stale, undefined);
    assert.equal(f.git(f.source, 'rev-parse', 'upstream/main'), before);
    assert.deepEqual(f.stages(), []);
  });
}

for (const state of ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'sequencer', 'BISECT_LOG']) {
  test(`rejects ongoing ${state}`, t => {
    const f = fixture(t);
    const path = f.git(f.source, 'rev-parse', '--path-format=absolute', '--git-path', state);
    if (['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG'].includes(state)) writeFileSync(path, f.git(f.source, 'rev-parse', 'HEAD') + '\n');
    else mkdirSync(path);
    const result = f.run();
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /ongoing merge\/rebase/);
    assert.equal(readEvidence(result.output).status, 'activation-blocked');
    assert.deepEqual(f.stages(), []);
  });
}

test('rejects missing upstream and non-root invocation', t => {
  const f = fixture(t);
  const wrongRoot = f.run({}, join(f.source, 'scripts'));
  assert.match(wrongRoot.output, /canonical source repository root/);
  assert.equal(readEvidence(wrongRoot.output).status, 'scope-blocked');
  f.git(f.source, 'remote', 'remove', 'upstream');
  const result = f.run();
  assert.equal(result.status, 1);
  assert.match(result.output, /upstream remote must have a fetch URL/);
  assert.equal(readEvidence(result.output).status, 'validation-failed');
  assert.deepEqual(f.stages(), []);
});

test('rejects an unrelated repository root before fetching', t => {
  const f = fixture(t);
  f.git(f.remote, 'remote', 'add', 'upstream', f.source);
  const before = f.git(f.remote, 'for-each-ref', '--format=%(refname) %(objectname)');
  const result = f.run({}, f.remote);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /canonical source repository root owning this updater/);
  assert.equal(readEvidence(result.output).status, 'scope-blocked');
  assert.equal(f.git(f.remote, 'for-each-ref', '--format=%(refname) %(objectname)'), before);
  assert.deepEqual(f.stages(), []);
  assert.equal(f.checks(), '');
  f.unchanged();
});

test('stages a completed rebase, checks original adoption, preserves source and settings', t => {
  const f = fixture(t);
  f.advance();
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  const [stage] = f.stages();
  assert.ok(stage);
  assert.equal(f.git(stage, 'rev-parse', 'HEAD'), f.git(f.remote, 'rev-parse', 'HEAD'));
  assert.equal(existsSync(f.git(stage, 'rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD')), false);
  assert.equal(f.git(stage, 'status', '--porcelain'), '');
  assert.equal(readFileSync(join(stage, 'upstream.txt'), 'utf8'), 'upstream\n');
  assert.match(f.checks(), new RegExp('repo ' + stage));
  assert.ok(f.checks().includes(`adoption ${JSON.stringify(['check', '--cwd', f.source])} cwd=${f.source}`));
  assert.ok(!f.checks().includes('claude'));
  assert.match(result.output, /Only staging commits were replayed/);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'prepared');
  assert.equal(evidence.stage, stage);
  assert.equal(evidence.stageBranch, f.git(stage, 'symbolic-ref', '--short', 'HEAD'));
  assert.equal(evidence.target, f.git(f.remote, 'rev-parse', 'HEAD'));
  assert.equal(evidence.source.head, f.head);
  assert.ok(evidence.checks.every(check => check.status === 'passed'));
  assert.deepEqual(evidence.prerequisites, []);
  assert.deepEqual(evidence.notRun, []);
  assert.equal(evidence.checks.at(-1).label, 'Final source identity and cleanliness');
  assert.match(result.stdout.trim().split('\n').at(-1), /^Preparation summary: prepared;/);
  f.unchanged();
});

test('discovers actual default branch when upstream/HEAD is absent', t => {
  const f = fixture(t);
  f.git(f.remote, 'checkout', '-b', 'actual-default');
  f.git(f.source, 'symbolic-ref', '--delete', 'refs/remotes/upstream/HEAD');
  f.advance();
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(f.stages().length, 1);
  f.unchanged();
});

test('refreshes stale upstream/HEAD instead of assuming main', t => {
  const f = fixture(t);
  f.git(f.remote, 'checkout', '-b', 'default');
  f.advance();
  f.git(f.source, 'fetch', 'upstream');
  assert.equal(f.git(f.source, 'symbolic-ref', 'refs/remotes/upstream/HEAD'), 'refs/remotes/upstream/main');
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(f.stages().length, 1);
  f.unchanged();
});

test('conflicts retain staging worktree with actionable inspection commands', t => {
  const f = fixture(t);
  f.advance('shared.txt', 'remote change\n');
  f.put(f.source, 'shared.txt', 'local change\n');
  f.git(f.source, 'add', '.');
  f.git(f.source, 'commit', '-m', 'local change');
  const head = f.git(f.source, 'rev-parse', 'HEAD');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /Rebase conflicts retained/);
  assert.equal(readEvidence(result.output).status, 'conflict');
  assert.match(result.output, /Inspect: git -C/);
  const [stage] = f.stages();
  assert.equal(f.git(stage, 'diff', '--name-only', '--diff-filter=U'), 'shared.txt');
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), head);
  assert.equal(f.git(f.source, 'status', '--porcelain'), '');
  assert.equal(f.checks(), '');
});

for (const [flag, message] of [['FAIL_REPO', /repository checks/], ['FAIL_TEST', /regression tests/], ['FAIL_ADOPTION', /activation: adoption check failed/]]) {
  test(`retains stage when ${flag} fails`, t => {
    const f = fixture(t);
    f.advance('.claude-plugin/plugin.json', '{"changed":true}\n');
    const result = f.run({ [flag]: '1' });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, message);
    assert.equal(readEvidence(result.output).status, flag === 'FAIL_ADOPTION' ? 'activation-blocked' : 'validation-failed');
    assert.equal(f.stages().length, 1);
    assert.ok(!f.checks().includes('claude'));
    f.unchanged();
  });
}

test('missing adoption checker is an activation blocker', t => {
  const f = fixture(t);
  f.advance();
  rmSync(join(f.home, '.pi/agent/lib/skill-adoption.mjs'));
  const result = f.run();
  assert.equal(result.status, 1);
  assert.match(result.output, /Activation blocker: installed adoption checker missing/);
  assert.equal(f.stages().length, 1);
  f.unchanged();
});

test('unavailable Claude validator does not block Pi-only manifest maintenance', t => {
  const f = fixture(t);
  f.advance('.claude-plugin/marketplace.json', '{"changed":true}\n');
  // Shadow any real installed CLI; no Claude executable may run.
  writeFileSync(join(f.bin, 'claude'), '#!/bin/sh\necho "claude unavailable in fixture" >&2\nexit 127\n');
  chmodSync(join(f.bin, 'claude'), 0o755);
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(readEvidence(result.output).status, 'prepared');
  assert.ok(!f.checks().includes('claude'));
  assert.match(result.output, /Pi-only fork maintenance/);
  assert.doesNotMatch(result.output, /Strict plugin validation|claude unavailable in fixture/);
  f.unchanged();
});

test('whitespace errors in rebased content block success', t => {
  const f = fixture(t);
  f.advance('upstream.txt', 'bad trailing space \n');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /diff whitespace checks/);
  assert.equal(f.stages().length, 1);
  f.unchanged();
});

test('concurrent source changes block return without reverting them', t => {
  const f = fixture(t);
  f.advance();
  const result = f.run({ MUTATE_SOURCE: f.source });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /Concurrent source change blocker/);
  assert.equal(readEvidence(result.output).status, 'activation-blocked');
  assert.equal(readEvidence(result.output).stale, true);
  assert.equal(readFileSync(join(f.source, 'concurrent'), 'utf8'), 'changed');
  assert.equal(f.stages().length, 1);
});

test('concurrent source HEAD changes block return without reverting them', t => {
  const f = fixture(t);
  f.advance();
  const before = f.git(f.source, 'rev-parse', 'HEAD');
  const result = f.run({ MUTATE_HEAD: f.source });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /Source HEAD changed during staging/);
  assert.equal(readEvidence(result.output).status, 'activation-blocked');
  assert.equal(readEvidence(result.output).stale, true);
  assert.notEqual(f.git(f.source, 'rev-parse', 'HEAD'), before);
  assert.equal(f.git(f.source, 'status', '--porcelain'), '');
  assert.equal(f.stages().length, 1);
});

for (const [file, contents] of [
  ['scripts/check.mjs', 'throw new Error("upstream code must not execute");\n'],
  ['.npmrc', 'script-shell=/bin/false\n'],
  ['package.json', JSON.stringify({ scripts: { check: 'touch should-not-exist' } })],
]) {
  test(`changed executable configuration requires review: ${file}`, t => {
    const f = fixture(t);
    f.advance(file, contents);
    const result = f.run();
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Review changed validation\/executable code/);
    assert.equal(readEvidence(result.output).status, 'review-required');
    assert.match(result.output, /No upstream code was run/);
    assert.equal(f.checks(), '');
    assert.equal(f.stages().length, 1);
    f.unchanged();
  });
}

test('staging disables shared repository hooks', t => {
  const f = fixture(t);
  f.advance();
  const hooks = f.git(f.source, 'rev-parse', '--path-format=absolute', '--git-path', 'hooks');
  for (const name of ['post-checkout', 'post-merge']) {
    writeFileSync(join(hooks, name), `#!/bin/sh\nprintf triggered >> "${f.home}/hook-triggered"\n`);
    chmodSync(join(hooks, name), 0o755);
  }
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(existsSync(join(f.home, 'hook-triggered')), false);
  f.unchanged();
});

test('remote URL credentials are redacted on fetch failure', t => {
  const f = fixture(t);
  const fakeUrl = stubRemoteOutput(f, true);
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.equal(readEvidence(result.output).status, 'validation-failed');
  assert.match(result.output, /git fetch failed/);
  assert.ok(!result.output.includes(fakeUrl));
  assert.ok(!result.output.includes('fixture-only-sentinel'));
  assert.deepEqual(f.stages(), []);
  f.unchanged();
});

test('remote URL credentials are redacted on successful preparation', t => {
  const f = fixture(t);
  f.advance();
  const fakeUrl = stubRemoteOutput(f);
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.ok(!result.output.includes(fakeUrl));
  assert.ok(!result.output.includes('fixture-only-sentinel'));
  assert.equal(readEvidence(result.output).status, 'prepared');
  f.unchanged();
});

test('inherits configured Git environment without allowing hooks', t => {
  const f = fixture(t);
  f.advance();
  const hooks = join(f.home, 'custom-hooks');
  mkdirSync(hooks);
  writeFileSync(join(hooks, 'post-checkout'), `#!/bin/sh
printf triggered >> "${f.home}/inherited-hook"
`);
  chmodSync(join(hooks, 'post-checkout'), 0o755);
  const result = f.run({
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'core.hooksPath',
    GIT_CONFIG_VALUE_0: hooks,
  });
  assert.equal(result.status, 0, result.output);
  assert.equal(existsSync(join(f.home, 'inherited-hook')), false);
});

test('source branch mutation with unchanged HEAD marks final evidence stale', t => {
  const f = fixture(t);
  f.advance();
  const beforeHead = f.git(f.source, 'rev-parse', 'HEAD');
  const result = f.run({ MUTATE_BRANCH: f.source });
  assert.equal(result.status, 1, result.output);
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), beforeHead);
  assert.equal(f.git(f.source, 'symbolic-ref', 'HEAD'), 'refs/heads/concurrent-branch');
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'activation-blocked');
  assert.equal(evidence.stale, true);
  assert.equal(evidence.source.head, beforeHead);
  assert.equal(evidence.source.branch, 'refs/heads/main');
  assert.ok(result.output.includes('Concurrent source change blocker'));
  f.git(f.source, 'checkout', 'main');
  assert.equal(f.stages().length, 1);
});

for (const [changedPath, action] of [
  ['scripts/check.mjs', (f, path) => f.git(f.remote, 'rm', path)],
  ['scripts/update-upstream.mjs', (f, path) => f.git(f.remote, 'mv', path, 'docs/renamed-check.txt')],
  ['scripts/strange\nname.mjs', (f, path) => f.put(f.remote, path, 'throw new Error("must be reviewed");\\n')],
]) {
  test(`review-gates changed path: ${JSON.stringify(changedPath)}`, t => {
    const f = fixture(t);
    if (changedPath !== 'scripts/check.mjs') {
      f.put(f.remote, changedPath, 'existing\\n');
      f.git(f.remote, 'add', changedPath);
      f.git(f.remote, 'commit', '-m', 'add review target');
    }
    if (changedPath === 'scripts/update-upstream.mjs') mkdirSync(join(f.remote, 'docs'));
    action(f, changedPath);
    f.git(f.remote, 'commit', '-am', 'change review target');
    const result = f.run();
    assert.equal(result.status, 1, result.output);
    assert.equal(readEvidence(result.output).status, 'review-required');
    assert.equal(f.checks(), '');
    assert.ok(result.output.includes(JSON.stringify(changedPath)) || result.output.includes('renamed-check'));
  });
}

test('review-gates a dangling symlink without following its target', t => {
  const f = fixture(t);
  symlinkSync('missing-target', join(f.remote, 'dangling-link'));
  f.git(f.remote, 'add', 'dangling-link');
  f.git(f.remote, 'commit', '-m', 'add dangling symlink');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.equal(readEvidence(result.output).status, 'review-required');
  assert.ok(result.output.includes('dangling-link'));
  assert.equal(f.checks(), '');
});

test('review-gates executable mode-only changes', t => {
  const f = fixture(t, ({ remote, put }) => put(remote, 'docs/ordinary.txt', 'ordinary\n'));
  chmodSync(join(f.remote, 'docs/ordinary.txt'), 0o755);
  f.git(f.remote, 'add', 'docs/ordinary.txt');
  f.git(f.remote, 'commit', '-m', 'make executable');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.equal(readEvidence(result.output).status, 'review-required');
  assert.equal(f.checks(), '');
});

test('multiple runs create unique retained worktrees and branches', t => {
  const f = fixture(t);
  f.advance();
  for (let i = 0; i < 2; i++) {
    const result = f.run();
    assert.equal(result.status, 0, result.output);
  }
  const stages = f.stages();
  assert.equal(stages.length, 2);
  assert.notEqual(f.git(stages[0], 'symbolic-ref', 'HEAD'), f.git(stages[1], 'symbolic-ref', 'HEAD'));
  f.unchanged();
});

for (const file of [
  'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml',
  '.yarnrc', '.yarnrc.yml', 'skills/helper/.npmrc', 'skills/helper/package-lock.json',
]) {
  test(`added npm configuration requires review: ${file}`, t => {
    const f = fixture(t);
    f.advance(file, '{}\n');
    requireReview(f, file);
  });
}

for (const file of ['package.json', 'skills/helper/package.json']) {
  for (const change of ['added-or-dependency', 'invalid', 'deleted', 'version-only']) {
    test(`package metadata ${change}: ${file}`, t => {
      const f = fixture(t, ({ remote, put }) => {
        if (file !== 'package.json' && change !== 'added-or-dependency') {
          put(remote, file, '{"name":"helper","version":"1"}\n');
        }
      });
      if (change === 'deleted') rmSync(join(f.remote, file));
      else if (change === 'version-only') {
        const metadata = JSON.parse(readFileSync(join(f.remote, file), 'utf8'));
        metadata.version = '2';
        f.put(f.remote, file, JSON.stringify(metadata));
      } else {
        f.put(f.remote, file, change === 'invalid' ? '{broken' : '{"dependencies":{"new-dependency":"1"}}\n');
      }
      commitRemote(f);
      if (change === 'version-only') {
        const result = f.run();
        assert.equal(result.status, 0, result.output);
        assert.equal(readEvidence(result.output).status, 'prepared');
        f.unchanged();
      } else {
        const result = requireReview(f, file);
        assert.match(result.output, change === 'invalid' ? /invalid package metadata/ : /package added\/removed|changes beyond version/);
      }
    });
  }
}

for (const file of [
  'skills/café.py', 'tools/helper.PY', 'tools/helper.PS1', 'tools/helper.JS',
  'tools/helper.ZSH', 'tools/helper.FISH', 'tools/helper.RB', 'tools/helper.PL',
  'tools/helper.CMD', 'tools/helper.BAT', 'tools/helper.EXE', 'tools/helper.WASM',
  'tools/helper.SO', 'tools/helper.DLL', 'skills/helper/scripts/runner',
]) {
  test(`case-insensitive extension or nested script path requires review: ${file}`, t => {
    const f = fixture(t);
    f.advance(file, 'harmless\n');
    requireReview(f, file);
  });
}

for (const action of ['add', 'remove-shebang', 'delete', 'rename-out']) {
  test(`extensionless shebang ${action} requires review`, t => {
    const file = 'tools/runner';
    const f = fixture(t, ({ remote, put }) => {
      if (action !== 'add') put(remote, file, '#!/bin/sh\n: harmless\n');
    });
    if (action === 'add') f.put(f.remote, file, '#!/bin/sh\n: harmless\n');
    if (action === 'remove-shebang') f.put(f.remote, file, 'harmless data\n');
    if (action === 'delete') f.git(f.remote, 'rm', file);
    if (action === 'rename-out') f.git(f.remote, 'mv', file, 'notes.txt');
    commitRemote(f);
    requireReview(f, file);
  });
}

for (const target of ['shared.txt', '../missing-outside-target']) {
  test(`symlink requires review without inspecting its destination: ${target}`, t => {
    const f = fixture(t);
    symlinkSync(target, join(f.remote, 'review-link'));
    commitRemote(f);
    requireReview(f, 'review-link');
  });
}

for (const change of ['remove-execute', 'delete-executable', 'replace-symlink', 'delete-symlink']) {
  test(`old file mode still requires review: ${change}`, t => {
    const file = 'tools/ordinary.txt';
    const f = fixture(t, ({ remote, put }) => {
      if (change.includes('symlink')) {
        mkdirSync(join(remote, 'tools'));
        symlinkSync('../missing-target', join(remote, file));
      } else {
        put(remote, file, 'ordinary\n');
        chmodSync(join(remote, file), 0o755);
      }
    });
    if (change === 'remove-execute') chmodSync(join(f.remote, file), 0o644);
    else {
      rmSync(join(f.remote, file));
      if (change === 'replace-symlink') f.put(f.remote, file, 'ordinary\n');
    }
    commitRemote(f);
    requireReview(f, file);
  });
}

for (const file of ['package-lock.json', 'skills/helper/.npmrc']) {
  test(`deleted npm configuration still requires review: ${file}`, t => {
    const f = fixture(t, ({ remote, put }) => put(remote, file, '{}\n'));
    f.git(f.remote, 'rm', file);
    commitRemote(f);
    requireReview(f, file);
  });
}

test('renaming plain text into a script path requires review', t => {
  const f = fixture(t, ({ remote, put }) => put(remote, 'notes.txt', 'harmless\n'));
  f.git(f.remote, 'mv', 'notes.txt', 'scripts/runner');
  commitRemote(f);
  requireReview(f, 'scripts/runner');
});

for (const name of ['café.py', 'space name.py', 'tab\tname.py', 'quote"single\'name.py', 'line\nbreak.py', 'trailing space ']) {
  test(`review paths preserve exact characters: ${JSON.stringify(name)}`, t => {
    const file = `scripts/${name}`;
    const f = fixture(t);
    f.advance(file, 'harmless\n');
    const result = requireReview(f, file);
    assert.ok(result.output.includes(JSON.stringify(file)), result.output);
  });
}

test('an ordinary Unicode and whitespace doc path is not a false review blocker', t => {
  const file = 'docs/café "\t\ntrailing ';
  const f = fixture(t);
  f.advance(file, 'harmless\n');
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(readEvidence(result.output).status, 'prepared');
  assert.equal(readFileSync(join(f.stages()[0], file), 'utf8'), 'harmless\n');
  f.unchanged();
});

test('conflict paths preserve Unicode, quotes, tabs, newlines and trailing whitespace', t => {
  const file = 'docs/café "\t\ntrailing ';
  const f = fixture(t, ({ remote, put }) => put(remote, file, 'base\n'));
  f.advance(file, 'remote\n');
  f.put(f.source, file, 'local\n');
  f.git(f.source, 'add', file);
  f.git(f.source, 'commit', '-m', 'local conflict');
  const head = f.git(f.source, 'rev-parse', 'HEAD');
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'conflict');
  assert.ok(result.output.includes(JSON.stringify(file)), result.output);
  assert.equal(f.checks(), '');
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), head);
  assert.equal(f.git(f.source, 'status', '--porcelain'), '');
  assert.ok(evidence.notRun.every(check => !/Claude|Strict/i.test(check.label)));
  assert.match(result.stdout, /Pi-only fork maintenance/);
});

test('final evidence detects a same-HEAD switch from a Unicode whitespace branch', t => {
  const f = fixture(t);
  // Git permits Unicode whitespace in refs; trim() would alias these distinct branches.
  const original = 'concurrent-branch\u00a0';
  f.git(f.source, 'branch', '-m', original);
  f.advance();
  const result = f.run({ MUTATE_BRANCH: f.source });
  assert.equal(result.status, 1, result.output);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.source.branch, `refs/heads/${original}`);
  assert.equal(evidence.source.head, f.head);
  assert.equal(evidence.status, 'activation-blocked');
  assert.equal(evidence.stale, true);
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), f.head);
  assert.match(result.stderr, /Source branch changed during staging/);
  assert.equal(evidence.checks.at(-1).label, 'Final source identity and cleanliness');
  assert.equal(evidence.checks.at(-1).status, 'failed');
  assert.match(result.stdout.trim().split('\n').at(-1), /^Preparation summary: activation-blocked;/);
});

test('check-spawned Git inherits hook suppression even over configured hook paths', t => {
  const f = fixture(t);
  f.advance();
  const hooks = join(f.home, 'child-hooks');
  mkdirSync(hooks);
  writeFileSync(join(hooks, 'post-commit'), '#!/bin/sh\nprintf triggered >> "$HOME/child-hook-triggered"\n');
  chmodSync(join(hooks, 'post-commit'), 0o755);
  const result = f.run({
    MUTATE_HEAD: f.source,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'core.hooksPath',
    GIT_CONFIG_VALUE_0: hooks,
  });
  assert.equal(result.status, 1, result.output);
  assert.equal(readEvidence(result.output).stale, true);
  assert.equal(existsSync(join(f.home, 'child-hook-triggered')), false);
});

test('changed manifests retain local check failures without a Claude runtime prerequisite', t => {
  const f = fixture(t);
  f.advance('.claude-plugin/plugin.json', '{"changed":true}\n');
  const result = f.run({ FAIL_REPO: '1' });
  assert.equal(result.status, 1, result.output);
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'validation-failed');
  assert.ok(evidence.checks.some(check => check.label === 'Repository checks' && check.status === 'failed'));
  assert.ok(evidence.prerequisites.some(item => item.reason === 'repository checks'));
  assert.ok(evidence.checks.every(check => check.command !== 'claude'));
  assert.doesNotMatch(result.stdout, /claude plugin validate/);
  assert.ok(result.stdout.includes(`cd '${f.source}' && '${process.execPath}' '${join(f.home, '.pi/agent/lib/skill-adoption.mjs')}' check --cwd '${f.source}'`));
  f.unchanged();
});

test('a manifest renamed away does not invoke Claude during Pi-only maintenance', t => {
  const f = fixture(t);
  f.git(f.remote, 'mv', '.claude-plugin/marketplace.json', 'marketplace-backup.txt');
  commitRemote(f);
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  assert.equal(readEvidence(result.output).status, 'prepared');
  assert.ok(!f.checks().includes('claude'));
  // Fixture validators are stubs; real structural checks separately reject missing manifests.
  f.unchanged();
});

test('code review pause keeps its guard without a Claude runtime prerequisite', t => {
  const f = fixture(t);
  f.put(f.remote, '.claude-plugin/plugin.json', '{"changed":true}\n');
  f.put(f.remote, 'scripts/unreviewed.mjs', 'throw new Error("must not execute");\n');
  commitRemote(f);
  const result = requireReview(f, 'scripts/unreviewed.mjs');
  const evidence = readEvidence(result.output);
  assert.ok(evidence.notRun.every(item => !/Claude|Strict/i.test(item.label)));
  assert.ok(evidence.prerequisites.every(item => !/Claude|Strict/i.test(item.label)));
  assert.doesNotMatch(result.stdout, /claude plugin validate/);
});

test('already-current evidence explicitly records every validator not run', t => {
  const f = fixture(t);
  const result = f.run();
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'already-current');
  assert.equal(evidence.target, f.head);
  assert.equal(evidence.stage, null);
  assert.equal(evidence.stageBranch, null);
  assert.equal(evidence.notRun.length, 4);
  assert.ok(evidence.notRun.every(check => check.reason.includes('Already current')));
  assert.deepEqual(evidence.prerequisites, []);
  assert.deepEqual(evidence.checks, [{ label: 'Final source identity and cleanliness', status: 'passed' }]);
});

test('missing adoption checker records an unrun prerequisite rather than a failed check', t => {
  const f = fixture(t);
  f.advance();
  rmSync(join(f.home, '.pi/agent/lib/skill-adoption.mjs'));
  const result = f.run();
  const evidence = readEvidence(result.output);
  assert.equal(evidence.status, 'activation-blocked');
  assert.ok(evidence.notRun.some(item => item.label === 'Activation adoption check' && item.reason.includes('missing')));
  assert.ok(!evidence.checks.some(item => item.label === 'Activation adoption check'));
  assert.ok(evidence.prerequisites.some(item => item.reason.includes('adoption checker missing')));
  f.unchanged();
});

test('replays only personal commits onto upstream without merges or moving other refs', t => {
  const f = fixture(t);
  f.put(f.source, 'personal.txt', 'personal\n');
  f.git(f.source, 'add', '.');
  f.git(f.source, 'commit', '-m', 'personal patch');
  const old = f.git(f.source, 'rev-parse', 'HEAD');
  f.git(f.source, 'branch', 'keep-this-tip');
  f.git(f.source, 'config', 'rebase.updateRefs', 'true');
  f.advance();
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  const stage = f.stages()[0];
  const target = f.git(f.remote, 'rev-parse', 'HEAD');
  assert.equal(f.git(stage, 'rev-parse', 'HEAD^'), target);
  assert.equal(f.git(stage, 'log', '-1', '--format=%s'), 'personal patch');
  assert.equal(f.git(stage, 'rev-list', '--count', '--merges', `${target}..HEAD`), '0');
  assert.equal(readFileSync(join(stage, 'personal.txt'), 'utf8'), 'personal\n');
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), old);
  assert.equal(f.git(f.source, 'rev-parse', 'keep-this-tip'), old);
  assert.equal(f.git(f.source, 'status', '--porcelain'), '');
  const evidence = readEvidence(result.output);
  assert.equal(evidence.base, f.head);
  assert.equal(evidence.result, f.git(stage, 'rev-parse', 'HEAD'));
});

test('retains empty personal patches instead of silently dropping them', t => {
  const f = fixture(t);
  f.git(f.source, 'commit', '--allow-empty', '-m', 'intentional marker');
  f.advance();
  const result = f.run();
  assert.equal(result.status, 0, result.output);
  const stage = f.stages()[0];
  assert.equal(f.git(stage, 'log', '-1', '--format=%s'), 'intentional marker');
  assert.equal(f.git(stage, 'rev-parse', 'HEAD^'), f.git(f.remote, 'rev-parse', 'HEAD'));
});

test('rejects merge commits in the personal range without changing source history', t => {
  const f = fixture(t);
  f.git(f.source, 'checkout', '-b', 'side');
  f.put(f.source, 'side.txt', 'side\n');
  f.git(f.source, 'add', '.');
  f.git(f.source, 'commit', '-m', 'side');
  f.git(f.source, 'checkout', 'main');
  f.git(f.source, 'merge', '--no-ff', 'side', '-m', 'personal merge');
  const old = f.git(f.source, 'rev-parse', 'HEAD');
  f.advance();
  const result = f.run();
  assert.equal(result.status, 1, result.output);
  assert.equal(readEvidence(result.output).status, 'activation-blocked');
  assert.match(result.output, /Personal patch series contains merge commits/);
  assert.deepEqual(f.stages(), []);
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), old);
});

test('conflicted personal patch can be resolved and continued only in staging', t => {
  const f = fixture(t);
  f.put(f.source, 'shared.txt', 'personal\n');
  f.git(f.source, 'commit', '-am', 'personal conflict');
  const old = f.git(f.source, 'rev-parse', 'HEAD');
  f.advance('shared.txt', 'upstream\n');
  const result = f.run();
  assert.equal(readEvidence(result.output).status, 'conflict');
  const stage = f.stages()[0];
  assert.ok(existsSync(f.git(stage, 'rev-parse', '--path-format=absolute', '--git-path', 'rebase-merge')));
  f.put(stage, 'shared.txt', 'reconciled\n');
  f.git(stage, 'add', 'shared.txt');
  f.git(stage, '-c', 'core.hooksPath=/dev/null', '-c', 'core.editor=true', 'rebase', '--continue');
  assert.equal(f.git(stage, 'rev-parse', 'HEAD^'), f.git(f.remote, 'rev-parse', 'HEAD'));
  assert.equal(f.git(stage, 'status', '--porcelain'), '');
  assert.equal(f.git(f.source, 'rev-parse', 'HEAD'), old);
  assert.equal(readFileSync(join(f.source, 'shared.txt'), 'utf8'), 'personal\n');
});
