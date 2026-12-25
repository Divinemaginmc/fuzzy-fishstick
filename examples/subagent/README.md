# Passive subagent example

`subagent_run` executes one explicitly delegated task. Package version 0.1.2 declares ToolPkg API
1.2.0 and requires a host build that provides the subtask execution budget, an isolated session
scope and a structured result callback. Older hosts report the unsupported API version before
loading; the app version name 1.12.2 alone does not tell you whether this fix is present. Tool
names, parameters and the legacy XML message shape stay compatible.

## Inputs

- `task` must be a non-blank string. An invalid task fails before the model configuration is read,
  before any request and before any progress notification.
- `context_text` supplies extra context and constraints.
- `target_paths_json` is optional; when present it must be a JSON array of non-empty path strings.
- `max_tool_calls` is optional and defaults to 8; when present it must be an integer between 1 and
  64. The host execution layer enforces the call count, so fractions, oversized numbers or other
  types cannot bypass the limit.

Each entry point calls `getToolExecutionContext()` once before the first `await`, capturing the
parent session, the character card, the language, the Java facade bound to this call and the
progress sender. Later asynchronous work never re-reads the shared current-call identity: native
services, streams and their return proxies are created by this call's Java facade, and a stop or
script timeout maps to the same native execution.

The captured `chatId` and `callerCardId` keep the parent identity so the host can keep applying its
existing permission rules. Tool-session isolation uses the host's `toolSessionScopeId` rather than
rewriting the parent identity. The example's evidence archiving does not count against the subtask
model's tool budget.

## Status and protocol

The final model turn of a subtask must be a complete JSON object, optionally inside a complete
`json` code fence:

```json
{"status":"completed","summary":"What was done and what actually happened","evidence_ids":["real evidence ID supplied by the host"]}
```

The only statuses are `completed`, `blocked` and `failed`. Arithmetic and text tasks that call no
tools may use an empty `evidence_ids`. A completion claim that used tools must cite at least one
successful tool result from this run. IDs from unrelated runs, a plain summary, truncated JSON or a
truncated internal tag can never become a successful result. Literal tags inside a JSON string stay
as they are; everything is escaped when the XML is produced.

Budget exhaustion, delegation refusal, permission denial, token limits, cancellation and execution
errors reported by the host decide the final status first; a model claim cannot override them. Even
if the model says it is done, a real ledger that still records a failure yields `blocked` with
reason `tool_failure`, and the failing evidence is never hidden. Non-fatal model errors are logged
and the final status still comes from the host terminal state of that execution.

The final return still contains
`<subagent><final run="..." success="..." tool_count="...">body</final></subagent>` and adds
`status`, `reason`, `summary_truncated` and, when archiving happened, `evidence_path`. `tool_count`
counts only tools that actually ran; refusals that never executed are not counted.

Failures and blocks are returned through the existing script failure envelope
`{success:false,message,data:XML string}`, and the outer tool reports a failure as well. `message`
carries only the short status and reason, while the full summary appears exactly once in the XML
`final`. Renderers keep supporting the `success` field of legacy history messages, and new messages
show "completed", "blocked" or "failed" explicitly.

## Real evidence

When a tool record exists, the example first writes the full host Outcome, the actual callback
ledger and the final verdict to `VEXIA_CLEAN_ON_EXIT_DIR/subagent_<UUID>.json`. The UUID comes from
the host; no timestamp tail plus small random number is stitched together.

Every ledger record carries `id`, the tool name, its parameters, `success`, the raw `result`,
`error`, `executed` and `resultTruncated`. When the host truncates a result at its length cap the
archive keeps that flag, so a truncated tool result can never be described as complete. The parent
agent reads that JSON through `evidence_path` or inspects it in chunks. The directory is deleted
under the host's exit cleanup convention, so anything worth keeping must be copied elsewhere.

The standalone `evidence` block in the XML carries only a short index and the total, at most 8 IDs
per class, and marks `index_truncated`. Full tool results are never stuffed into one XML tool
result, which would hit the single-result length limit and break tag closure.

The inline summary is capped at 4000 characters after XML escaping so a long body cannot push out
the closing tags; a longer full body lives in the same JSON archive, clearly marked by
`summary_truncated=true` and `evidence_path`. Even with no tools, a summary over the inline limit is
archived in full first. Ordinary summaries of a few hundred characters are unaffected by the old
320-character truncation.

A directory creation or evidence write failure is logged and returned as
`failed/evidence_write_failed`; the example never goes on to report success without evidence.

## Sources and verification

`src/shared/subagent_protocol.ts` holds parameter validation, the strict JSON protocol, host result
checking, status synthesis and bounded XML output. The TypeScript for the entry point and the
renderer lives under `src/`, and the tracked build output lives under `dist/`.

It compiled with TypeScript 5.9.3 and `dist` was regenerated on 2026-11-07. The build and behaviour
test commands follow; the behaviour test has not been run yet:

```bash
pnpm exec tsc -p examples/subagent/tsconfig.json
node --test examples/subagent/tests/subagent_protocol.test.cjs
```

The cases cover zero calls for invalid input, integer budget boundaries, strict terminal states and
cross-run evidence, real failures blocking completion, literal special tags, partially hidden
blocks, long evidence with full XML, legacy history and failure-envelope rendering, identity and
language isolation across interleaved async calls, archive failures, and the host terminal state
after collect rethrows. The Java bridge, real tool permissions and the Android card still need a
matching host build and on-device verification.
