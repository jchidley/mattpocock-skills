# Plain terms for Pi explanations

Use these distinctions when they are relevant. This is vocabulary, not executable configuration or a claim that a workflow has been qualified.

| Term | Plain explanation |
|---|---|
| Model | The AI that interprets the request and proposes or takes actions through available tools |
| Pi / harness | The program and configured integrations that give the model instructions, tools, and session handling |
| Skill | Instructions and supporting files for a particular workflow; not automatically an executable plugin |
| Package | A directory or installed source from which Pi discovers selected resources, including skills |
| Enabled skill | A skill selected by the active personal and trusted project configuration |
| User-invoked | Available through an explicit `/skill:name` command, but not advertised for automatic model selection |
| Model-invoked | Advertised for automatic selection; not necessarily used on every task, and not permanently loaded in full |
| Session | A conversation and its recorded history associated with the working directory |
| Subagent | Another agent session given a bounded task; its tools and inherited resources depend on the launcher |
| Fork / branch / worktree | A fork is your repository copy; a branch identifies a line of commits; a worktree is an editable checkout of a branch |
| Shared version / project version | Personal defaults versus a project's separate customizations; editing one does not necessarily update the other |
| Installed / adapted / qualified | Discoverable files; translated runtime assumptions; evidence that the workflow meets its requirements for a stated model and environment |

Tie these definitions to the actual installed configuration. A resource path, version number, commit, or internal task name is supporting evidence, not a substitute for explaining its effect. Avoid saying a project overrides a shared skill by name unless the actual loading rules establish that behavior.
