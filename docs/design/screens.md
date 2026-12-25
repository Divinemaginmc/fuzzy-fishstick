# Interface

Vexia has twenty-odd feature areas (chat, workspace, memory, marketplace, workflows, packages,
token stats, GitHub, settings…). The interface problem is not "make chat pretty" — it is **keeping a
large tool navigable on a 6-inch screen without hiding state**, because the user has to trust a thing
that runs commands on their phone while they are not looking.

## Principles

1. **State is always visible.** A running agent is never implied — it is a cyan dot, a step counter
   and a stop button, in the same place every time.
2. **Density over decoration.** Small-caps labels, hairline dividers, no shadows, no empty chrome.
3. **One accent, one meaning.** Cyan means live. If something is cyan, work is happening right now.
4. **Everything reversible is one tap away.** Cancel a run, roll back a workspace, delete a message.
5. **Nothing moves that the user did not cause.** Animations are 120–300 ms and confirm actions, they
   never announce themselves.

## Navigation

Keep the existing drawer — twenty features do not fit in a bottom bar, and a bottom bar of five would
force the marketplace and settings into a "More" graveyard. Add two things:

- **A persistent chat surface.** Chat is home. The drawer opens over it, and the top bar carries the
  current model chip and the current workspace chip, both tappable.
- **A command palette.** Long-press the drawer handle (or `Ctrl/⌘+K` on a keyboard) opens a search
  over screens, tools, packages and chats. This is the answer to feature-count growth: discoverability
  without a grid of icons.

```
┌──────────────────────────────┐
│ ☰  Vexia            ⌕  ⋮     │  top bar: 56 dp, hairline under
│ model: gpt-5.6-vision ▾      │  chips: 32 dp, primaryContainer
├──────────────────────────────┤
│                              │
│  chat / task transcript      │  body
│                              │
├──────────────────────────────┤
│  +   message…          ▷     │  composer: 56 dp min, grows to 200
└──────────────────────────────┘
```

## Screen 1 · Chat

The core screen and the one that carries the most state.

| Region | Spec |
|---|---|
| Top bar | 56 dp. Drawer icon, title, search, overflow. Below it a chip row: model, workspace, context usage |
| Transcript | 16 dp gutters. User messages right-aligned in `primaryContainer`, agent messages full width on `surface` |
| Tool-run card | Inline in the transcript, 14 dp radius, hairline border, status ramp dot + tool name in mono + duration right-aligned; tap to open the detail sheet |
| Composer | Attachment `+`, text field (`bodyLarge`), send button 40 dp `primary`. Mic replaces send when the field is empty and voice is on |
| Streaming | Cyan cursor 2 × 18 dp after the last token; the running dot in the top bar matches it |

The tool-run card is the most important component in the app — it is where "the AI is doing something"
becomes legible. Collapsed it is one row:

```
● read_file   src/app/Main.kt                          120 ms  ⌄
```

Expanded it becomes a numbered step list with parameters and output, monospace, on `surfaceVariant`.
Failure turns the dot red, adds a one-line reason and a **Retry** button; nothing else about the card
changes shape, so failures do not jump the layout.

## Screen 2 · Tool run detail (bottom sheet)

Opens over chat at 60% height, draggable to full.

1. Header: tool name in mono, run state pill, duration.
2. **Parameters** — key/value table, monospace, values truncated with expand.
3. **Output** — scrollable log, 13/20 mono, stderr in `error` tint.
4. **Actions** — Approve / Deny when permission is pending; Cancel while running; Copy output when done.

Permission prompts use the same sheet, never a modal dialog: the user should be able to scroll the
parameters before saying yes.

## Screen 3 · Workspace

Three panes, one screen, no tabs that hide the editor's context:

```
┌──────────┬─────────────────────────────┐
│ tree     │ editor / preview / terminal │
│ 264 dp   │  flexible                   │
│          ├─────────────────────────────┤
│          │ terminal  (~35%, resizable) │
└──────────┴─────────────────────────────┘
```

- On phones under 600 dp the tree collapses to a drawer and the panes stack: editor on top, terminal
  as a draggable sheet.
- The terminal is the same mono style as the log view — one code surface everywhere.
- File status uses the ramp: modified = warning, new = success, conflict = error.

## Screen 4 · Memory

Graph canvas plus inspector.

- Canvas: dark surface, 1 dp edges in `outline`, node dots 8 dp; the selected node and its neighbours
  are `tertiary`, everything else recedes to 40% opacity.
- Inspector: bottom sheet, 40% height — node text, source conversation, relations, edit and delete.
- A search field floats top-left and dims non-matching nodes rather than removing them, so the graph
  does not reflow while the user types.

## Screen 5 · Marketplace

- Search field pinned under the top bar; category chips (All, Tools, Skills, MCP, Prompts) in a
  horizontal scroller, 32 dp tall.
- Package cards: 88 dp, icon 44 dp, name in `titleMedium`, one-line description, install state on the
  right — Installed (`success`), Update (primary outline), Install (filled primary).
- Installed packages sort first; the list never reorders under the user's finger after an install,
  the card just changes state in place.

## Settings

Grouped list, 56 dp rows, small-caps section labels, no nested more-than-two-levels navigation. Model
configuration, tool permissions, appearance, memory, advanced (Web Chat, HTTP API, logs) — advanced
items carry a warning icon and an explicit "off by default" label.

## Component inventory

To build against this spec, these are the components that must exist as Compose functions:

| Component | Notes |
|---|---|
| `VexiaTopBar` | Title, drawer, chips row |
| `ModelChip`, `WorkspaceChip`, `ContextChip` | 32 dp, `primaryContainer`, trailing chevron |
| `MessageBubble` | Two alignments, 14 dp radius, streaming cursor slot |
| `ToolRunCard` | Collapsed row ↔ expanded steps, status ramp |
| `RunStatusDot` | The single implementation of the ramp above |
| `Composer` | Grow-to-200 dp, attachment tray, voice toggle |
| `PermissionSheet` | Approve/deny with scrollable parameters |
| `SectionLabel` | Small caps, `labelSmall`, `onSurfaceMuted` |
| `HairlineDivider` | 1 dp `outline`, no shadow |

## Accessibility

- Contrast: all text pairs above meet WCAG AA on their intended surface. `onSurfaceMuted` is for
  labels at 11 sp and above only — never body text.
- Touch targets 48 dp minimum, including the status dots and chips.
- Every state indicator pairs colour with an icon or a word; the app must be readable in greyscale.
- Respect font scaling to 200%: no fixed-height text containers except the 56 dp rows, which grow.
- Announce streaming with `liveRegion = Polite` on the transcript, and stop announcements on cancel.
