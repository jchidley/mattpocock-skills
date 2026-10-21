# Maintaining the personal fork

This fork keeps upstream history unchanged with a small, linear personal patch series on top. Keep `main` as a clean upstream mirror and `pi` as the customized branch. Fast-forward `main` from Matt's upstream; rebase the personal commits onto that tip. Do not merge upstream into `pi`. The owner authorized replacing the old merge-based history in October 2026; its backup remains available locally. The fork-specific files are the policy and evidence owners, not a second installation.

## What the owner needs to remember

Ask the coding agent in this project:

> Update this fork from upstream and keep my customizations.

That requests the full local update, not just a fetch or a list of commands. The agent owns the procedure below: inspect retained staging work first, preserve local work, prepare or reuse a compatible stage, review changes, resolve conflicts where intent is clear, run the checks, commit the reviewed result, and replace the original branch with the reviewed rebased tip only after the activation gates pass.

Do not hand this checklist back to the owner. Ask only when a missing answer changes the customization intent or a separately controlled action needs approval. Do not commit unrelated work merely to satisfy the clean-checkout gate. If a prerequisite is unavailable, preserve the stage and explain the concrete blocker and the smallest decision needed. Report the final commit, checks, and whether the live branch was updated. Pushing is a separate request.

This is direct repository maintenance under the owner's update request, not a new optional skill or automatic workflow. The command below is an implementation helper, not something the owner has to memorize.

## Customization owners

| Difference | Owner |
| --- | --- |
| Explicit invocation and supporting-read boundaries | `.agents/invocation.md`; aligned flags in each `SKILL.md` and `agents/openai.yaml` |
| Pi package exports | `package.json` |
| Selection-aware routing and prerequisite checks | `skills/engineering/ask-matt/SKILL.md` |
| Nontrivial software diagnosis only | `skills/engineering/diagnosing-bugs/SKILL.md` |
| Personal explanation repair and same-response concise recap | `skills/productivity/wait-what/`; reapplication recipe in `.agents/adoption/wait-what.md` (7 October 2026) |
| Supporting dependencies and qualification limits | `skill-adoption.json` |
| Historical adoption rationale | `.agents/adoption/` |
| Historical project continuity | `STATUS.md` and `TASKS.md` |

Keep upstream docs paragraphs unchanged where the difference is invocation policy alone. Add the same short fork notice with the native command and an absolute link to `.agents/invocation.md`. The notice takes precedence over upstream automatic-invocation statements. Keep actual behavior differences in the relevant docs: `ask-matt`, `diagnosing-bugs`, and `wait-what`. Do not overwrite dated adoption verdicts to make a newer update appear qualified.

## Check the customization layer

From this checkout's root:

```bash
npm run check
npm test
```

`npm run check` combines customization invariants, version alignment, prose policy, and the existing wait-what check. The customization checker includes new upstream skills, not just a fixed list of the original skills. `npm test` exercises the checker and update command against local temporary fixtures without contacting upstream or modifying installed settings.

These checks verify structure and command behavior. They do not establish explanation quality, imported-workflow compatibility, model qualification, or live hardware behavior.

## Prepare an upstream update

Commit intended local work first, then run from the canonical checkout root:

```bash
npm run update:upstream
```

The command requires a clean checkout with no merge, rebase, cherry-pick, revert, sequencer, or bisect in progress. It records source branch and HEAD, fetches `upstream`, finds the common base with its advertised default branch, and rebases only the personal commits onto that target in a unique sibling staging worktree. A personal range containing merge commits is blocked instead of silently flattened. It logs only the remote name, never its URL or remote-command diagnostics. Replayed staging commits receive new IDs. Rebase disables autostash, autosquash, update-refs, merge replay and signing; it retains empty patches and reapplies cherry-picked commits so decisions are explicit. It never auto-resolves semantic conflicts, updates the live branch or other local branches, installs resources, refreshes decision locks, or pushes.

Before starting another preparation, inspect and reconcile retained stages read-only against the current source branch, HEAD, and target. The helper creates unique stages; it does not find, reuse, or remove earlier ones. Preserve any work and obtain separate cleanup authorization.

If the fork already contains upstream, the command reports that and creates no worktree. If a rebase conflicts, it retains the staging worktree and reports the files. Resolve them there, preserving the owners above, stage the resolutions, and run `git -c core.hooksPath=/dev/null rebase --continue` until the rebase completes. Rebase ours/theirs meanings differ from merge; inspect intent, not labels. Then run every gate again. Do not blindly choose all ours or all theirs.

Repository checks run in staging only after the executable/configuration review gate permits them. Changes are read as NUL-delimited raw Git records with rename detection disabled: both the deleted source and added destination are classified. Old and new modes, deletions, executable bits, symlinks (including dangling links), script paths and case-insensitive extensions, old and new shebangs, nested package metadata, npm configuration, and lockfiles all participate. Only a version-only change to existing valid package metadata bypasses metadata review. Conflict and review paths are displayed as JSON strings to preserve unusual characters. Pathname/ref output with invalid UTF-8 blocks preparation before checks and retains any created stage; valid Unicode, including literal U+FFFD and BOM, is preserved. Blob contents are not subject to pathname validation. Local Git errors retain stderr; remote output and error arguments stay suppressed.

