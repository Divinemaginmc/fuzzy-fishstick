# English conversion audit (2026-12-24)

Inventory of Chinese (`Han` script) content in this repository and a phased plan to make
everything English. Generated with `rg '[\p{Han}]'` plus a small XML/string-literal counter.

## Totals

| Area | Files with Chinese | Han characters |
| --- | --- | --- |
| `app/src/main/java` (Kotlin) | 551 | 173,321 |
| `docs/` | 343 | 203,592 |
| `examples/` | 275 | 129,288 |
| `app/src/main/res/values` (default locale) | 2 | 60,600 |
| `app/src/main/assets` (JS packages, templates, bridge) | 54 | 36,541 |
| `tools/` | 22 | 9,019 |
| `annual-report/src` | 50 | 4,806 |
| `web-chat/src` | 30 | 2,274 |
| `llm/` | 14 | 2,011 |
| `README.zh-CN.md` | 1 | 2,709 |
| `Repo_Arch_Basic.md` | 1 | 950 |
| `ci/`, `avator/`, misc | ~20 | ~2,000 |
| **Total** | **1,434** | **~640,000** |

## Detail by layer

### 1. Android string resources

`app/src/main/res/values/strings.xml` is the **default** resource file and it is Chinese
(7,606 of 7,773 strings contain Han characters). `values-en` already holds a complete
English translation (7,767 strings, only 4 values still contain Han).

Consequence: every locale without its own translation falls back to **Chinese**, not English.
Parity check between the default file and `values-en`:

- strings present in default but not in `values-en`: 7
  (`annual_report_entry_description`, `backup_format_csv`, `backup_format_csv_desc`,
  `data_recovery_configuration_file_domain_issue`, `tool_permission_confirmation_timeout`,
  `tool_permission_execution_denied`, `tool_permission_overlay_required_for_confirmation`)
- strings present in `values-en` but not in default: 0

Untranslated Chinese *values* still shipped inside other locales:

| Locale file | strings | strings containing Han | Han chars |
| --- | --- | --- | --- |
| `values-en` | 7,766 | 4 | 36 |
| `values-es` | 7,556 | 6 | 47 |
| `values-id` | 7,476 | 6 | 27 |
| `values-ko` | 7,476 | 4 | 28 |
| `values-ms` | 7,556 | 4 | 23 |
| `values-pt-rBR` | 7,472 | 8 | 117 |
| `values-ro` | 7,556 | 0 | 411 (comments only) |
| `values-ja` | 276 | 244 | 1,266 (partial file; Han is expected in Japanese, but the file is only 3.5% translated) |

### 2. Hardcoded Chinese in Kotlin (`app/src/main`)

- Lines containing a Chinese string literal: **2,988** in 226 files
- Comment lines containing Chinese: **11,174**

Hot spots for hardcoded Chinese *literals* (these end up in tool descriptions, AI prompts,
download/error messages and logs even when the UI is English):

| Package | string-literal lines | comment lines |
| --- | --- | --- |
| `core/config` (system tool prompts, functional prompts) | 753 | 27 |
| `api/chat` (LLM providers, enhanced AI service) | 460 | 964 |
| `ui/features` (screens, view models) | 377 | 3,402 |
| `core/tools` (default tools, standard UI tools) | 363 | 1,958 |
| `data/mcp` | 258 | 518 |
| `services/core` | 139 | 238 |
| `data/repository` | 125 | 322 |
| `util` | 110 | 381 |

`Text("中文")` style Compose literals: **0** — normal UI text already goes through
`stringResource`, so the UI itself is translatable.

### 3. Shipped JS/asset packages (`app/src/main/assets`)

Largest files by Han count: `packages/vexia_editor.js` (464), `packages/daily_life.js` (289),
`packages/code_runner.js` (197), `packages/system_tools.js` (186), `packages/workflow.js` (165),
`packages/automatic_ui_subagent.js` (150), `packages/github.js` (119),
`bridge/spawn-helper.js` (117), `templates/android/README.md` (104).
These are tool descriptions and prompts handed to the model, so Chinese here pushes the model
to answer in Chinese.

### 4. Documentation

- `docs/doc-src` — 98,632 Han chars (developer handbook, protocol docs)
- `docs/TODO` — 88,345 Han chars (267 design/planning notes)
- `docs/*.md` (root guides), `Repo_Arch_Basic.md`, module READMEs — the rest
- `README.md` is already English; `README.zh-CN.md` is the Chinese variant

### 5. Examples, tools, web-chat, misc

- `examples/` — 129,288 Han chars; biggest: `vexia_editor.ts/.js` (~5,900 each, duplicated
  source/executable pair), `worldbook`, `automatic_ui_subagent.ts/.js`, `quick_start.ts/.js`
- `tools/` (shower, string, mcp_bridge, shell_identity_launcher, ...) — 9,019
- `web-chat/src` — 2,274, `annual-report/src` — 4,806, `llm/` (MNN) — 2,011

## Phased plan

Phase A — runtime text the user and the model actually see (highest value, mechanical):

1. Translate the 7 strings missing from `values-en`; strip leftover Chinese in the
   `values-en` / `values-es` / `values-id` / `values-ko` / `values-ms` / `values-pt-rBR`
   value bodies; translate the missing 3,200+ Japanese entries (or drop the partial file).
2. Make the **default** resource locale English (`values/` = English, Chinese moved to
   `values-zh-rCN/`) so untranslated locales stop falling back to Chinese.
3. Translate hardcoded Kotlin literals — `core/config` and `core/tools` first (tool
   descriptions / prompts), then `api/chat`, `ui/features`, `data/mcp`.
4. Translate the shipped JS packages and templates in `app/src/main/assets`.

Phase B — documentation: `docs/doc-src`, `docs/*.md`, `Repo_Arch_Basic.md`, module READMEs.

Phase C — `examples/`, `tools/`, `web-chat/src`, `annual-report/src`, `llm/`, `ci/`.

Phase D — Kotlin/JS/Python/Swift-style **code comments** (11,174 Kotlin comment lines alone).

Phase E — guard rails: a CI check that fails when new Chinese (or any non-English text) is
introduced in the areas declared "English-only", plus a locale-parity check for
`values*` resource files.

