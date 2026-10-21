## What it does

`wait-what` repairs an explanation that did not land. It supplies the missing purpose, terminology, mechanism, status, or practical consequence. It does not just compress the same jargon into fewer words. It explains what was missing, then ends with a concise, plain-language recap of the repaired explanation.

This fork adds a small explanation guide grounded in local invocation history and selected personal writing. General English guidance lives in the skill. Supporting references contain Pi vocabulary and provisional personal language preferences. They load on invocation, not in general model context.

## When to reach for it

Explicitly invoke `/skill:wait-what` in Pi. Automatic selection is disabled.

| Situation | What it explains |
|---|---|
| The preceding reply lost you | The missing context and substance of that reply |
| You quote one confusing phrase | That phrase first, rather than a fresh project history |
| You name a document | The document's meaning and practical purpose, without editing its file |
| You explicitly ask to revise the skill from past uses | A bounded history review and instruction update, separate from normal explanation |

## Repair, not compression

The leading word is **wait**. A confusing answer is not necessarily too long. It may name an internal mechanism before explaining its job, hide the actual decision, conflate completed implementation with an accepted package, or repeat a mistaken claim.

The revision asks the agent to identify that gap, explain concrete actors and actions, and preserve uncertainty. When behavior is the issue, a small sequence shows what the user does, what should happen, and what did happen.

## Explain, then recap

The explanation builds understanding; the recap gives you the point to retain. Both arrive in one response, so you do not need a second simplification command. The recap states the central point and its practical consequence without new claims or lost caveats. For an already short explanation, the final sentence can be the recap rather than repeating the answer under another heading.

## Language and context

The personal guide uses first-person passages from Git Epiphany and How I Learned Rust, plus observed misunderstandings and explicit corrections in local sessions. It is a provisional explanation guide, not a personality model or an assessment of technical knowledge. Quoted material and LLM-assisted pages are not evidence of the user's voice.

Current project definitions take precedence over general vocabulary. Missing glossary files do not block the skill: it uses the conversation and relevant project context, defining important terms inline. It does not create a new glossary automatically.

The English guidance is plain technical English. This fork does not claim formal ASD-STE100 compliance without verification against that specification.

## Common questions

**Why are you asking me to confirm a test seam?**

The explanation should name which interfaces the tests exercise, what their results establish, and why confirmation is being requested. A product choice, safety approval, and imported workflow convention are different things. Rewording "seam" as "boundary" alone does not answer the question.

**Does implemented mean complete?**

Not necessarily. The skill separates existing code, tested behavior, and acceptance of a particular package. It should say what remains without restarting already completed work or transferring old acceptance to a new artifact.

**What does a term such as supported correction actually mean?**

The answer should name the concrete alternatives and prerequisites relevant to the task. Replacing it with another abstract phrase is not a repair.

**Do I need to ask for a simpler version afterwards?**

The skill now includes the plain-language takeaway after repairing the explanation. The explanation can take the space needed to resolve the gap; the ending is concise. If the reply is already short and clear, it does not need a separate summary.

**Does every invocation inspect my history or change the skill?**

No. Ordinary use only explains. An explicit revision request can review earlier uses, retaining raw histories and snapshots in private local evidence. Only generalizable instructions enter the fork. Follow-up questions are evidence of remaining gaps, not automatic proof that a re-explanation worked.

## It's working if

- You can identify what the explanation means for your actual task.
- Important terms have concrete definitions or a worked example.
- The answer distinguishes what exists, what changed, what was verified, and what remains unknown.
- An incorrect prior claim is corrected rather than made more readable.
- The ending gives you a concise takeaway from the corrected explanation, preserving caveats that affect its meaning.
- A short answer does not repeat itself just to add a recap.
- A request to explain does not silently become implementation or configuration work.

These are acceptance criteria, not a claim that this revision has passed live model evaluation. The local historical comparison is inspection-based; new models and harnesses need behavioral qualification.

## Where it fits

`wait-what` is a standalone conversation repair skill. Use it without adopting a larger workflow. For choosing another workflow, [ask-matt](https://aihero.dev/skills-ask-matt) remains the collection router. [grill-with-docs](https://aihero.dev/skills-grill-with-docs) serves a different purpose: developing a project's shared language through an explicit interview.