Changed code is retained for manual review before execution. Repository hooks are disabled for direct staging Git operations and Git processes launched by checks. This is not a sandbox: trusted local Git configuration, filters, npm configuration, and reviewed check commands can still have side effects. The read-only installed Pi adoption check runs against the original checkout and its actual trusted scope. It checks the current activation baseline; it does not simulate the new content as installed. Before live application, separately inspect the staged diff, new dependencies, exact enabled selections, and side effects against the last qualified configuration.

This is a personal Pi-only fork: the owner does not use Claude Code. Claude runtime/plugin validation, including the unsupported `--strict` flag, is not a preparation or activation gate. Keep the existing structural manifest, promoted-skill, and version checks in `npm run check`; do not remove upstream packaging files merely because Pi does not use them. These checks do not establish Claude compatibility. If Claude plugin distribution is explicitly requested later, assess and validate that separate target runtime then.

## Shared primitives and preparation evidence

`scripts/lib/fork-updater.mjs` is a reviewed, byte-identical vendored copy of `/home/jack/git/agent-skills/harness/fork-updater.mjs`. The adapter uses it for subprocess hook protection, remote-output suppression, raw path/change parsing, file review, checks, quoting, and evidence display. Collection scope, customization rules, check commands, and Pi-only maintenance policy remain owned here. Runtime does not import from a neighboring checkout. Synchronize reviewed canonical changes and `scripts/lib/fork-updater.sha256` together; never edit just the vendored implementation. `npm test` guards its digest and copies both files into offline fixtures. A digest proves distribution consistency, not workflow qualification.

The helper prints a JSON `Preparation evidence:` record and a generated summary only after the final source HEAD, branch, cleanliness, and pending-operation check. Evidence includes source identity, upstream target commit, common base, completed rebased result, retained stage and branch, passed/failed checks, checks not run with reasons, and outstanding prerequisites. States are `already-current`, `conflict`, `review-required`, `scope-blocked`, `validation-failed`, `activation-blocked`, and `prepared`. Wrong-root invocation is `scope-blocked`; Matt otherwise owns the entire repository, so there is no component scope gate. Dirty source or pending Git operations block activation. Failed Git preparation commands are `validation-failed`, not adoption failures. When validation and activation both fail, activation takes status precedence and all failures remain recorded. Later passing checks never erase earlier failures. Concurrent source changes set `stale: true` and `activation-blocked`, even if staging checks passed. The shared human summary also reports stale evidence, checks not run, and outstanding prerequisite counts. `prepared` means a completed rebased stage is ready for review, not integrated or qualified for live activation.

The helper collects repository, regression, whitespace, and adoption failures rather than stopping at the first validator failure. It does not execute staging checks at all after a conflict or code-review pause. Recovery commands are printed for each retained stage. After completing a conflicted rebase or reviewing changed code/configuration, run every applicable gate, including adoption against the original checkout:

```bash
# Set these from preparation evidence, not from the current shell directory.
SOURCE='/absolute/original/checkout'
STAGE='/absolute/retained/stage'
BASE='<recorded-source-HEAD>'
cd "$STAGE" && npm run check && npm test && git diff --check "$BASE"
cd "$SOURCE" && node ~/.pi/agent/lib/skill-adoption.mjs check --cwd "$SOURCE"
```

After conflict resolution and rebase completion, inspect changes to `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` along with the rest of the diff, and rerun structural checks. Missing adoption tooling remains a blocker; unavailable Claude tooling does not block this Pi-only procedure. Keep recovery results with the stage. Every subsequent stage edit invalidates prior checks; rerun the affected gates and review the final staged content before integration.

## Complete local integration

The agent completes these steps under the owner's update request, but only after review and all activation prerequisites are satisfied:

1. Verify the staging rebase is complete and clean, with no personal merge commits and with the recorded upstream target as an ancestor. Review the personal series using `git log <target>..HEAD` and `git range-diff <base>..<old-tip> <target>..HEAD`. Fold deliberate repairs into the owning patch using fixup/autosquash rather than accumulating update-only commits.
2. Recheck that the original checkout is still clean, has no pending Git operation, and its branch and HEAD match the recorded source identity. Stale preparation evidence must not authorize integration.
3. Preserve the original tip under a unique backup branch. Fast-forward local `main` to the recorded target only if it is still an ancestor and is not checked out elsewhere; never reset a divergent `main`. In the clean original checkout, detach at the reviewed tip, replace only its recorded personal branch using `git update-ref <branch> <new-tip> <recorded-old-tip>`, and switch back to it. The compare-and-swap must fail if the source ref changed. This is intentional local history replacement, not a fast-forward of `pi`. Never use a destructive reset to discard work.
4. Recheck installed selection and command discovery. This is follow-up evidence, not a substitute for the pre-activation gate.
5. Push only when separately authorized. The first publication uses `git push -u origin pi`; subsequent rebases normally need `--force-with-lease=refs/heads/pi:<verified-remote-old-tip>`, never unconditional force. Do not force-push `main`. Remove retained worktrees only when their work is safely preserved and cleanup is authorized.

If existing Pi decision locks fail, retain the stage. Report the actual drift and obtain approval for any machine-wide configuration changes. Do not silently bless it merely because this update introduced no additional errors.

## Personal patch boundaries

Keep focused patches for repository policy and continuity, explicit Pi invocation and routing, diagnosis scope, personal explanation repair, and fork maintenance. Keep each change's docs and tests with its implementation. Amend the owning patch when practical; split only for genuinely distinct responsibilities. Matt's upstream commits, including his merges, remain unchanged. Only the personal range must be linear.
