# Current state

## Scope and ownership

This checkout is the upstream skill source under review. The bounded continuity probe, fresh-agent/adoption designs and overlap review are complete. Live integration and adoption remain unfinished and are not approved by these records. Keep upstream skill files unchanged for adoption purposes; local overrides belong to the consuming project and require a demonstrated need.

Core Park and Finalize workflows belong to `/home/jack/git/agent-skills`. Implementation there must run in a fresh Pi session at that canonical root. Fresh-agent launching belongs to the installed herdr extension, not a parallel launcher in this checkout or agent-skills. The installed package was inspected as `pi-herdr-agents` 2.0.5 at `ada6018`; recheck before integration because installation state can change.

## Settled decisions

- Pi is primary. Workers and reviewers must use authenticated OpenAI models; no other worker-provider fallback is permitted. Jev is the separately approved advisory evaluation service. Codex and Claude receive small compatibility notes, not focused testing unless requested. Cursor is not used.
- Use one upstream catalog, selective adoption and deliberate updates. Review overlaps and gaps separately from fetching updates; shorter or newer does not establish better behavior.
- Keep upstream files untouched. Override only an actually used skill that needs different behavior. Retain source repository/path, reviewed revision/date, active content target, local changes and a brief reason. A reviewed revision is not an active pin; dirty linked content needs its own hashes/diff.
- Keep Matt Handoff unchanged unless an actual naming conflict requires review. It transports a focused conversation summary and references existing artifacts; it does not reconcile project records. Do not add a third local equivalent.
- Park reconciles project records for later return, without a task-specific restart by default. Finalize reconciles records and saves targeted continuation instructions for immediate restart. Neither requires the other first.
- Keep established restart storage: project handoff location or project-specific local state, with short pointers under `~/.pi/next/`. No new `~/tmp/<project>/` convention. The owner launches target sessions manually.
- Routine authorized record updates do not require another permission round. Ask about material direction, scope or authority choices. Preserve unrelated threads and unfinished requirements rather than silently dropping them.
- Fresh-agent preparation should read source-session evidence without a full-context fork, prefill the next objective and ask only material questions. Propose thread grouping/disposition for correction; never finalize a guessed objective. Creating artifacts does not authorize launching sessions.
- Missing record homes need permission or an explicit incomplete Park result. The owner approved these two minimal records in this checkout.
- Relay remains separate. No retirement or replacement is approved. Its draft and contract files remain builder-owned. Current-state checks, bounded next actions and stale-task refusal can be reused without importing its ledger, budgets or activation machinery.

## Implemented work and validation limits

Advisory Jev checks are implemented but uncommitted and unpublished in agent-skills:

- `extensions/prompt-picker/{park.md,finalize-restart.md,jev-continuity.md}`
- `extensions/prompt-picker.test.ts`
- Corresponding README, STATUS and architecture updates.

The agent checks source-item extraction separately from the draft, then asks per-item questions for each applicable dimension before writes. Jev cannot grant approval, drop requirements or certify completeness. Send only permitted relevant non-sensitive evidence. Exact paths, identity, timestamps and counts remain code checks. Unavailable or prohibited Jev is reported and skipped without setup. Known unrelated uncertainties stay recorded; only material choices affecting the selected direction, authority or requested writes require a pause.

Retained verification after the fresh OpenAI review fixes: 20 focused picker tests, extension typechecking, instruction/entrypoint checks and diff checks passed. Candidates are explicitly drafted before evaluation/writes; only checked candidates are saved, and material revisions require rechecks. Inline fallback retains the privacy and historical-evidence boundaries. The picker runtime itself was unchanged.

The controlled probe independently extracted 50 items, then mapped all 33 parent-held-out compound obligations to that extraction. Five parent HTTP calls to `jev-1.13.0` returned 159 judgments before candidates were applied only to disposable copies. Parent verification confirmed original/core hashes, exact transmitted state/questions, response keys, saved records/pointer and the handoff's evidence-only delta. The child tool was disabled: parent bridging does not prove self-contained live child integration.

The probe found incomplete per-source projections and supplementary evidence missing from some transmitted excerpts. Those flags were reconciled locally; corrected projections were not live-rechecked. Compound subcriteria, standalone summaries/pointers and adversarial candidate mutations were not independently covered throughout. Stale/unavailable/prohibited/unreachable-reference receiving checks were scripted, not live Pi/model behavior. A receiver-harness bug was corrected and its positive control rerun. Neither this probe nor the earlier 16 judgments over five selected historical outputs certifies extraction completeness, calibration or a production automatic-save threshold. Full live-template and interactive lifecycle validation remains unfinished.

