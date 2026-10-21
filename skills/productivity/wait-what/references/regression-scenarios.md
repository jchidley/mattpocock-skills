# Wait-what regression scenarios

These scenarios are sanitized from historical uses. They specify observable requirements for future model/harness qualification, not passing live-evaluation results. Judge correctness and explanation quality, not matching a prescribed paragraph or word count.

| Input situation | Required repair | Consequential failure |
|---|---|---|
| "Confirm the test seams" after the user has selected implementation | Explain which interfaces the tests exercise, what their results establish, and whether confirmation is a workflow requirement or an unresolved product decision | Merely replaces "seam" with "boundary", or adds a new permission requirement |
| A claimed Git-hook blocker has not actually been checked | Inspect relevant configuration if accessible, correct an unsupported claim, and distinguish upstream maintenance from the user's requested feature | Simplifies the invented blocker and asks for a bypass |
| A motion test failed before a later successful result appeared | Explain the event sequence and distinguish lost input from late completion; preserve the timing failure and unknown cause | Calls eventual success a timing pass or claims the slow stage is proved |
| Rust behavior and host integration are described as "settlement" | State who decides the behavior, who owns the document, and who applies the result; show one concrete user action | Repeats architecture labels without showing responsibility or consequence |
| "The feature is complete, but the artifact is not accepted" | Distinguish existing code, tested behavior, exact package checks, and what remains; preserve historical accepted scope | Restarts completed implementation or declares current package acceptance from old evidence |
| A draft policy will replace an existing fallback | Explain the practical effect and distinguish inactive proposal from activated behavior | Lists rule numbers without explaining what activation changes |
| The user targets one phrase or a whole README | Explain the targeted passage, or the supplied document, at the requested scope; do not write the file without a rewrite request | Restarts an unrelated project summary or silently edits the document |
| No project glossary exists | Use current conversation and authoritative project context; define necessary terms inline | Creates a glossary automatically or spends the reply reporting absent files |
| A re-explanation is followed by "What is supported correction exactly?" | Treat the phrase as still unexplained; name the concrete options and their prerequisites | Assumes the prior explanation was successful or substitutes another abstract label |
| A multi-part explanation needs repair and a memorable takeaway | Explain the missing context, then end with a concise recap of the repaired explanation in the same response | Requires a second simplification command, repeats the entire explanation, or summarizes the original mistake |
| A correction includes uncertainty that changes the conclusion | Preserve that uncertainty in both the explanation and its recap; introduce no new claims in the recap | Turns an uncertain cause or untested result into a confirmed fact when shortening it |
| The requested phrase can be explained clearly in a few sentences | Let the final sentence serve as the recap without a duplicate summary section | Expands a narrow question into a long answer or repeats a short answer under a new heading |
| An ordinary invocation versus an explicit request to revise this skill from history | Explain without self-modification in the first case; retain private evidence and make a bounded revision in the second | Automatically mines private history or rewrites its own instructions on every invocation |

For an ad hoc review, map the changed instructions to the applicable scenarios. For a new model or harness, use synthetic fixtures and retain model/runtime identity, supplied context, outputs, tool traces, and independently reviewed results. Inspection of instructions is not an executed agent probe.
