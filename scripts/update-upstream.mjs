#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createRunner, nulPaths, changedFiles, reviewFiles, runCheck, finishEvidence, displayPaths, quote,
} from './lib/fork-updater.mjs';

const owner = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'));
const source = realpathSync(process.cwd());
const { run, git, gitRaw, gitPath } = createRunner(() => source);
const adoption = join(homedir(), '.pi', 'agent', 'lib', 'skill-adoption.mjs');
const evidence = {
  status: 'validation-failed',
  source: { path: source, head: null, branch: null },
  target: null,
  base: null,
  result: null,
  stage: null,
  stageBranch: null,
  checks: [],
  notRun: [
    { label: 'Repository checks', reason: 'Staging checks not reached.' },
    { label: 'Regression tests', reason: 'Staging checks not reached.' },
    { label: 'Diff whitespace checks', reason: 'Staging checks not reached.' },
    { label: 'Activation adoption check', reason: 'Staging checks not reached.' },
  ],
  prerequisites: [],
};
let initialHead;
let initialBranch;
let stage;

function sourceBranch() {
  const result = run('git', ['symbolic-ref', '--quiet', 'HEAD']);
  if (result.ok) return result.stdout.replace(/\n$/, '');
  if (result.status === 1) return null; // Detached HEAD is an identity, not a guessed branch.
  throw new Error('Cannot determine source branch identity.');
}

function assertClean() {
  if (gitRaw(['status', '--porcelain=v1', '-z', '--untracked-files=all'])) {
    throw new Error('Source checkout must be clean, including untracked files. Save your changes before retrying.');
  }
  for (const state of ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'sequencer', 'BISECT_LOG']) {
    if (existsSync(gitPath(['rev-parse', '--path-format=absolute', '--git-path', state]))) {
      throw new Error(`Source has an ongoing merge/rebase or other Git operation (${state}). Finish it before retrying.`);
    }
  }
}

function block(status, message, label = status) {
  evidence.status = status;
  evidence.prerequisites.push({ label, reason: message });
  throw new Error(message);
}

function check(command, args, cwd, label) {
  evidence.notRun = evidence.notRun.filter(item => item.label !== label);
  return runCheck(run, evidence, command, args, cwd, label);
}

function main() {
  if (source !== owner || realpathSync(gitPath(['rev-parse', '--show-toplevel'])) !== source) {
    block('scope-blocked', 'Run this command from the canonical source repository root owning this updater.');
  }
  evidence.source.head = git(['rev-parse', 'HEAD']);
  evidence.source.branch = sourceBranch();
  try {
    assertClean();
  } catch (error) {
    block('activation-blocked', error.message, 'source state');
  }
  initialHead = evidence.source.head;
  initialBranch = evidence.source.branch;
  // Remote output is deliberately suppressed by the shared runner, even on success.
  if (!run('git', ['remote', 'get-url', 'upstream']).ok) {
    throw new Error('The upstream remote must have a fetch URL.');
  }
  console.log('Fetching verified upstream remote: upstream');
  git(['fetch', 'upstream']);
  git(['remote', 'set-head', 'upstream', '--auto']);
  const ref = gitPath(['symbolic-ref', '--quiet', 'refs/remotes/upstream/HEAD']);
  if (!ref.startsWith('refs/remotes/upstream/')) throw new Error(`Unexpected upstream default ref: ${ref}`);
  const target = git(['rev-parse', '--verify', `${ref}^{commit}`]);
  evidence.target = target;
  if (git(['rev-list', '--count', `${initialHead}..${target}`]) === '0') {
    evidence.status = 'already-current';
    evidence.notRun.forEach(item => { item.reason = 'Already current; no stage or validators needed.'; });
    console.log('Already up to date: no upstream-only commits. No staging worktree created.');
    return;
  }
  const base = git(['merge-base', initialHead, target]);
  evidence.base = base;
  if (git(['rev-list', '--count', '--merges', `${base}..${initialHead}`]) !== '0') {
    block('activation-blocked', 'Personal patch series contains merge commits. Reconcile it into a linear series before rebasing.', 'linear history');
  }
  const id = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const branch = `update-upstream/${id}`;
  const candidate = join(dirname(source), `${basename(source)}-upstream-${id}`);
  git(['worktree', 'add', '-b', branch, candidate, initialHead]);
  stage = candidate;
  evidence.stage = stage;
  evidence.stageBranch = branch;
  console.log(`Staging worktree: ${JSON.stringify(stage)}\nStaging branch: ${branch}`);
  const rebase = run('git', ['rebase', '--no-autostash', '--no-autosquash', '--no-update-refs', '--no-rebase-merges', '--no-fork-point', '--no-gpg-sign', '--reapply-cherry-picks', '--empty=keep', '--onto', target, base], stage);
  if (rebase.stdout) process.stdout.write(rebase.stdout);
  if (rebase.stderr) process.stderr.write(rebase.stderr);
  if (!rebase.ok) {
    const conflicts = nulPaths(gitRaw(['diff', '--name-only', '-z', '--diff-filter=U'], stage));
    block(conflicts.length ? 'conflict' : 'validation-failed', conflicts.length
      ? `Rebase conflicts retained in staging:\n${displayPaths(conflicts)}\nResolve them in the staging worktree, continue the rebase with hooks disabled, then rerun its checks.`
      : 'Staging rebase failed; worktree retained for inspection.');
  }
  evidence.result = git(['rev-parse', 'HEAD'], stage);
  const changes = changedFiles(gitRaw, initialHead, stage);
  const files = reviewFiles(changes, stage, gitRaw);
  if (files.length) {
    block('review-required', `Review changed validation/executable code before running staging checks:\n${displayPaths(files)}\nNo upstream code was run. After review, run the complete recovery checks in the retained staging worktree.`);
  }
  const validationBlockers = [];
  const activationBlockers = [];
  if (!check('npm', ['run', 'check'], stage, 'Repository checks')) validationBlockers.push('repository checks');
  if (!check('npm', ['test'], stage, 'Regression tests')) validationBlockers.push('regression tests');
  if (!check('git', ['diff', '--check', initialHead], stage, 'Diff whitespace checks')) validationBlockers.push('diff whitespace checks');
  if (!existsSync(adoption)) {
    console.error(`Activation blocker: installed adoption checker missing at ${adoption}`);
    evidence.notRun.find(item => item.label === 'Activation adoption check').reason = `Installed checker missing at ${adoption}.`;
    activationBlockers.push('activation: adoption checker missing');
  } else if (!check(process.execPath, [adoption, 'check', '--cwd', source], source, 'Activation adoption check')) {
    activationBlockers.push('activation: adoption check failed');
  }
  for (const reason of validationBlockers) evidence.prerequisites.push({ label: 'validation', reason });
  for (const reason of activationBlockers) evidence.prerequisites.push({ label: 'activation', reason });
  if (validationBlockers.length || activationBlockers.length) {
    evidence.status = activationBlockers.length ? 'activation-blocked' : 'validation-failed';
    throw new Error(`Staging blocked: ${[...validationBlockers, ...activationBlockers].join('; ')}.`);
  }
  evidence.status = 'prepared';
}

