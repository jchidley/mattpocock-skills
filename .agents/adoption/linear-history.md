# Linear personal patch series

The owner requested fast-forward upstream tracking and a clean, maintainable personal history, explicitly authorizing local restructuring on 21 October 2026. This supersedes the former instruction to merge upstream and never replay the original eight commits.

## Preserved history

- Original `pi` tip: `dee91305be7256102fbaf5a3c10d750c99bde691`.
- Full snapshot including the eight pending explain-then-recap files: `89b90e84bfaf37470e411b1cb24035bc8c0a58b7`.
- Recovery snapshot is preserved outside the repository in `~/.local/state/pi-baseline-reconciliation-20261021/matt-before-cleanup.bundle`. The verified bundle includes the original `pi` tip and full pending-change snapshot. Temporary backup refs can be removed after integration.
- Three older retained worktrees were clean and their tips were ancestors of that snapshot. They were not removed or rewritten during preparation. Cleanup was subsequently authorized once their work was incorporated.
- The temporary reconciliation merge is included in that recovery bundle, not in the final personal series.

The new series is based on Matt's `5beb35b040e3de97e54fa9e386d7e42d15c295c2`. Upstream commits are unchanged; only the personal layer is reconstructed. The previous twelve personal non-merge commits, upstream integration merge and pending recap are organized by responsibility rather than replayed chronologically.

## Content reconciliation

- Preserve the upstream router's requirement to read a candidate skill before recommending skipped steps, plus the personal selection and qualification boundaries.
- Replace upstream's `AGENTS.md` symlink and `CLAUDE.md` with one regular `AGENTS.md`, retaining the new triage-label and scope references.
- Keep current upstream installation prose and commands, not older fork wording accidentally retained by the three-way merge.
- Retain upstream's wizard, mutation-verification, tracker, teaching, review and chief-of-staff changes.
- Update the beta chief-of-staff bucket listing to describe its upstream wiki behavior.
- Treat `docs/agents/` as agent reference documentation, while continuing to reject unarchived docs for non-promoted skills.
- Keep the vendored shared updater and its digest unchanged. Rebase policy lives in this repository's adapter, docs and regression tests.

## Activation limitation

Preparation found existing installed Pi 1.3.0 adoption drift: enabled commands and package selections differ from the decision lock; agent-skills entries name undeclared `magistrate-sittings` and `spider-cli` dependencies. No selection, settings, or decision lock was refreshed. This initially blocked replacing the live `pi` branch, even though repository checks passed. The original checkout was preserved while the installed baseline was reviewed.

The local upstream-tracking `main` may advance only by fast-forward; `pi` intentionally needs reviewed history replacement after rebase. Publishing and any later force-with-lease push require separate authorization. Structural tests do not establish live workflow qualification or explanation quality.

## Baseline reconciliation

The owner authorized reviewing and reconciling the installed baseline rather than waiving its gate. Review proved the command and package-selection drift was exactly one replacement: the installed Herdr package changed `orchestrate` to `pi-herdr-agents`. Only that path and the corresponding command digest changed in the personal decision lock. Settings, trust, skill selections and the empty model-invocation allowlist remained unchanged.

The `magistrate-sittings` warnings came from a historical script path in a transitive reference document, not an invocation. The adoption checker now distinguishes standalone slash commands from paths and URLs, while regression tests retain detection of real missing dependencies. The two actual named `spider-cli` routes gained supporting-read metadata, not execution permission. The focused maintenance fix is agent-skills commit `14f9bc739af03fa8aee2048d81b585dee0fa1c8a`; only its reviewed adoption helper was copied into the installed helper directory. The existing runtime resolver was not replaced.

Before Matt activation, the installed adoption checker passed in agent-skills, Matt and pstack contexts: 102 enabled skills, zero errors. Prepared Matt instructions and metadata also passed with the proposed baseline before deployment. The helper suite passed 139 tests with five skips when the temporary extension fixture was given the existing dependency directory through `NODE_PATH`; no packages were installed. The separate cross-family reviewer stalled and was cancelled, so it supplied no completed review. Parent source and regression review supplied the final inspection. This establishes structural consistency, not behavioral qualification.
