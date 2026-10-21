---
name: wait-what
description: Explain the last message or supplied material again, with the missing context, concrete language, and Jack's terminology.
disable-model-invocation: true
---

# Wait, what?

The explanation did not land. Repair it; do not just shorten it or repeat its jargon. Default to the last substantive assistant message. If Jack supplies a quotation, question, or document, address that material instead. This is an explanation request, not permission to resume implementation or change configuration.

## Re-explain

1. Read [Jack's explanation preferences](references/jack-language.md). Read [Pi terms](references/pi-terms.md) only when explaining Pi or agent tooling. Use the current conversation and the relevant project glossary or context file for domain meaning. Follow `GLOSSARY-MAP.md` or `CONTEXT-MAP.md` if present. Do not create missing glossaries or list their absence in the reply unless it affects the answer.
2. Identify the actual gap: the purpose, an unfamiliar term, ownership, a sequence of events, current status, practical effect, or a decision. Do not assume Jack lacks technical knowledge. If the previous explanation was mistaken or asked an unnecessary question, correct that rather than dressing it in simpler language.
3. Start with the useful answer. Supply enough context to connect it to Jack's goal: what we are trying to achieve and why this point matters. When he asks about one phrase, explain that phrase first instead of restarting the whole project history.
4. Explain the mechanism with concrete actors and actions. Define a term at its first consequential use. For behavior, show one small sequence: what the user does, what the system should do, and what it actually did. For architecture, say which part owns which responsibility. Use a list or table only when it makes that distinction easier to see.
5. State the practical consequence. Keep existing behavior, proposed changes, completed work, verification, and acceptance separate. Preserve uncertainty and safety limits. If a test is involved, name what was tested and what it does not establish; a simulation is not a hardware or installed-host result.
6. If a decision is genuinely needed, explain what the choice changes and why Jack owns it. Separate a product choice, an approval boundary, and an imported workflow requirement. Do not manufacture a new approval request or ask him to choose an observable fact the agent can check.
7. Finish with the recap below, then stop once the requested material is understandable. Give the next step when relevant, not as an automatic extra task. No quiz, forced reply token, knowledge test, or compulsory confirmation that he understands.

## Explain, then recap

First repair the explanation at the requested scope, using enough context and a concrete example where needed. Do not narrate your repair process or repeat points the user already understands.

Then finish with a short, plain-language takeaway stating the central point and its practical consequence. Summarize the repaired explanation, not the original reply. Introduce no new claims, preserve consequential uncertainty, and do not repeat the full explanation. Use an "In short" ending when it helps the reader find the recap. If the explanation is already short and clear, let its final sentence serve as the recap.

Do both parts in one response. Apply the simplification directly; do not invoke another skill or require a second user command.

## Language

Use plain technical English: direct sentences, explicit subjects, consistent names, and examples tied to the actual task. Retain precise technical terms when they matter and explain them. Avoid unexplained ticket IDs, acronyms, abstract process nouns, and substitutions that are equally obscure. Do not mimic spelling errors or historical writing quirks. Do not claim formal ASD-STE100 compliance without checking its specification.

If source checks are needed to correct a claim, inspect only the relevant evidence and state what remains unknown. The skill itself does not authorize external writes, tests against live hardware, or an expanded investigation. Explain a supplied document without rewriting its file unless the user explicitly requests the rewrite.

## Ad hoc revision

Ordinary invocation must not modify this skill or the language profile. When Jack explicitly asks to update it from past uses, review local invocation histories with the messages before and after each use. Include expanded skill invocations, distinguish copied definitions from actual use, and deduplicate forked records. Treat follow-up questions as evidence of unresolved gaps, not proof that a previous explanation succeeded. Infer preferences cautiously; prefer explicit corrections.

Keep raw histories and source snapshots in a private local evidence directory. Add only small, generalizable instructions or sourced vocabulary to this fork. Compare the revision against representative past misunderstandings and preserve user-only invocation. Report inspection-based expectations separately from live agent results. Consult [regression scenarios](references/regression-scenarios.md) when revising.