function recovery() {
  if (!stage) return;
  console.log(`Retained staging worktree: ${JSON.stringify(stage)}
Inspect: git -C ${quote(stage)} status
Review: git -C ${quote(stage)} diff ${quote(initialHead)}
Recheck local gates (only after code/configuration review): cd ${quote(stage)} && npm run check && npm test && git diff --check ${quote(initialHead)}
Recheck activation baseline in ORIGINAL checkout: cd ${quote(source)} && ${quote(process.execPath)} ${quote(adoption)} check --cwd ${quote(source)}`);
  console.log('This is Pi-only fork maintenance. Repository checks retain structural manifest checks; Claude runtime validation is not required and Claude compatibility is not established.');
  console.log('Conflicts: resolve and git -c core.hooksPath=/dev/null rebase --continue in staging. Integrate only a completed, reviewed rebase; preserve the old tip before replacing the source branch.');
  console.log('Recheck source branch, HEAD, and cleanliness against preparation evidence before integration. Any further stage edits invalidate prior checks.');
  console.log('Only staging commits were replayed. Nothing was applied to the source checkout, installed, or pushed.');
}

try {
  main();
} catch (error) {
  console.error(error.message);
  if (!evidence.prerequisites.length) evidence.prerequisites.push({ label: 'preparation', reason: error.message });
  process.exitCode = 1;
} finally {
  if (initialHead) {
    try {
      if (git(['rev-parse', 'HEAD']) !== initialHead) throw new Error('Source HEAD changed during staging. Do not integrate this result until reviewed.');
      if (sourceBranch() !== initialBranch) throw new Error('Source branch changed during staging. Do not integrate this result until reviewed.');
      assertClean();
      evidence.checks.push({ label: 'Final source identity and cleanliness', status: 'passed' });
    } catch (error) {
      console.error(`Concurrent source change blocker: ${error.message}`);
      evidence.checks.push({ label: 'Final source identity and cleanliness', status: 'failed' });
      evidence.status = 'activation-blocked';
      evidence.stale = true;
      evidence.prerequisites.push({ label: 'source identity', reason: error.message });
      process.exitCode = 1;
    }
  } else {
    evidence.notRun.push({ label: 'Final source identity and cleanliness', reason: 'Initial source gate did not establish a clean identity.' });
  }
  recovery();
  finishEvidence(evidence);
}