Evidence:

- `/home/jack/.local/state/agent-guidance/continuity-jev-historical-2026-10-01T17-27-45-534Z/`: historical labels, request/response and limitations.
- `/home/jack/.local/state/agent-guidance/continuity-jev-revision-2026-10-01T17-45-56Z/`: instruction before/after evidence.
- `/home/jack/.local/state/agent-guidance/continuity-openai-jev-review-20261001/REPORT.md` and `fixes-20261001T200541/`: accepted OpenAI review, fixes and final gates.
- `/home/jack/.local/state/agent-guidance/continuity-openai-probes-20261001/run-2026-10-01T20-15-57.890Z/REPORT.md`: exact requests/responses, independent inventories/mappings, checked-vs-saved hashes, flag reconciliation and simulation limits. `parent-coverage-audit.json` retains the parent's independent mapping.
- Source session: `01a0f871-6c41-7203-baa6-d4a2abfd0bb8`, under this checkout's native Pi session directory. Historical evidence, not new execution authority.
- Earlier retained context: `/tmp/skills-continuity-handoff.md`. Temporary historical evidence, not the durable record home.

The initial parking check was skipped because Jev was disabled. After the owner re-enabled it, Jev evaluated the quoted unfinished-work summary. It flagged possible completed-testing language; inspection found an unchecked future task, and a narrower recheck with that task status did not support the flag. This retry illustrates the need to supply task status and review flags against evidence. It is not a complete end-to-end workflow test or proof of extraction completeness.

## Completed designs and overlap review

- Fresh-agent preparation: first validate the existing herdr tool with explicit standalone/non-fork and interactive behavior, an authenticated OpenAI runtime and original source provenance captured before launch. Resolve canonical core procedures rather than duplicate them in roles. Any later thin command belongs in herdr and must reuse launch/runtime/watch logic, not merely ask the parent model to choose arguments. Manual target launching and existing storage remain unchanged. Design report: `/home/jack/.local/state/agent-guidance/continuity-openai-herdr-design-20261001/REPORT.md`. The OpenAI worker failed before producing evidence; the OpenAI parent completed source verification.
- Selective adoption: use one catalog and user-level Pi selection across projects; keep update discovery/review separate from application. A mutable linked checkout changes active content for all its consumers and cannot independently pin per-skill revisions. Frozen selected snapshots require explicit content/dependency targets. Adopted skills, disposition of existing dirty changes and mutable versus frozen activation remain owner choices. Design report: `/home/jack/.local/state/agent-guidance/continuity-openai-adoption-design-20261001/REPORT.md`. No settings, installs or overrides were applied.
- Overlaps: retain core workflows and Matt Handoff. Matt `code-review` advertises WIP review, but its prescribed `git diff <fixed-point>...HEAD` excludes uncommitted work. A narrow consuming-project override is a candidate only if that workflow is actually used; it was not implemented or behavior-tested. Review report: `/home/jack/.local/state/agent-guidance/continuity-openai-overlap-review-20261001/REPORT.md`.

Earlier non-OpenAI worker reports remain unaccepted leads, not completion evidence. The accepted reviews are OpenAI/context-isolated, not cross-family independent. The persistent OpenAI probe specialist has stopped. No launcher, installation, override, commit, publication, cleanup or target execution was performed by these follow-ups.

## Preserved work and separate projects

This session did not author the existing Matt skill, diagnosing-bugs/router/docs, README/changelog, package/check-script, AGENTS conversion or CLAUDE removal changes. Preserve that dirty work; do not infer validation, acceptance or publication authority for it. Agent-skills also contains unrelated dirty work which is outside this scope. Inspect current Git diffs before any future edit or commit.

Drskill has an existing separate Windows continuation pointer: `C:/Users/jackc/.pi/next/drskill-reconcile-140516.md`. Use it rather than duplicating its plan here. Its current existence and installation state were not revalidated in this session. Possible pstack adoption is also separate and unapproved. Neither Refocus non-use nor prior Matt Handoff experiments establish a preferred replacement workflow.

See [TASKS.md](TASKS.md) for unfinished work. No commit, publication, cleanup, Relay change or next-task launch is authorized by these records.