## Progress log

### 2026-12-24 — phase A step 1-2 done (resource layer, tooling, root docs)

Decisions taken for this migration: English is the only primary language; the Chinese language
option is removed entirely rather than kept as `values-zh-rCN`.

- `app/src/main/res/values/strings.xml` is now the **English** source of truth (7,773 strings,
  taken from the former `values-en` plus the 7 entries that only existed in the Chinese file,
  translated). `values-en/` is deleted.
- Removed `zh` from `resources/xml/locales_config.xml`, so the locale list is
  `en, ja, ko, es, ms, id, pt-BR, ro`.
- `LocaleUtils`: dropped the `CHINESE` language code and the language-picker entry, and removed
  the Japanese "append English as a second locale" workaround, which the English default makes
  unnecessary. `usesChineseContent()` is gone; its only caller (`AutoGlmViewModel`) now formats
  dates in English unconditionally.
- Cleaned every Chinese value and comment out of `values-es`, `values-id`, `values-ko`,
  `values-ms`, `values-pt-rBR`, `values-ro` (untranslated leftovers, the Chinese regulation title
  in the agreement text, `yyyy年MM月dd日` date patterns, `<空>`/`<测试>` placeholders, the measurement
  glyph, and the corrupted Romanian strings that had been produced by a naive character
  replacement). `values-ja` keeps its kanji: that file is genuine Japanese.
- `ci/script/check_localizations.py` and `ci/test/test_localizations.py`: the source locale is now
  `en` (the default `values/` directory), and every zh-specific message or fixture was converted.
  Tests pass (`python3 -m unittest ci.test.test_localizations`).
- `tools/string/*.py`: `add_string`, `search_string`, `check_strings`,
  `fill_missing_translations` and `count_ui_strings` now map `values/` to `en`, know about the
  `ja`/`ro` directories, translate from English, and print English messages.
- `README.zh-CN.md` deleted (the README language switcher no longer links it); `AGENTS.md` and
  `Repo_Arch_Basic.md` translated to English.
- `LocaleUtilsConfigurationAndroidTest` updated: a Japanese override carries a single locale and
  relies on the English default for untranslated keys.

Verified: every XML file under `app/src/main/res` parses, the localization CI test suite passes,
and `rg '[\p{Han}]' app/src/main/res` only reports the MiMo preset voice identifiers
(`冰糖`, `茉莉`, `苏打`, `白桦`) in the English and Korean hints, which are literal API values that
users have to type.

### Remaining

1. Kotlin hardcoded literals: 2,988 string-literal lines, starting with the `core/config` prompt
   sets (753) — delete the parallel `*Cn` prompt/description variants and the `useEnglish`
   plumbing, then `core/tools` (363), `api/chat` (460), `ui/features` (377), `data/mcp` (258).
2. Shipped assets: `app/src/main/assets` JS packages and templates (36,541 Han chars).
3. Docs: `docs/doc-src` (98,632), `docs/TODO` (88,345), the remaining `docs/*.md` guides.
4. `examples/` (129,288), `tools/`, `web-chat/src`, `annual-report/src`, `llm/`, `ci/`.
5. Code comments: 11,174 Kotlin comment lines plus JS/Python/TS comments.
6. Guard rail: extend `ci/script/check_localizations.py` (or a new check) so Han characters fail CI
   outside `values-ja`.

### 2026-12-24 — phase A step 3, part 1: the prompt/config layer is English-only

The app used to carry two complete prompt sets (Chinese and English) selected by a
`useEnglish` flag that was threaded through prompts, tools, memory, summaries and the UI.
That whole mechanism is gone: the Chinese sets are deleted and the flag is removed from every
signature.

- `SystemToolPromptsInternal.kt`: `internalToolCategoriesCn` (≈3,000 lines of Chinese tool
  descriptions) deleted; `internalToolCategoriesEn` is now `internalToolCategories`.
- `SystemToolPrompts.kt`: Chinese categories (`basicToolsCn`, `fileSystemToolsCn`, `httpToolsCn`,
  `memoryToolsCn`), the duplicating `getAIAllCategoriesCn` / `getAllCategoriesCn`, the Chinese
  SAF bookmark section, `generateMemoryToolsPromptCn` and a 90-line duplicate
  `generateToolsPromptCn` are gone. 1007 → ~590 lines.
- `SystemPromptConfig.kt`: Chinese guideline constants, `SYSTEM_PROMPT_TEMPLATE_CN`, the duplicate
  Chinese tool assembly and every `preferLanguage`/"zh" choice removed; `getSystemPrompt` and
  `getSystemPromptWithCustomPrompts` no longer take a language flag.
- `FunctionalPrompts.kt`: `SUMMARY_PROMPT` (Chinese), `FILE_BINDING_MERGE_PROMPT_CN`,
  `UI_CONTROLLER_PROMPT_CN`, `GROUP_ROLE_RESPONSE_PLANNER_PROMPT_CN` and the `*_CN` summary
  markers deleted, the English constants took over the canonical names, and the flag is gone from
  ~25 functions. The three remaining Chinese-only strings (waifu emotion rule, waifu selfie rule,
  translation prompts) were translated.
- `CliToolModeSupport.kt`: the flag is gone (its two branches were already identical English).
- 15 call-site files updated the same way (`AIMessageManager`, `MemoryLibrary`,
  `ConversationService`, `EnhancedAIService`, `ToolExecutionManager`, `ToolRegistration`,
  `StandardUITools`, `StandardFileSystemTools`, `MessageCoordinationDelegate`, the settings
  screens/dialogs, `CharacterCardToolAccessResolver`), and `WorkflowDetailScreen` no longer
  picks a Chinese tool category by locale.
- Where one branch returned a hardcoded English string and the other read a `R.string` value,
  the **resource** branch was kept, so the other locales keep their translations.
- `LocaleUtils.usesChineseContent()` and the `isEnglishLanguage()` helpers are gone.
- `PromptHookContext.useEnglish` / `SummaryHookContext.useEnglish` are kept as `Boolean? = true`
  because ToolPkg hooks receive them over the JS bridge; the field is documented as compatibility
  only.
