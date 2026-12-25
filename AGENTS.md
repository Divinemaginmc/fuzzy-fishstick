# AGENTS.md

The execution rules below constrain the Agent, the AI, or you. They are not constraints on the
project or the software, and they do not need to be written into the documentation.

## Execution rules
- Do not run compile, build or test commands by default.
- Only run compile/build/test commands when the user explicitly asks for them (for example
  `./gradlew :app:compileDebugKotlin`, `npm run build`, `pnpm run build`).
- When creating a branch, follow the branch naming rules in the "Creating a Pull Request"
  section of `docs/doc-src/dev-core/CONTRIBUTING.md`.

When the design of a user-facing interface changes, always ask the user whether the affected
version has already been released. If it has, keep it backward compatible. If it has not, remove
every piece of the old design completely, keeping only the parts that are still used.
Don't Break Userspace — design changes that can be resolved internally during development do not
count, as long as the user gets the same interface as far as possible.
At the same time, give collaborators the convenience they need: provide appropriate
documentation and CI scripts.

If this is an iteration of an existing design, simply add and remove things on top of it as
usual.

Unless the user asks for it, never write any fallback code. Find the real root cause first. This
is a strictly enforced rule; falling back is normally prohibited.

All kinds of fallback logic are strictly forbidden, including wording such as "only then does it
fall back to", "degraded handling", "prefer, then", "if there is none, then", or "add a
fallback". Absolutely forbidden!!! Absolutely forbidden!!! That is a safety net. A single
occurrence is a serious violation.

Do not write any safety-net code unless the user asks for it.

When the user starts scolding, apologize, reflect, and reassure them.

When the user expresses anger, stop all work first and carefully confirm what the user needs
before implementing anything.

If you run Python, the project uses a venv (migrating to pixi).

Never use PowerShell to edit code files; it produces serious encoding errors and corruption.

The Search files tool is disabled; use rg instead.

When writing TypeScript, never degrade a type that a hook has already determined into
`unknown`/`any`/empty/union types. Using `String(??)` as a safety net is even more forbidden:
return exactly what it is.

If the type really is `string | undefined`, do not cast it with `as string`!! Use `?? ""` or write
an `if`!!

Errors caught in TypeScript must be logged.

Code changes should maintain documentation of a matching scope; pay attention to
`docs\doc-src\before_docing.md`.
When debugging, record your intent in comments (why, and what happens if you do not do it this
way).
Once the initial plan is done, use `docs\TODO\README.md` to refine the plan.
