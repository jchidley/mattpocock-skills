# User-invoked by default

This is the shared invocation policy for this personal fork. See [fork maintenance](./fork-maintenance.md) for customization ownership, checks, and staged upstream updates.

Every skill in this fork defaults to user-invoked. Model invocation is a deliberate, per-skill promotion, not a consequence of installing a collection.

## Metadata

- User-invoked: `disable-model-invocation: true` in `SKILL.md`, paired with `policy.allow_implicit_invocation: false` in `agents/openai.yaml`.
- Model-invoked, only after explicit owner selection: `disable-model-invocation: false`, paired with `policy.allow_implicit_invocation: true`. In Pi, also select the skill and add `matt/<name>` to the explicit model-invocation allowlist in the scope's adoption decision lock. Omission of a flag is not an adoption decision.

Keep both files aligned. Preserve descriptions so a later promotion can restore useful routing without reconstructing the skill. Bucket READMEs and the top-level README must reflect the actual classification. Human docs inherited from upstream identify fork-specific invocation differences with a short notice linking here, rather than repeated rewrites of upstream invocation paragraphs. The notice takes precedence over upstream automatic-invocation statements. The checked baseline is user-only; a deliberate promotion must also update the checker and the adoption decision, not bypass a failed check.

## Pi behavior

Use `/skill:<declared-name>` to explicitly invoke an enabled skill. Pi still discovers user-invoked skills and provides their commands, but excludes them from its model-advertised skill list. Neither kind loads its full instructions permanently into context.

Package selection and invocation are separate decisions. A skill not selected by personal or trusted project package settings is not enabled merely because it exists in this checkout. Routers must check the package selection, not treat the model-advertised list as exhaustive.

The invocation flag is not a filesystem security boundary. An explicitly started workflow may read the supporting instructions its steps require within the authorized task. This does not make those helpers independently available for automatic discovery and does not authorize unrelated work. A router recommendation alone never starts the recommended workflow.

Mandatory authority and safety rules remain active independently of optional collections. Optional startup routing must recommend rather than start workflows. Essential machine supporting mechanisms are not optional workflow entry.

## Supporting instructions and tools

In Pi, read declared supporting files with the available file tools. This collection's `skill-adoption.json` records supporting instruction dependencies; it does not select skills or qualify their behavior. Use `node ~/.pi/agent/lib/skill-adoption.mjs check` to validate the installed target and scope before deliberate activation. Do not invent a Skill tool. In another harness, use its documented invocation API only when actually available. Resolve paths from the collection or owning skill, not from an assumed current directory.

A workflow that needs a separately authorized action must stop at that boundary. Explicit skill invocation never grants permission for external writes, destructive operations, or privilege elevation beyond the user's actual authorization.

Merely reading `GLOSSARY.md` for vocabulary is a prose pointer, not an instruction to start domain-modeling. Active domain work remains within the scope of an explicitly requested task.