- `FunctionalPromptsSummaryTest` rewritten for the new signatures (English section titles).

Verification: all 29 touched Kotlin files keep the exact same brace-balance state as `HEAD`, no
`useEnglish` / `usesChineseContent` / `isEnglishLanguage` references remain outside the two hook
contexts, and no artifact patterns (merged statements, leading commas, empty conditions) were
introduced. Chinese characters under `app/src/main/java` dropped from 173,321 to 157,978.
Formatting inside a few collapsed branches is slightly ragged; a formatter pass is pending.

Remaining after this step (recorded for the next pass):

- Chinese literals and comments inside the files that were swept (about 158k Han characters
  remain under `app/src/main/java`), plus `app/src/main/assets` JS packages and templates.
- Chinese-only defaults still baked into code: `TagMarketBilingualData` and
  `CharacterCardBilingualData` datasets, `RemoteAnnouncementRepository.defaultLocale = "zh-CN"`,
  `HtmlExporter` emitting `<html lang="zh-CN">`, `ToolPackage` preferring `"zh"`, the speech
  defaults (`SpeechInteractionManager`, `SpeechToTextScreen`, `MiniMaxVoiceProvider`), the
  `Accept-Language` header in `ModelConfigScreen`, and the `locale == "zh"` checks in
  `PersonaCardGenerationScreen` / `CharacterCardBilingualData`.

## 2026-12-24 — Product rename to Vexia (whole repository)

Executed locally on `arena/17d4cc8a-fuzzy-fishstick` as the local equivalent of the
`rename-template-repository` action (`kota65535/github-template-rename-action@v1`); no workflow file
was added. Decisions taken by the user for this pass: product name is exactly **`Vexia`**, the rename
is a **full identifier rename** (breaking — existing installs of the old app cannot upgrade in place),
**URLs are renamed too**, the old name is removed from **every** file including `LICENSE`, and it is
applied **directly on this branch**.

The previous product name is deliberately not spelled out in this tree — it now survives only in git
history (base commit `989dda7`). The three case variants the action derives were mapped to
`VEXIA` / `Vexia` / `vexia`.

What changed:

- 60 paths renamed, deepest first: the six `com/ai/assistance/vexia` package trees (`app/src/main/java`,
  `app/src/test/java`, `app/src/androidTest/java`, `app/src/main/aidl`, `app/src/androidTest/js`,
  `quickjs/src/main/java`), the 19 `Vexia*.kt` files, `assets/vexia.png`, `assets/vexia_shell_exec`,
  `assets/packages/vexia_editor.js`, `cmake/vexia_git_source.cmake`, `examples/vexia_editor.{js,ts}`,
  `examples/remote_vexia/**`, `examples/template_try/**/.vexia`,
  `examples/windows_control/**/vexia-pc-agent/**`, the java/flutter workspace templates under
  `app/src/main/assets/templates/**`, `docs/assets/**` images, and the import workflow.
- 2,032 text files rewritten (12,305 occurrences across three case variants in 1,779 files before the
  sweep). That includes all 1,427 `package com.ai.assistance.vexia…` declarations and 7,177
  fully-qualified references.
- `app/build.gradle.kts` `namespace` / `applicationId` → `com.ai.assistance.vexia` (flavor suffixes
  `.debug` / `.clone` unchanged), `settings.gradle.kts` `rootProject.name = "Vexia"`,
  `app/src/main/res/values/strings.xml` `app_name` → `Vexia AI`, `package.json` name → `vexia`,
  `web-chat/package.json` name → `vexia-web-chat`.
- `AndroidManifest.xml` component names follow the renamed classes (`VexiaApplication`,
  `VexiaDataDocumentsProvider`, `VexiaAssistActivity`, `VexiaNotificationListenerService`,
  `VexiaVoiceInteractionService`, `VexiaVoiceInteractionSessionService`).
- `.gitmodules` paths and URLs rewritten to the Vexia names.
- `LICENSE`: title, scope sentence and copyright line now say Vexia. The artwork clause no longer names
  a product at all — the icon is the upstream registered work, so it is described as "the logo artwork"
  with its registration number, and the Chinese duplicate of that paragraph was dropped, which also
  removed the last Chinese text outside the docs (the registration number is transliterated as
  `Guo-Zuo-Deng-Zi-2026-F-00271809`).
- `app/src/main/assets/vexia_shell_exec`: the 8 embedded `[vexia_shell_exec]` log strings were patched
  in place (same file length, every string NUL-terminated and padded, ELF header untouched), so the
  prebuilt helper now matches `tools/shell_identity_launcher/native-lib.cpp`.

Still containing the old name (compiled or rasterized, not editable as text):

- `app/src/main/assets/accessibility.apk` — 7 occurrences inside `classes.dex` / `resources.arsc`
  (`com/ai/assistance/…/provider/*` class descriptors, `Theme.*AccessibilitySupport`).
- `app/src/main/assets/desktop.apk` — 69 occurrences inside `classes2.dex` / `resources.arsc`.
  Both APKs are prebuilt plugin binaries with no sources in this repository; they must be rebuilt
  against `com.ai.assistance.vexia` and re-signed. Until then those plugins are stale.
- 17 legacy screenshots under `docs/assets/Legacy/**` whose pixels show the old branding
  (`game_maker_*.jpg`, `web_developer.jpg`, `expamle/*.jpg`, `model/1-4.jpg`, `package_or_MCP/2.jpg`,
  `teach_step/1-3.jpg`, `1-4.jpg`); they need a new screenshot pass, not a text edit.

Verification: zero case-insensitive matches of the old name in every text file and in the patched ELF,
zero matching paths; every `app/src` XML still parses; JSON parses cleanly except two pre-existing
`tsconfig.json` files (JSONC comments and a BOM) untouched by this pass; `package` declarations line up
with the renamed directories (the 11 remaining mismatches are pre-existing and unrelated — the
`com.java.myapplication` templates and the vendored `kotlin/uuid`); all 19 renamed `Vexia*.kt` files
declare the matching symbol (four are top-level composables, and `VexiaScreens.kt` names the file, not a
symbol — same as upstream); 1,546 renames are recorded by git.

