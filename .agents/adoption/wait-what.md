# Personal wait-what adoption record

Reviewed 2026-10-05. Owner: Jack. This record belongs to the personal Matt-skills fork, not upstream.

## Source and ownership

- Fork: `https://github.com/jchidley/mattpocock-skills.git`.
- Branch: `pi`.
- Pre-revision checkpoint: `66d2453`.
- Personal revision: `1a1ae6c`.
- Canonical implementation: [wait-what](../../skills/productivity/wait-what/SKILL.md).
- Personal terminology and explanation guidance: [jack-language](../../skills/productivity/wait-what/references/jack-language.md).
- Harness vocabulary: [pi-terms](../../skills/productivity/wait-what/references/pi-terms.md).
- Future qualification cases: [regression-scenarios](../../skills/productivity/wait-what/references/regression-scenarios.md).

The local state directory used for research is not an installation or an alternative skill source. Implementation, references, regression criteria, and the structural checker are tracked in this fork. The personal Pi package selection loads the skill from this checkout.

## Evidence and decision

The review searched 2,414 locally available native Pi history files, including explicit commands and expanded skill invocations. After deduplication and excluding a copied definition submitted for installation, it identified 27 invocations: one installation smoke check and 26 substantive explanation uses. A scan of 41 local Codex histories found no invocation candidates. Unavailable external or Windows history was not covered.

The observed explanation gaps concerned purpose, component ownership, practical consequences, unfamiliar process terms, implementation versus verification versus acceptance, and the purpose of approval questions. Some follow-up questions showed that a re-explanation had not resolved the gap. Neither a skill-file read nor a short agreement was treated as proof of successful use or comprehension.

First-person narrative from Git Epiphany and How I Learned Rust in the owner-identified `mkdocs-material-test` writing corpus supplied provisional style evidence. Quoted material, linked sources, code examples, and an explicitly LLM-assisted article were not used to infer the owner's voice. Historical writing is not authority for current machine configuration.

Decision: retain explicit-only invocation; replace the minimal re-pitch instruction with a bounded explanation-repair workflow, loaded supporting vocabulary, and an explicitly requested ad hoc revision mode. Ordinary use must not mine history, modify the skill, edit a supplied document, or resume implementation automatically.

## Qualification status

**Structurally checked; behavioral qualification remains pending.**

Passed:

- `npm run check`, including the tracked `scripts/check-wait-what.mjs`.
- `git diff --check`.
- Local Pi source-checkout loader smoke: one wait-what skill, no diagnostics, excluded from automatic model context.

Not performed:

- Installed Pi CLI end-to-end execution.
- Controlled before/after agent comparison.
- Model-specific explanation-quality evaluation.

The comparison with historical failures is inspection-based. The revision is available for explicit personal use, not certified as a behavioral improvement. Requalify affected cases after a relevant model, harness, instruction, dependency, or observed-failure change.

## Snapshot integrity

SHA-256 values identify the reviewed bytes, not their quality or future applicability:

| Snapshot | SHA-256 |
|---|---|
| Skill before revision | `d961bb37defd975c539427edb8f450cdbccdcdd552e213c1ece46676a7970905` |
| Skill after revision | `6963d5a9a170667d25c5e164a8d0c7045331521e7e9e0ecfa0f3603c2aae954e` |
| Git Epiphany prose source | `438ee62ccab77d65586aa3b595faa63b4914723ffcadfbef7d5e33c9acf83827` |
| How I Learned Rust prose source | `32f7b9d18de9997c00065479625a3e384c8b9e2f5ca53ea550a0ef575d10d389` |

Raw session neighborhoods, source-file snapshots, and the detailed private review remain under the owner's local state storage. They are intentionally not committed to a potentially public fork. This sanitized record carries the rationale and limits; it does not make private transcripts portable. Refresh it through a new dated review rather than silently changing the historical verdict.

## Personal customization: explain, then recap (7 October 2026)

Owner-requested change: keep both explanation repair and concise simplification. First explain the missing context, mechanism or correction; then finish with a plain-language takeaway in the same response. The recap summarizes the repaired explanation, introduces no new claims and preserves consequential uncertainty. A short explanation can use its final sentence as the recap, avoiding repetition. This does not invoke or depend on pstack's `bro`; that separate skill is unchanged.

The source checkout was clean at `dee91305be7256102fbaf5a3c10d750c99bde691` before this revision. The skill's pre-change SHA-256 was `6963d5a9a170667d25c5e164a8d0c7045331521e7e9e0ecfa0f3603c2aae954e`; the revised SHA-256 is `17f56439181673085af0af3b076c27b52ee3c73377b7ee2d18d710b02ca66c8f`. These identify bytes, not explanation quality. This dated addition does not replace the 5 October evidence or verdict above.

### Reapply after an upstream update

Preserve the existing personal explanation-repair workflow, references, explicit-only invocation and explanation-only scope. In `skills/productivity/wait-what/SKILL.md`, keep the following section after the re-explanation steps and before the language guidance:

```markdown
## Explain, then recap

First repair the explanation at the requested scope, using enough context and a concrete example where needed. Do not narrate your repair process or repeat points the user already understands.

Then finish with a short, plain-language takeaway stating the central point and its practical consequence. Summarize the repaired explanation, not the original reply. Introduce no new claims, preserve consequential uncertainty, and do not repeat the full explanation. Use an "In short" ending when it helps the reader find the recap. If the explanation is already short and clear, let its final sentence serve as the recap.

Do both parts in one response. Apply the simplification directly; do not invoke another skill or require a second user command.
```

Point the final re-explanation step at that recap before stopping. Keep the docs page's explain-then-recap description and the `ask-matt` route aligned. Preserve the three recap regression scenarios: a multi-part repair with a concise takeaway, uncertainty retained while shortening, and a short answer without duplicate summary furniture. `scripts/check-customizations.mjs` checks the recap contract anchors, and its tests reject their removal. Reconcile equivalent newer wording deliberately instead of replacing an entire upstream skill with an old snapshot.

Run `npm run check`, `npm test` and `git diff --check` in this fork; verify installed Pi adoption without refreshing selection or decision locks. The customization owner is also listed in `.agents/fork-maintenance.md`. Keep this recipe and the current canonical skill together when reviewing upstream conflicts.

### Validation limits

Local validation passed: `npm run check`, all 161 `npm test` cases, `git diff --check` after removing an extra EOF blank line, and installed Pi 1.0.4 adoption (102 enabled skills, zero errors). No settings, selection or decision locks changed. At the time of that validation, changes remained uncommitted and unpublished. The later linear-history migration includes this revision in the personal explanation patch.

The requested behavior and new regression cases come from the owner's current discussion. Structural checker coverage protects the retained instructions from accidental replacement; it does not prove live explanation quality. No controlled before/after model evaluation has been performed for this change. User-only selection and supporting dependencies are unchanged.