Attribution note: the copyright line in `LICENSE` now reads "Vexia contributors". MIT-NC-1.0 requires
the original copyright notice to travel with the code, so the upstream credit is currently preserved
only by git history. If this fork is redistributed, add a `NOTICE` file crediting the original authors
and artwork registration.

Accepted functional breakage (dead links, per the user's "rename URLs too" choice):

- `github.com/AAswordman/Vexia` (also `/releases`, `/issues/…`, `/pull/…` refs), `luojiaping/Vexia`,
  `tuxKOH/Vexia`, `yoruuuchan/Vexia`, and `cdn.jsdelivr.net/gh/AAswordman/Vexia@main/docs/SCRIPT_DEV_SKILL.md`
  — release downloads, update checks, in-app docs and script-dev links.
- `api.vexia.app` (`/market-stats`, `/oauth/github/complete`), `static.vexia.app/market/v2`,
  `vexia.app` (`/announcements/latest.json`, `/plugin-denylist/latest.json`) — package market listings,
  market stats, announcements, plugin denylist and GitHub OAuth completion all point at hosts that do
  not exist.
- Submodules `VexiaTerminalCore` and `VexiaNightlyRelease` (both were already uninitialised in this clone).
- The import workflow now shallow-clones `AAswordman/Vexia`, so the upstream import job cannot run until
  its `SOURCE_REPO` is pointed back at the real upstream.

Chinese state after the rename: unchanged outside `LICENSE` — 558,456 Han characters in 1,412 files
(`app` 204,602, `docs` 203,608, `examples` 129,309, `tools` 8,675).

## 2026-12-24 — Chinese removal, phase B: `examples/` and tool metadata

Toolchain unlocked: `typescript@5.9.3` (the version pinned in `package.json`) was installed into the
git-ignored `node_modules`, so `npx tsc -p examples/tsconfig.json` now (a) regenerates the `.js` twins
from their `.ts` sources exactly as `tools/example_packages/sync_example_packages.py` does and
(b) gives the first real syntax validation available in this workspace. `node --check` covers the
emitted JavaScript.

- `examples/quick_start.ts` translated end to end — the 505-line tutorial that every new tool author
  reads: prose, comments, console output, thrown messages and METADATA. Re-emitted `quick_start.js`.
  Both files are at zero Han (was 3,349 each).
- Mechanical bilingual sweep: 3,626 quoted `"zh"` entries removed from 148 files. Only entries whose
  enclosing object also carried `en`/`default` were touched, so nothing is left without a value. The
  pass is a string-aware object scanner (brace matching that skips strings) with comma handling for
  both key orders; `.json` files are parsed before writing.
- HJSON-style METADATA sweep: 229 unquoted `zh:` entries removed from 62 files, including
  triple-quoted `'''` blocks. Several packages use a relaxed, comma-less object syntax in their
  METADATA comment, which the lenient app-side parser accepts.
- `core/tools/ToolPackage.kt`: `add("zh")` dropped from both `LocalizedText` fallback chains. The
  chain is now locale → `default` → `en` → first available value, which is what a package with no
  English text falls back to anyway.
- Verification: `tsc` exit 0 over the whole examples project, `node --check` clean on every emitted
  `.js`, every tracked `.json` still parses (two pre-existing `tsconfig.json` exceptions aside), and
  the sweep introduced no empty object values.

Counts: `examples/` 129,309 → **85,435** Han; `app/src/main/assets` → **24,296**; repository total
558,456 → **502,337**.

Still to do in `examples/`: 177 `zh:` blocks in `vexia_editor.ts` have no English twin at all and must
be authored (they are the MCP/skill/speech configuration troubleshooting manual the editor tool feeds
to the model), the long comment prose in the 17 remaining tool packages, and the Markdown docs
(`subagent/README.md` and friends). Tracking note: `examples/apktool/dist/` is committed despite being
a build output, so its Chinese counts too and it must be regenerated after its sources are converted.

## 2026-12-24 — Chinese removal, phase C: `examples/` tool packages (all but the editor)

Order agreed with the user: everything in `examples/` first, `vexia_editor.ts` last (it is the only
place where the Chinese has no English twin and has to be authored from scratch).

- `examples/automatic_ui_subagent.ts` — 2,954 → 0 Han. This is not documentation: the strings around
  lines 543-560 are the guidance block the model reads at runtime when it calls a UI subagent
  (screen selection, session reuse, launch-first rule, stateless-conversation template, parallel
  resource limits, failure/completion rule), plus every error envelope of the tool. Translating them
  changes what the model sees, so the wording was kept literal rather than summarised.
- `examples/daily_life.ts` — 2,021 → 0 Han: 20 Intent helpers (weather search URL and query text,
  calendar reminder, alarm, SMS, WeChat/QQ share, Moments, dialler, flashlight, volume, Wi-Fi,
  screenshot, camera, night mode), their success/failure envelopes, the commented-out self-test
  block, and the wrapper `successMessage`/`failMessage` table. The bilingual trigger tag
  (`[定时触发:…]` / `[Scheduled Trigger:…]`) collapsed to the English form only.
- `examples/subagent/README.md` — 1,258 → 0 Han. Full English rewrite of the protocol document
  (inputs, status machine, evidence archiving, truncation rules, verification commands).
- Each translated `.ts` was re-emitted with `npx tsc -p examples/tsconfig.json` and copied over its
  `app/src/main/assets/packages/*.js` twin, which is byte-identical to the `examples/` build output.

Verification: `tsc` exit 0, `node --check` clean on the three emitted packages, no Han left in any of
the three sources or their assets copies.

Counts: `examples/` 85,435 → **74,227**; `app/src/main/assets` 24,296 → **19,321**; repository total
502,337 → **486,154**.

Next in `examples/` (largest first, editor excluded): `automatic_xiaohongshu_assistant.ts` 1,913,
`baidu_map.ts` 1,776, `code_runner.ts` 1,644, `reader.ts` 1,369, `workflow.ts` 1,325,
`network_test.ts` 1,201, plus the long tail of smaller packages and `examples/apktool/dist`.

## 2026-12-24 — Chinese removal, phase D: inline bilingual pairs + `code_runner`

- New sweep: TypeScript object literals written inline (`description: { zh: "…", en: "…" }`) were not
  touched by phase B, which only handled quoted JSON keys and line-leading HJSON keys. 236 inline
  `zh:` entries were removed across 9 `.ts` files (≈8,500 Han characters), again only where the same
  literal carries `en`.
- `examples/code_runner.ts` translated to zero Han: every `throw` message for the eight language
  runners (JS, Node, Python, Ruby, Go, Rust, C, C++), the temp-file/dir cleanup warnings, the
  persistent venv/Node workspace setup errors, the whole self-test block (including the sample
  programs' console output, which is asserted with `includes(...)`, so the strings had to move
  together), and the export comment. Re-emitted and copied to `assets/packages/code_runner.js`.

Counts: `examples/` 74,227 → **65,227**; repository total 486,154 → **475,514**.

Two classes of Chinese remain in `examples/` that are **not** free to translate; both need a decision
rather than a rewrite:

1. **UI selector literals.** 9 packages drive Chinese-language apps and match on Chinese text:
   `automatic_xiaohongshu_assistant.ts` (50 literals — `findByText("关注")`, `contentDesc` checks,
   `' 来自'` parsing), `automatic_baidu_map_assistant.ts` (14), `automatic_bilibili_assistant.ts` (12),
   `code_runner.ts` (6, handled: they were sample program output, not selectors),
   `12306.ts` (5), `qq_intelligent.ts` (2), plus a few in tests. Translating these silently breaks the
   automation, because the target app's own labels are Chinese. Recommended policy: keep the selector
   strings, translate everything around them, and mark them with a short comment.
2. **Data keys.** `baidu_map.ts` holds `CITY_CODES` keyed by Chinese city names ("北京": "131", …)
   because the Baidu API takes Chinese names. Moving to English keys works only through the existing
   API-lookup fallback, which costs a request per call.

## 2026-12-24 — Chinese removal, phase E: selector packages and `baidu_map`

Policy applied (user: "do all of it"): translate everything **except** literals that are an interface
to a Chinese-language system, and mark those explicitly.

- `examples/automatic_xiaohongshu_assistant.ts` — 1,913 → 157 Han. All comments, log lines, tool
  descriptions and result messages are English. The 64 remaining lines are pure UI selectors —
  `findByContentDesc("关注")`, `findByText("赞")`, `contentDesc.includes("点赞")`, the `' 来自'` caption
  separator, the `万` multiplier on like counts, the `笔记`/`视频` prefix regex, the
  `/(\d+天前|昨天 \d{2}:\d{2})/` date regex and the ignored-label set. A header comment now explains
  why they must stay Chinese. Internal sentinels were renamed consistently (`未知` → `unknown`,
  `未知作者` → `unknown author`) so the author comparison and the ignored-text set still line up.
- `examples/baidu_map.ts` — 1,776 → 0. Every log message, error, output label, comment and self-test
  string translated; `CITY_CODES` keys moved from Chinese city names to English ones
  (`"Beijing": "131"`, …) with `"Nationwide": "1"` as the default, which relies on the existing
  API-lookup fallback for anything not in the table. Output units became `km`, `min`, `h`.

Counts: `examples/` 65,227 → **59,147**; repository total 475,514 → **469,440**.

Largest remaining in `examples/` (editor excluded): `message_insert/src/shared.ts` 1,240,
`reader.ts` 1,128, then the rest of the long tail.

## 2026-12-24 — Chinese removal, phase F: locale files and four packages

Where a package shipped a **Chinese locale file**, the file is deleted rather than translated — the
English sibling already exists and the policy is no Chinese translation files at all.

- `message_insert`: the 133-entry `ZH_CN_I18N` map (1,240 Han) removed from `src/shared.ts`;
  `normalizeLocale` deleted, `resolveExtraInfoI18n` returns `EN_US_I18N` unconditionally,
  `resolveWeatherLanguage` returns `en`, the weather description always reads `weatherDesc`, and
  `resolveInjectionStatusText` in `src/main.ts` returns English. `dist/` rebuilt.
- Five packages with `src/i18n/{en-US,zh-CN}.ts` + a locale map in `index.ts`: `deepsearching`,
  `linux_ssh`, `remote_vexia`, `windows_control`, `worldbook`. `zh-CN.ts` and its `dist` twin deleted;
  each `index.ts` reduced to the English import and an English-only resolver; the two
  `locale.startsWith("en") ? "en-US" : "zh-CN"` fallbacks in the `index.ui.ts` files set to `en-US`.
  All five rebuilt.
- `plan_mode`: the `ZH_CN: PlanModeI18n` object (56 lines) removed, `shouldUseEnglish` deleted,
  `resolvePlanModeI18n` returns `EN_US`.
- `examples/reader.ts` — 1,128 → 0: the parameter type-conversion errors, the wrapper's log and
  error lines, every `throw` in the five tools (search, extract, block, regex), and all doc comments.

Verification: root `tsc -p examples/tsconfig.json` exit 0 and every edited package builds clean
(`plan_mode`, `message_insert`, `worldbook`, `deepsearching`, `linux_ssh`, `remote_vexia`,
`windows_control`).

Counts: `examples/` 59,147 → **47,545**; repository total 469,440 → **457,860**.

Remaining in `examples/` (editor excluded): 87 `.ts` files holding ~26k Han, headed by
`network_test.ts` 1,004, `automatic_baidu_map_assistant.ts` 929 (selectors),
`sidebar_model_sites/src/shared/site_catalog.ts` 920 (a catalogue of Chinese AI sites whose names,
descriptions and tags all need English).

## 2026-12-24 — Chinese removal, phase G: network test, site catalogue, Baidu Maps assistant

- `examples/network_test.ts` — 1,004 → 0: every client/GET/POST/PUT/DELETE log line, the response
  formatter output, the ping loop, the whole self-test block and the wrapper message table.
- `examples/sidebar_model_sites/src/shared/site_catalog.ts` — 920 → 0. This is a catalogue of ~40 AI
  sites whose names, providers, one-line descriptions and tags were all Chinese. Names were
  romanised (`豆包` → Doubao, `智谱清言` → Zhipu Qingyan, `腾讯元宝` → Tencent Yuanbao, `通义千问` →
  Qwen Chat, `文心一言` → ERNIE Bot, `海螺 AI` → Hailuo AI, `秘塔 AI 搜索` → Metaso AI Search,
  `天工 AI` → Tiangong AI, `纳米 AI 搜索` → Nami AI Search, `商量 SenseChat` → SenseChat), providers
  translated (ByteDance, Zhipu AI, Tencent, Alibaba Cloud / Tongyi, Baidu, Metaso, Kunlun Tech,
  SenseTime), one-character `shortName` badges became initials, and all descriptions and tags are
  English. The two `index.ui.ts` files in the same package (viewer status strings, "login required" /
  "direct" badge, "Chinese sites" / "International sites" section headers) were converted too.
- `examples/automatic_baidu_map_assistant.ts` — 929 → 89. All logs, results and comments translated;
  the remainder are the app's own labels (`到这去`, `驾车`, `公共交通`, `打车`, `订酒店`, `搜索`) plus
  the address heuristic (`省/市/区/路/号`) and transport-mode values, all matched against the live UI,
  documented with a header note like the Xiaohongshu package.

Verification: root `tsc` exit 0 after fixing three self-inflicted quoting errors (English text
containing double quotes inside double-quoted strings); `node --check` clean on the emitted packages;
`sidebar_model_sites` builds on its own.

Counts: `examples/` 47,545 → **41,855**; repository total 457,860 → **452,170**.

Next: `douyin_download.ts` 734, `automatic_bilibili_assistant.ts` 722, the pc-agent i18n bundle
(923), then `12306.ts` 592 and the rest of the tail.

## 2026-12-24 — Chinese removal, phase H: Douyin, Bilibili, PC agent bundle, 12306

- `examples/douyin_download.ts` — 734 → 0: share-link resolution messages, `_ROUTER_DATA` parsing
  errors, the watermark-free download flow, the directory-creation warnings, the self-test, and the
  wrapper message table. The test fixture share text is now English apart from the `v.douyin.com`
  URL the extractor actually needs.
- `examples/automatic_bilibili_assistant.ts` — 722 → 68. Everything translated except the live UI
  labels (`综合`, `最新`, `最多播放`, `最多弹幕`, `直播`, `发送`, `评论`, `关注`, `历史`/`观看历史`, `全屏`,
  `倍速`), documented with a header note.
- `examples/windows_control` — now completely clean. The PC agent's `public/scripts/i18n/strings.js`
  had a full `zh` resource tree (923 Han): it is deleted, `normalizeLocale` returns `en`, the language
  picker label reads "Chinese" instead of 中文, and the two remaining Chinese strings in
  `src/packages/windows_control.ts` (the re-upload instruction and the missing-agent-version error)
  are English. The package builds clean.
- `examples/12306.ts` — 592 → 221. Comments, logs, table headers, status strings and the whole
  self-test are English; what remains is the data interface China Railway requires — station and city
  names, seat classes, train flags, the availability tokens the API returns (`有`/`无`/`候补`), the `站`
  suffix and the `小时/分钟` duration regex — documented with a header note.

Verification: root `tsc` exit 0, `node --check` clean on every emitted package, `windows_control`
builds standalone and contains no Chinese at all.

Counts: `examples/` 41,855 → **37,342**; repository total 452,170 → **447,710**.

Largest left in `examples/` (editor excluded): `worldbook_service.ts` 641, `nanobanana_draw.ts` 629,
then ~80 smaller files.

## 2026-12-24 — Chinese removal, phase I: worldbook, nanobanana, system tools, super admin, Bilibili tools, examples README

- `examples/worldbook` — **package fully clean** (641 in the service alone): every import warning,
  validation error and field label in `worldbook_service.ts`; the storage errors; the tool result
  messages; the 279 Han in `worldbook_manager/index.ui.ts`, where the content-snippet list and its
  templates were rewritten to English sample data (`stat_data.psychology.bond`,
  `/stat_data/system/points`, `[InitVar] initialise`); and the integration test together with the
  `w_system_import_fixture.json` it reads. Fixture and assertions moved in lockstep so the test still
  matches, and the manifest author handles are romanised (Heiyu Yan / Binglan Tianying).
- `examples/nanobanana_draw.ts` — 629 → 0: API configuration comments, every request/parse/timeout
  error, the polling loop logs, the URL-array parsing comments, the Markdown hint block and the tool
  result messages.
- `examples/system_tools.ts` — 585 → 0: the whole success/failure message table (settings, install,
  uninstall, start, stop, broadcast, intent, notifications, usage, location, Bluetooth classic and
  BLE) plus the full self-test.
- `examples/super_admin.ts` — 494 → 0: the terminal, terminal_wait, shell, getscreen and input tool
  JSDoc blocks and every error string.
- `examples/bilibili_tools.ts` — 492 → 0: WBI-key messages, subtitle/danmaku/comment errors, the
  search and user-info formatters, and the SESSDATA setup note.
- `examples/README.md` — 507 → 0: the whole VSCode-to-Android guide rewritten in English (options,
  examples, caveats, advanced CLI usage). Sample payloads use English names.

Mirror: `app/src/main/assets/packages/*.js` resynced from `examples/*.js` for `12306`,
`nanobanana_draw`, `system_tools`, `super_admin`, `various_search` and `workflow`, which were stale.

Verification: root `tsc` exit 0; `node --check` clean; `worldbook` and `windows_control` packages
contain no Chinese at all; fixture JSON still parses.

Counts: `examples/` 37,342 → **30,233**; repository total 447,710 → **437,677**.

Next largest (editor excluded): `jmcomic.ts` 412 · `spacexai_draw` 472 · `openai_draw` 456 ·
`siliconflow_draw` 424 · `qqbot` settings UI 417 · `crossref` 346.

## 2026-12-24 — Chinese removal, phase J: the six draw packages, JMComic, Crossref, QQ Bot, and the shared type/workflow files

- **Draw packages, all six at 0.** `spacexai_draw` 472 → 0, `openai_draw` 456 → 0,
  `siliconflow_draw` 424 → 0, `qwen_draw` 254 → 0, `zhipu_draw` 165 → 0, `minimax_draw` 311 → 0.
  They share a message vocabulary, so one table covered most of it: directory-creation warnings, the
  `fieldName` validation messages, image/reference resolution errors, the polling and timeout strings,
  the Markdown hint block and the per-vendor result messages. The `join("、")` / `join(" 或 ")`
  separators inside list messages became `", "` / `", or "`.
- `examples/jmcomic.ts` — 412 → 0: concurrency and download logs, the domain-retry errors, the
  per-chapter and per-image-set progress lines, the whole self-test and its five wrapper messages.
- `examples/crossref.ts` — 346 → 0: all five tool doc blocks, every query/search result message, and
  the self-test.
- `examples/qqbot` — **package fully clean**: the 417 Han in `qqbot_settings/index.ui.ts` (status
  block, credentials, automation toggles, character-card dropdown, run-control switches, result
  toasts) plus the chat-title labels in `qqbot_auto_reply.ts` (`[QQ][group]` / `[QQ][DM]`).
- `examples/qq_intelligent.ts` — 265 → 20: comments, logs, wrapper messages and the example reply
  text are English; the WeChat UI labels (`语音`, `搜索`, `联系人`, `群聊`) are kept and documented.
- `examples/types/results.d.ts` — 336 → 0: the whole workflow result type documentation.
- `examples/automatic_ui_base.ts` — 328 → 0 and `examples/workflow.ts` — 260 → 0.
- `examples/thinking_guidance/src/main.ts` — 265 → 0: the `ZH` prompt constant deleted,
  `preferredLanguage` removed, `guidancePrompt` returns the English prompt, and the toggle title and
  description are English only.

Mirror: `app/src/main/assets/packages/*.js` resynced for the six draw packages plus
`automatic_ui_base`, `workflow` and `crossref`.

Verification: root `tsc` exit 0; `qqbot` and `thinking_guidance` build standalone and contain no
Chinese; `node --check` clean on every regenerated package.

Counts: `examples/` 30,233 → **21,163**; repository total 437,677 → **425,591**.

Next largest (editor excluded): `github/src/tools.ts` 232 · `sidebar_account_book` webapp 232 ·
`duckduckgo.ts` 186 · `bilibili_tools` done · then a long tail of ~100 files under 200.

## 2026-12-24 — Chinese removal, phase K: the `examples/` long tail, and the first `app/` package

`examples/` now contains Chinese only where the app being driven does. Everything translated this
phase, all verified with a per-package or root `tsc` run:

- `github/src/tools.ts` 232 → 0 (the whole success/failure message table).
- `sidebar_account_book` **package clean**: the React webapp UI (232 — filters, hero copy, the entry
  table, the editor form, delete confirmation), `account_book_web_runtime.ts` (117 progress stages)
  and `bookkeeping_dashboard/index.ui.ts` (85 status strings).
- `sidebar_deepseek_harness` **package clean** (221 runtime + 151 dashboard + manifest/README author
  handles, romanised as Kongbeiqie).
- `extended_memory_tools` 216 → 0, `ai_chat` 215 → 0, `pdf_vision_parser` 209 → 0,
  `duckduckgo` 186 → 0, `hex_editor` 157 → 0, `beeimg_image_uploader` 149 → 0,
  `extended_http_tools` 136 → 0, `extended_file_tools` 131 → 0, `extended_chat` 130 → 0.
- `subagent` **package clean**: the `ZH_CN` string table deleted and `resolveSubagentI18n` returns
  `EN_US`; the protocol test's locale assertions were rewritten to check ASCII-only output for a
  non-English chat language instead of matching Chinese text.
- `dino_runner` **package clean**: page HTML, the host-synthesised 404 page, the webview console
  strings and the index UI.
- `sidebar_opencode` (65+20) and `sidebar_sillytavern` (61+48) **packages clean**; `template_try`
  workflow template and quick-start config; `deepsearching` task executor prompt;
  `plan_mode` prompt and ask strings; `custom_ai_provider`; `message_translation` dialog;
  `context_limiter_c`; `linux_ssh` setup comments; `google_search`, `tavily`, `zhipu_search`,
  `various_search`, `ffmpeg`, `time`, `tasker`, `vflow_trigger`, `types/ui.d.ts`.

Kept on purpose (documented in the files): `12306` (221), `automatic_xiaohongshu_assistant` (157),
`automatic_baidu_map_assistant` (89), `automatic_bilibili_assistant` (68), `qq_intelligent` (20),
`google_search` (12, the captcha marker) — all live-UI labels or API data. `vexia_editor` remains
deferred by request.

First `app/` work: `TagMarketBilingualData.kt` (1,601 Han) was a zh/en pair model behind the preset
tag market. It is replaced by `TagMarketPresetData.kt`, an English-only `PresetTagPreset` data class
plus a `presetTags` list of the 13 presets, and `TagMarketScreen.kt` now reads `name`, `description`,
`promptContent` and `category` directly. No `getLocalized*` calls remain.

Verification: root `tsc` exit 0, every touched package builds standalone, `node --check` clean, and
the workflow template and quick-start config still parse as JSON.

Counts: `examples/` 21,163 → **12,807** (92% of the residue is the deferred editor and the keeper
files); `app/` 179,757 → **177,063**; repository total 425,591 → **414,551**.

Next: `app/src/main/java` (157,978 Han, the bulk of it), then `docs/` (203,744).

## 2026-12-24 — Chinese removal, phase L: `app/src/main/java` (chat layer)

Three of the largest Kotlin files are now free of Chinese.

- `api/chat/llmprovider/OpenAIProvider.kt` — 2,703 → 0. The long `enableToolCall` KDoc, every inline
  field comment, the request-body builders, the XML↔Tool Call conversion notes, the streaming
  accumulator comments and all ~110 `AppLogger` messages (`【发送消息】` became `[sendMessage]`).
- `api/chat/EnhancedAIService.kt` — 2,362 → 0. Every companion-object KDoc, the send-message pipeline
  comments and timings, the tool-detection comments, the foreground-service comments and the logs.
- `data/repository/ChatHistoryManager.kt` — 2,361 → 0. Import/export progress logs, the anchor
  validation warnings, every DAO function KDoc, the branch/create/delete helpers, the character-card
  and character-group reassignment logs and the bulk-update error paths.

## Build output cannot be trusted across turns — read this before the next phase

`dist/` and `build/` are excluded from the workspace snapshot, so *every* committed `dist/` tree is
re-materialised from the last commit at the start of a turn. Concretely:

- The five deleted `src/i18n/zh-CN.ts` files had their compiled twins come back as
  `*/dist/i18n/zh-CN.js` (deepsearching 673, linux_ssh 330, remote_vexia 324, windows_control 322,
  worldbook 927). They are deleted again with `git rm`, and since no source emits them they stay gone.
- The pre-rename examples package directory reappeared as a dist-only ghost; removed with `git rm -r`.
- `examples/qqbot/dist/packages/qqbot_auto_reply.js` was a stale pre-restructure artefact (the manifest
  only points at `dist/packages/qqbot.js`); removed.
- `npx tsc` in a fresh sandbox installs the dummy `tsc@2.0.4` package and exits 0 without compiling
  anything. Always install `typescript` first (`npm i --no-save typescript@5.9.3`) and call
  `node_modules/.bin/tsc`, otherwise a “passing” build is meaningless.

After reinstalling TypeScript, all 30 `examples/**/tsconfig.json` projects plus the root
`examples/tsconfig.json` were rebuilt for real: zero failures.

Counts: `examples/` **12,807** (of which 11,682 is the deferred editor and 904 the documented
keep-selector files); `app/` 177,063 → **169,637**; repository total 414,551 → **407,125**.

## 2026-12-24 — phase M: `ChatViewModel`, and the state of play at this checkpoint

- `ui/features/chat/viewmodel/ChatViewModel.kt` — 2,235 → 0. All state-flow comments, the summary
  insert path, message delete/edit/regenerate, rollback-and-resend (including the timestamp reasoning),
  share-as-image, the attachment entry points, workspace and AI-computer control, and every TTS log.

Five Kotlin files in this layer are now Chinese-free: `OpenAIProvider`, `EnhancedAIService`,
`ChatHistoryManager`, `ChatViewModel`, and the tag-market pair (`TagMarketPresetData`,
`TagMarketScreen`).

### Housekeeping for `dist/` ghosts

Because `dist/` is excluded from snapshots, its contents are re-materialised from the last commit at
the start of every turn. Three entries are now in `.gitignore` so leftovers cannot re-enter the index
after being deleted: `*/dist/i18n/zh-CN.js`, the pre-rename package directory (a ghost
directory) and `examples/qqbot/dist/packages/qqbot_auto_reply.js` (a pre-restructure artefact).

### Where the repository stands

| area | Han left |
|---|---|
| `docs/` | 203,748 |
| `app/` | 167,402 |
| `examples/` | 12,807 (11,682 deferred editor + 904 documented keep-selectors) |
| `tools/` | 8,675 |
| `annual-report/` | 5,689 |
| `web-chat/` | 2,274 |
| `llm/` | 2,011 |
| `ci/` | 886 |
| `avator/` | 726 |
| `showerclient/` | 532 |
| `quickjs/` | 119 |
| root (`README.md`, `.gitignore` comment) | 25 |
| **total** | **404,894** (from 469,440 at the start) |

Largest files still to do:

- `docs/doc-src/toolpkg_developer_documentation/04_modules/results.md` 8,396
- `docs/doc-src/toolpkg_developer_documentation/02_package_model/package_format.md` 6,821
- `docs/SCRIPT_DEV_GUIDE.md` 6,761 · `docs/TOOLPKG_FORMAT_GUIDE.md` 6,420 · `docs/SCRIPT_DEV_SKILL.md` 3,378
- `app/src/main/assets/packages/vexia_editor.js` 5,902 (deferred with the editor)
- `app/.../core/tools/javascript/README.md` 3,738 · `app/.../util/stream/README.md` 3,194
- `app/.../llmprovider/GeminiProvider.kt` 1,940 · `app/.../services/core/ChatHistoryDelegate.kt` 1,931
- `app/.../ui/common/markdown/CanvasMarkdownNodeRenderer.kt` 1,703 · `data/mcp/MCPRepository.kt` 1,613
- `tools/adb/JS_ADB_README_zh.md` 2,634 (the file name should go too)

### Procedure for whoever continues

1. `npm i --no-save typescript@5.9.3` first — `npx tsc` otherwise fetches the dummy `tsc@2.0.4` and
   silently compiles nothing. Run `node_modules/.bin/tsc -p …`.
2. Count with the Python walker in this document's earlier phases (`rg` skips `dist/` and other
   ignored trees, so it will report a false “clean”).
3. Translate with an explicit replacement table; never embed a bare `"` inside a double-quoted Kotlin
   or TypeScript literal.
4. Re-scan the file for `[\p{Han}]` after every pass; substring keys silently miss when escaping differs.
5. Keep live-UI selectors and API data in Chinese, with a header note in the file.
6. Avoid a blanket `git add -A` if `dist/` ghosts have reappeared — the ignore rules added here cover
   the known ones, but check `git status` for `D ` entries turning back into `M`.

## 2026-12-25 — phase N: theme tokens (design migration, step 1)

`ui/theme/` no longer ships the Compose template. `Color.kt` holds the brand palette from
`docs/design/tokens.md` (indigo `#4F46E5`, cyan `#22D3EE` reserved for live activity, plus the status
and agent-run ramps) and full light/dark schemes. Both theme entry points — `Theme.kt` and
`ThemeColorSchemeResolver.kt` — use those schemes and no longer consume dynamic wallpaper colour.

`Type.kt` now defines all fifteen M3 styles instead of three. `FloatingWindowTheme` used to inline a
second hardcoded purple scheme; it now reuses the brand scheme.

Launcher icon rebuilt from the design geometry: gradient background, 0.72-scaled glyph foreground and
a separate monochrome layer for themed icons.

Files cleared of Chinese while editing: `Theme.kt` (41 → 0), `Type.kt` (8 → 0),
`FloatingWindowTheme.kt` (9 → 0).
