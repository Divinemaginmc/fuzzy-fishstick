/* METADATA
{
    name: "Automatic_ui_subagent"

    display_name: {
      en: "Automated AutoGLM Sub-agent"
    }description: { 
        en: '''
Compatible with AutoGLM. Provides a high-level UI automation sub-agent based on an independent UI-controller model (e.g. autoglm-phone-9b). It can plan and execute a sequence of UI actions (tap/type/swipe) from natural-language intent.
When the user asks you to complete a UI task (e.g. open an app, search content, or finish a multi-step workflow across pages), you can call this package and let the sub-agent plan and execute the steps.
''' 
    }
    category: "Automatic"

    tools: []

    states: [
        {
            id: "virtual_display"
            condition: "ui.virtual_display"
            inheritTools: true
            tools: [
                {
                    name: "usage_advice"
                    description: { 
                        zh: '''
 UI subagent usage guidance:

 - Screen selection (important): omit agent_id or pass 'default' => main screen; pass any other value => that virtual-screen session (the virtual screen must be available, otherwise the call fails).

 - Session reuse (important): reuse the same agent_id across calls (carry over data.agentId from the previous response) so you stay on the same virtual screen and in the same app context.
 - Launch first (very important): the first time you use an agent_id (new or changed), the intent must begin with 'Launch the XXX app ...' so the subagent runs Launch directly instead of hunting for the icon on the home screen.
 - Stateless conversation (important): every call is a fresh conversation for the subagent, so the intent must carry its own context. Recommended template:
   Completed so far: ...
   What you need to do next on top of that: ...
   Information you may need: ...
 - The intent must be self-contained (important): never use references such as 'these five / continue / same as above / what we just discussed'.
   - Multi-object tasks must list the objects under 'Information you may need' in on-screen order and state which one is being handled now (for example, hotel #1).
   - If the list is unknown, have the subagent read it off the current screen and repeat it back first, then proceed in a later call (split into several calls when needed).
 - Advance in alignment (important): never combine 'collect the list' and 'process every item' in one call. Split it: list first, then handle A→B→C one at a time.
 - Prefer parallelism (important): independent subtasks (multi-platform search, multi-entry confirmation, splitting the information extraction for one object) should use run_subagent_parallel_virtual; give each subagent its own agent_id so they do not interfere.
 - Parallel resource limits (important): the number of parallel branches is capped by the independent apps and virtual screens available.
   - The same app (same package name) must never run in two virtual screens or under two agent_ids at once; the app state will be corrupted.
   - Never exceed the number of apps that can exist at the same time (only 2 independent apps available means at most 2 parallel branches).
   - Every parallel call must pass target_app_i = the target app name (one per intent_i) for conflict detection, and all enabled branches must use distinct target_app_i values.
   - The second or Nth parallel round (retry or second pass) must not raise the parallelism just to go faster: keep the same ceiling, retry only the failed branches, or fall back to serial.
 - Failure and completion (important): a partial success or a false 'done' is not completion; keep correcting and pushing. Stop only when 2-3 consecutive failures make no progress, then state the reason and the alternatives.
 - Examples (one parallel, two serial)

   Example 1 (parallel: find the same hotel's complaints on several platforms at once)
   Goal: search 'XX Hotel' on Dianping / Meituan / Ctrip at the same time, each extracting the top 3 complaints from the past year with a verbatim quote and a date, then have the main agent merge them.
   Call flow:
   1) The main agent issues one parallel call:
      - Call run_subagent_parallel_virtual and give each subagent its own agent_id (for example dp_1 / mt_1 / xc_1).
      - intent_1 (Dianping) example:
        Completed so far: nothing
        What you need to do next on top of that: open Dianping, search 'XX Hotel', open the hotel page, go to reviews / negative reviews / low ratings and extract the top 3 complaints of the past year, each with one verbatim quote and a date.
        Information you may need: target hotel = XX Hotel; output format = 1) complaint 2) quote 3) date; if several hotels share the name, confirm the address or district matches the target first.
      - intent_2 (Meituan) / intent_3 (Ctrip) follow the same shape, each stating the app, the path and the output format.
   2) The main agent aggregates: read the returned results and merge the three extractions.
   3) Retry only the failed branch: if only the Meituan branch failed, call again for Meituan only (do not rerun Dianping or Ctrip).
      - For example call run_subagent_virtual again (or run_subagent_parallel_virtual with only intent_2 filled in) and add correction details:
        Completed so far: the last run reached the Meituan hotel list but could not open the review page (the entry may be the 'Reviews' tab).
        What you need to do next on top of that: reopen Meituan, search 'XX Hotel', open the correct hotel page, find the 'Reviews' entry, go to negative / low-rated reviews and output the top 3 in the same format.
        Information you may need: if the page offers several entries such as 'Guest reviews / All reviews / Negative reviews', prefer 'All reviews' and then filter for 'negative / low rating'.

   Example 2 (serial: list first, then handle A→B→C)
   Goal: on the Ctrip hotel list page, first list the first 5 hotels; then process only hotel #1, then hotel #2, and so on.
   Call flow:
   1) Listing stage (one run_subagent_virtual call):
      - The main agent calls run_subagent_virtual(intent=..., agent_id="ctrip_1")
      - intent example:
        Completed so far: nothing
        What you need to do next on top of that: open Ctrip, search 'Hangzhou West Lake hotel', open the list page, list the first 5 hotels visible on screen from top to bottom (name plus price/rating when shown) and stay on the list page without opening any detail.
        Information you may need: the output must include list positions 1-5; you may scroll once to reach 5, but keep the order.
      - Record the returned data.agentId as A for later reuse.
   2) Single-object stage: handle list item #1 (one run_subagent_virtual call reusing agent_id=A)
      - intent example:
        Completed so far: the hotel list is available (1) hotel A 2) hotel B 3) hotel C 4) hotel D 5) hotel E) and the app sits on the list page.
        What you need to do next on top of that: open hotel A, go to its reviews, filter for negative / low ratings and extract the top 3 complaints, each with one verbatim quote. Then return to the list page and confirm the top of the list still shows hotel A/B/C in order.
        Information you may need: target object = list item #1 = hotel A; if the title after opening is not hotel A, go back to the list immediately and tap the correct entry.
   3) Continue with #2, #3, ... (always reuse agent_id=A and spell out 'completed / next / key information' plus 'current target = list item #2 = hotel B' in the intent).

   Example 3 (serial: send a message, emphasising page confirmation and session reuse)
   Goal: send 'I am downstairs' to 'Zhang San' in WeChat and confirm it went out.
   Call flow:
   1) Open and locate the conversation (one run_subagent_virtual call):
      - The main agent calls run_subagent_virtual(intent=..., agent_id="wechat_1")
      - intent example:
        Completed so far: nothing
        What you need to do next on top of that: open WeChat, go to the chat list, search for the contact 'Zhang San' and open the chat with them; the title at the top must read Zhang San.
        Information you may need: if the search returns several matches, confirm by avatar / alias / region; if you are still unsure, go back and say so.
      - Record the returned data.agentId as W for later reuse.
   2) Send and confirm (one run_subagent_virtual call reusing agent_id=W):
      - intent example:
        Completed so far: the chat with 'Zhang San' is open and the title reads Zhang San.
        What you need to do next on top of that: type and send 'I am downstairs'; then confirm in the message list that it is the newest message and carries no obvious failure marker (such as a red exclamation mark).
        Information you may need: if a permission dialog appears or the keyboard covers the input, clear it first; if sending fails, retry once and explain why.
 ''', 
        en: '''
 UI sub-agent usage advice:

 - Screen selection rule (important): omitted agent_id or 'default' => main screen; provided and not 'default' => the requested virtual display session (must be available, otherwise the run fails).

 - Session reuse (important): reuse the same agent_id across calls when possible (use the returned data.agentId) to stay in the same virtual display and app context.
 - Launch first (very important): when you first use an agent_id (new or changed), the intent must start with "Launch <app> ..." so the sub-agent performs a Launch directly instead of searching from the home screen.
 - Stateless per call (important): each call is a new conversation; include all necessary context. Recommended template: Completed so far / Next objective / Useful info.
 - Self-contained intent (important): do not use references like "those five / continue / same as above".
   - For multi-item tasks, list items in "Useful info" (in on-screen order) and specify which one to handle now.
   - If the list is unknown, first ask the sub-agent to identify and restate the list from the current screen, then proceed.
 - Step-by-step alignment (important): do not combine "collect list" + "process all items" in one call. Split into: list first, then process A→B→C.
 - Prefer parallelism (important): for independent subtasks (multi-platform search / multi-entry verification / extraction sub-tasks for the same object), use run_subagent_parallel_virtual. Use different agent_id per branch to avoid interference.
 - Parallel resource constraints (important): parallel branches are limited by available independent apps / virtual displays.
   - The same app/package must not be operated in parallel across two virtual displays / agent_id (it can break app state).
   - Branch count must not exceed available independent apps.
   - Parallel calls must provide target_app_i for each enabled intent_i; all target_app_i must be different.
   - Do not increase parallelism in later rounds; keep the same upper bound and only retry failed branches, or switch to serial.
 - Failure vs done (important): partial success is not done; keep correcting and progressing. Only stop after 2-3 consecutive failures with a clear reason and alternatives.
'''
                    }
                    advice: true
                    parameters: []
                }

                {
                    name: "run_subagent_main"
                    description: {
                        en: "Run the UI sub-agent on the main screen (forced main screen)."
                    }
                    parameters: [
                        {
                            name: "intent"
                            description: {
                                en: "Task intent description"
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "target_app"
                            description: {
                                en: "Target app name/package (optional)"
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps"
                            description: {
                                en: "Maximum execution steps (default: 20)"
                            }
                            type: "number"
                            required: false
                        }
                    ]
                }

                {
                    name: "run_subagent_virtual"
                    description: {
                        en: "Run the UI sub-agent on a virtual-display session (forced virtual screen)."
                    }
                    parameters: [
                        {
                            name: "intent"
                            description: {
                                en: "Task intent description"
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "target_app"
                            description: {
                                en: "Target app name/package (optional)"
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps"
                            description: {
                                en: "Maximum execution steps (default: 20)"
                            }
                            type: "number"
                            required: false
                        }
                        {
                            name: "agent_id"
                            description: {
                                en: "Virtual-screen session agent_id (must be non-'default'; pass to reuse, or omit to reuse returned data.agentId)."
                            }
                            type: "string"
                            required: false
                        }
                    ]
                }

                {
                    name: "run_subagent_parallel_virtual"
                    description: { 
                        zh: '''
Run 1-4 UI subagents in parallel (virtual screens are mandatory).

 Note: every subagent starts from a fresh conversation, so the main agent must write 'completed / next / key information' into each of intent_1..4 separately.
 Give each parallel subagent a different agent_id (it must be passed explicitly and must not be 'default') so two branches never drive the same virtual screen.
 If only some parallel branches fail, follow up with those only (more correction detail, tighter constraints) and never re-run a branch that already succeeded.
 Every intent_i must be self-contained; use different agent_ids; retry only the failed intent_i.
 Typical use: multi-platform parallel search; confirming one object through several entry points; finishing one object's split-up work in parallel before moving to object B.
 '''
                    }
                    parameters: [
                        {
                            name: "intent_1"
                            description: { 
                                en: "Intent for sub-agent #1 (recommended template: Completed so far / Next objective / Useful info)." 
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "target_app_1"
                            description: { 
                                en: "Target app name for sub-agent #1 (required for conflict detection; must be different across branches)." 
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "max_steps_1"
                            description: { 
                                en: "Max steps for sub-agent #1 (default: 20)." 
                            }
                            type: "number"
                            required: false
                        }
                        {
                            name: "agent_id_1"
                            description: { 
                                en: "agent_id for sub-agent #1 (required, must not be 'default'; selects a virtual-display session; use different agent_id per branch)." 
                            }
                            type: "string"
                            required: true
                        }

                        {
                            name: "intent_2"
                            description: { 
                                en: "Intent for sub-agent #2 (optional)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "target_app_2"
                            description: { 
                                en: "Target app name for sub-agent #2 (required when intent_2 is provided; must be different across branches)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps_2"
                            description: { 
                                en: "Max steps for sub-agent #2 (default: 20)." 
                            }
                            type: "number"
                            required: false
                        }
                        {
                            name: "agent_id_2"
                            description: { 
                                en: "agent_id for sub-agent #2 (required when intent_2 is provided, must not be 'default'; selects a virtual-display session; use different agent_id per branch)." 
                            }
                            type: "string"
                            required: false
                        }

                        {
                            name: "intent_3"
                            description: { 
                                en: "Intent for sub-agent #3 (optional)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "target_app_3"
                            description: { 
                                en: "Target app name for sub-agent #3 (required when intent_3 is provided; must be different across branches)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps_3"
                            description: { 
                                en: "Max steps for sub-agent #3 (default: 20)." 
                            }
                            type: "number"
                            required: false
                        }
                        {
                            name: "agent_id_3"
                            description: { 
                                en: "agent_id for sub-agent #3 (required when intent_3 is provided; must not be 'default')." 
                            }
                            type: "string"
                            required: false
                        }

                        {
                            name: "intent_4"
                            description: { 
                                en: "Intent for sub-agent #4 (optional)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "target_app_4"
                            description: { 
                                en: "Target app name for sub-agent #4 (required when intent_4 is provided; must be different across branches)." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps_4"
                            description: { 
                                en: "Max steps for sub-agent #4 (default: 20)." 
                            }
                            type: "number"
                            required: false
                        }
                        {
                            name: "agent_id_4"
                            description: { 
                                en: "agent_id for sub-agent #4 (required when intent_4 is provided; must not be 'default')." 
                            }
                            type: "string"
                            required: false
                        }
                    ]
                }

                {
                    name: "close_all_virtual_displays"
                    description: {
                        en: "Close all virtual displays."
                    }
                    parameters: []
                }

                {
                    name: "run_subagent_main"
                    description: {
                        en: "Run the UI sub-agent on the main screen (forced main screen)."
                    }
                    parameters: [
                        {
                            name: "intent"
                            description: {
                                en: "Task intent description"
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "target_app"
                            description: {
                                en: "Target app name/package (optional)"
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps"
                            description: {
                                en: "Maximum execution steps (default: 20)"
                            }
                            type: "number"
                            required: false
                        }
                    ]
                }
            ]
        }

        {
            id: "main_screen"
            condition: "!ui.virtual_display"
            inheritTools: true
            tools: [
                {
                    name: "usage_advice"
                    description: { 
                        en: '''
 UI sub-agent usage advice (main-screen mode):

 - Screen selection rule (important): main-screen mode always operates on the main screen; agent_id is ignored / not applicable.

 - Launch first (very important): when you need to operate an app for the first time, the intent must start with "Launch <app> ..." so the sub-agent performs Launch directly.
 - Stateless per call (important): each call is a new conversation; include all context. Recommended template: Completed so far / Next objective / Useful info.
 - Self-contained intent (important): do not use references like "those five / continue / same as above".
 - Strictly serial (important): main-screen mode does not support parallel tools; do one clear sub-goal per call.
 - No session reuse (important): main-screen mode does not support agent_id; session reuse strategies do not apply.
 - Failure vs done (important): partial success is not done; keep progressing. Only stop after 2-3 consecutive failures with a clear reason and alternatives.
''' 
                    }
                    advice: true
                    parameters: []
                }

                {
                    name: "run_subagent_main"
                    description: { 
                        en: '''
 Run the UI sub-agent on the main screen (forced main screen).

 Note: main-screen mode does not support virtual sessions and does not support parallel tools.
 ''' 
                    }
                    parameters: [
                        {
                            name: "intent"
                            description: { 
                                en: "Task intent description, e.g. 'Open WeChat and send a message' or 'Search a video on Bilibili'." 
                            }
                            type: "string"
                            required: true
                        }
                        {
                            name: "target_app"
                            description: { 
                                en: "Target app name/package (recommended). Helps with a default Launch/warm-up and avoids operating on the wrong screen. Convention: when the user asks to analyze the current screen/page, do not pass target_app and do not prewarm the virtual display." 
                            }
                            type: "string"
                            required: false
                        }
                        {
                            name: "max_steps"
                            description: { 
                                en: "Maximum execution steps (default: 20). Adjust based on task complexity." 
                            }
                            type: "number"
                            required: false
                        }
                    ]
                }
            ]
        }
    ]
 }*/

const UIAutomationSubAgentTools = (function () {

    const CACHE_KEY = '__vexia_ui_subagent_cached_agent_id';
    function getCachedAgentId(): string | undefined {
        try {
            return (globalThis as unknown as Record<string, string | undefined>)[CACHE_KEY];
        } catch (_e) {
            return undefined;
        }
    }
    function setCachedAgentId(value: unknown) {
        try {
            if (value === undefined || value === null || String(value).length === 0) {
                delete (globalThis as unknown as Record<string, string | undefined>)[CACHE_KEY];
            } else {
                (globalThis as unknown as Record<string, string | undefined>)[CACHE_KEY] = String(value);
            }
        } catch (_e) {
        }
    }

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: unknown;
    }

    function getPackageState(): string | undefined {
        try {
            return getState();
        } catch (_e) {
            return undefined;
        }
    }

    type InstalledAppEntry = { name: string, pkg?: string, raw: string };

    function errorMessage(e: unknown): string {
        return e instanceof Error ? e.message : String(e);
    }

    function getStringArrayFromUnknown(v: unknown): string[] {
        if (!Array.isArray(v)) return [];
        return v.map((x) => String(x || '').trim()).filter((s) => s.length > 0);
    }

    function parseInstalledAppEntry(raw: string): InstalledAppEntry {
        const s = String(raw || '').trim();
        if (!s) return { name: '', raw: '' };
        const open = s.lastIndexOf('(');
        const close = s.lastIndexOf(')');
        if (open >= 0 && close === s.length - 1 && open < close) {
            const name = s.slice(0, open).trim();
            const pkg = s.slice(open + 1, close).trim();
            if (name && pkg) return { name, pkg, raw: s };
        }
        return { name: s, raw: s };
    }

    async function getInstalledApps(): Promise<{ entries: InstalledAppEntry[], names: string[] }> {
        const appList = await Tools.System.listApps(false) as unknown;
        const rawItems = getStringArrayFromUnknown((appList as { packages?: unknown } | null)?.packages);
        const entries = rawItems.map(parseInstalledAppEntry).filter((e) => e.name);
        const nameMap = new Map<string, string>();
        for (const e of entries) nameMap.set(e.name.toLowerCase(), e.name);
        const names = Array.from(nameMap.values()).sort((a, b) => a.localeCompare(b));
        return { entries, names };
    }

    function matchTarget(targetApp: string, installed: InstalledAppEntry[]): { run: string, key: string } | null {
        const t = String(targetApp || '').trim();
        if (!t) return null;
        const tl = t.toLowerCase();
        const m =
            installed.find((a) => (a.pkg || '').toLowerCase() === tl) ||
            installed.find((a) => a.name.toLowerCase() === tl) ||
            installed.find((a) => a.raw.toLowerCase() === tl);
        if (!m) return null;
        const run = m.pkg || m.name;
        return { run, key: run.toLowerCase() };
    }

    async function usage_advice(_params: {}): Promise<ToolResponse> {
        const state = getPackageState();
        const isMainScreen = String(state).toLowerCase() === 'main_screen';
        return {
            success: true,
            message: 'UI subagent usage guidance',
            data: {
                advice: isMainScreen
                    ? ("Main-screen mode: agent_id is not supported and session reuse does not apply; parallel tools are unavailable, so do one clear sub-goal per call (split into several calls when needed).\n" +
                        "Screen selection: omit agent_id or pass 'default' => main screen; any other value => virtual screen (ignored and forced back to the main screen in main-screen mode).\n" +
                        "Launch first (very important): the first time you need to work inside an app, begin the intent with 'Launch the XXX app ...' so the subagent runs Launch instead of hunting for the icon.\n" +
                        "Stateless conversation: every call is a new conversation, so write completed / next / key information into the intent.\n" +
                        "Self-contained: never use 'these five / continue / same as above'; for multi-object tasks either list the items plus the current target, or first have the subagent read the list off the screen and repeat it back.\n" +
                        "Failure and completion: a partial success is not completion; keep pushing until the goal is met, and stop only after 2-3 consecutive failures, explaining why.")
                    : ("Virtual-screen mode: reuse agent_id (carry over data.agentId) to stay on the same virtual screen and in the same app context.\n" +
                        "Screen selection: omit agent_id or pass 'default' => main screen; any other value => that virtual-screen session (the virtual screen must be available, otherwise the call fails). To avoid touching the main screen by accident, pass agent_id explicitly on the first call in virtual-screen mode.\n" +
                        "Launch first (very important): the first time you use an agent_id (new or changed), the intent must begin with 'Launch the XXX app ...' so the subagent runs Launch instead of hunting for the icon.\n" +
                        "Stateless conversation: every call is a new conversation, so write completed / next / key information into the intent.\n" +
                        "Self-contained: never use 'these five / continue / same as above'; for multi-object tasks either list the items plus the current target, or first have the subagent read the list off the screen and repeat it back.\n" +
                        "Alignment + parallelism: list first, then item by item (A→B→C); independent subtasks and multi-entry checks of one object go parallel (run_subagent_parallel_virtual), and only failed branches are retried.\n" +
                        "Parallel resource limits: the branch count is capped by the independent apps and virtual screens available; the same app or package must never run in two virtual screens or agent_ids at once (it breaks the app). Every parallel call must pass target_app_i = the target app name with distinct values per branch; the second or Nth parallel round must not raise the parallelism - keep the ceiling, retry only the failed branches, or go serial.\n" +
                        "Failure and completion: a partial success is not completion; keep pushing until the goal is met, and stop only after 2-3 consecutive failures, explaining why."
                    ),
            },
        };
    }

    async function run_subagent_internal(params: { intent: string, max_steps?: number, agent_id?: string, target_app?: string }): Promise<ToolResponse> {
        const { intent, max_steps, agent_id, target_app } = params;
        const state = getPackageState();
        const isMainScreen = String(state).toLowerCase() === 'main_screen';

        const explicitAgentId = (agent_id === undefined || agent_id === null) ? '' : String(agent_id).trim();
        const cachedAgentId = getCachedAgentId();

        let agentIdToUse: string | undefined;
        if (isMainScreen) {
            agentIdToUse = 'default';
        } else {
            agentIdToUse = explicitAgentId.length > 0 ? explicitAgentId : cachedAgentId;
            if (agentIdToUse === undefined || agentIdToUse === null || String(agentIdToUse).trim().length === 0) {
                return {
                    success: false,
                    message: "No agent_id in virtual-screen mode: to avoid touching the main screen, pass agent_id explicitly (and not 'default') to use a virtual-screen session, or complete one successful call first and reuse the returned data.agentId.",
                };
            }
        }

        let targetAppForRun = target_app;
        if (target_app && String(target_app).trim().length > 0) {
            const installed = await getInstalledApps();
            const matched = matchTarget(target_app, installed.entries);
            if (!matched) {
                return {
                    success: false,
                    message: `Target app not found: target_app="${String(target_app).trim()}" is not among the installed apps. The list of installed app names was returned.`,
                    data: {
                        target_app: String(target_app).trim(),
                        installed_apps: installed.names,
                    },
                };
            }
            targetAppForRun = matched.run;
        }

        const result = await Tools.UI.runSubAgent(intent, max_steps, agentIdToUse, targetAppForRun) as unknown;
        const agentId = (result as { agentId?: unknown } | null)?.agentId;
        if (agentId && String(agentId).trim().length > 0 && String(agentId).trim().toLowerCase() !== 'default') {
            setCachedAgentId(agentId);
        }
        return {
            success: true,
            message: 'UI subagent finished',
            data: result,
        };
    }

    async function run_subagent_main(params: { intent: string, max_steps?: number, target_app?: string }): Promise<ToolResponse> {
        const { intent, max_steps, target_app } = params;
        return run_subagent_internal({ intent, max_steps, target_app, agent_id: 'default' });
    }

    async function run_subagent_virtual(params: { intent: string, max_steps?: number, agent_id?: string, target_app?: string }): Promise<ToolResponse> {
        const { intent, max_steps, agent_id, target_app } = params;

        const explicitAgentId = (agent_id === undefined || agent_id === null) ? '' : String(agent_id).trim();
        const cachedAgentId = getCachedAgentId();
        const agentIdToUse = explicitAgentId.length > 0 ? explicitAgentId : cachedAgentId;

        if (agentIdToUse === undefined || agentIdToUse === null || String(agentIdToUse).trim().length === 0 || String(agentIdToUse).trim().toLowerCase() === 'default') {
            return {
                success: false,
                message: "Virtual-screen mode needs an agent_id other than 'default': pass agent_id explicitly (not 'default'), or complete one successful call first and reuse the returned data.agentId.",
            };
        }

        return run_subagent_internal({ intent, max_steps, target_app, agent_id: String(agentIdToUse) });
    }

    type Slot = 1 | 2 | 3 | 4;
    type ParallelParams = {
        intent_1: string, target_app_1: string, max_steps_1?: number, agent_id_1?: string,
        intent_2?: string, target_app_2?: string, max_steps_2?: number, agent_id_2?: string,
        intent_3?: string, target_app_3?: string, max_steps_3?: number, agent_id_3?: string,
        intent_4?: string, target_app_4?: string, max_steps_4?: number, agent_id_4?: string,
    };

    async function run_subagent_parallel_internal(params: ParallelParams): Promise<ToolResponse> {
        const state = getPackageState();
        const isMainScreen = String(state).toLowerCase() === 'main_screen';
        if (isMainScreen) {
            return {
                success: false,
                message: "Main-screen mode does not support run_subagent_parallel_virtual. Use run_subagent_main and run serially.",
            };
        }

        const slots: Slot[] = [1, 2, 3, 4];
        type IntentKey = `intent_${Slot}`;
        type TargetKey = `target_app_${Slot}`;
        type MaxStepsKey = `max_steps_${Slot}`;
        type AgentIdKey = `agent_id_${Slot}`;

        const activeSlots = slots
            .map((i) => {
                const intent = params[`intent_${i}` as IntentKey];
                if (!intent || intent.trim().length === 0) return null;
                const targetApp = params[`target_app_${i}` as TargetKey];
                return { index: i, targetApp };
            })
            .filter((x): x is { index: Slot, targetApp: string | undefined } => Boolean(x));

        const missingTargets = activeSlots
            .filter((s) => s.targetApp === undefined || s.targetApp === null || String(s.targetApp).trim().length === 0)
            .map((s) => s.index);
        if (missingTargets.length > 0) {
            return {
                success: false,
                message: `Parallel argument error: intent_${missingTargets.join(', intent_')} is missing target_app_${missingTargets.join(', target_app_')} (the target app name). Every enabled branch must pass a target app name so the "same app in two virtual screens or agent_ids" conflict can be detected.`,
            };
        }

        const missingAgentIds = activeSlots
            .filter((s) => {
                const v = params[`agent_id_${s.index}` as AgentIdKey];
                const id = v === undefined || v === null ? '' : String(v).trim();
                return id.length === 0 || id.toLowerCase() === 'default';
            })
            .map((s) => s.index);
        if (missingAgentIds.length > 0) {
            return {
                success: false,
                message: `Parallel argument error: in virtual-screen parallel mode every enabled branch must pass an agent_id other than 'default'. Branches with a missing or invalid agent_id: ${missingAgentIds.map((i) => `#${i}`).join(', ')}.`,
            };
        }

        const installed = await getInstalledApps();
        const resolvedBySlot = new Map<Slot, { key: string, run: string }>();
        const missingApps: string[] = [];

        for (const s of activeSlots) {
            const t = String(s.targetApp || '').trim();
            const m = matchTarget(t, installed.entries);
            if (!m) missingApps.push(t);
            else resolvedBySlot.set(s.index, m);
        }

        if (missingApps.length) {
            return {
                success: false,
                message: `Target app not found: the target_app list contains apps that are not installed: ${missingApps.map((s) => `"${String(s).trim()}"`).join(', ')}. The list of installed app names was returned.`,
                data: {
                    missing_apps: missingApps,
                    installed_apps: installed.names,
                },
            };
        }

        const used: Record<string, number> = {};
        for (const s of activeSlots) {
            const key = resolvedBySlot.get(s.index)?.key || String(s.targetApp).trim().toLowerCase();
            const prev = used[key];
            if (prev !== undefined) {
                return {
                    success: false,
                    message: `Parallel argument error: target_app_${prev} and target_app_${s.index} are the same target app ("${String(s.targetApp).trim()}"). The same app cannot run in two virtual screens or agent_ids at the same time.`,
                };
            }
            used[key] = s.index;
        }

        type ParallelSubAgentResult =
            | { index: Slot, success: true, result: unknown }
            | { index: Slot, success: false, error: string };

        const tasks = slots
            .map((i) => {
                const intent = params[`intent_${i}` as IntentKey];
                if (!intent || intent.trim().length === 0) return null;

                const maxSteps = params[`max_steps_${i}` as MaxStepsKey];
                const agentId = params[`agent_id_${i}` as AgentIdKey];
                const targetApp = resolvedBySlot.get(i)?.run ?? params[`target_app_${i}` as TargetKey];

                return (async (): Promise<ParallelSubAgentResult> => {
                    try {
                        const result = await Tools.UI.runSubAgent(
                            String(intent),
                            maxSteps === undefined ? undefined : Number(maxSteps),
                            agentId === undefined || agentId === null || String(agentId).trim().length === 0 ? undefined : String(agentId).trim(),
                            targetApp
                        ) as unknown;
                        return { index: i, success: true, result };
                    } catch (e: unknown) {
                        return { index: i, success: false, error: errorMessage(e) };
                    }
                })();
            })
            .filter((x): x is Promise<ParallelSubAgentResult> => x !== null);

        const results = await Promise.all(tasks);
        const okCount = results.filter((r) => r.success).length;
        return {
            success: true,
            message: `Parallel UI subagents finished: ${okCount} succeeded / ${results.length} total`,
            data: {
                results,
            },
        };
    }

    async function run_subagent_parallel_virtual(params: ParallelParams): Promise<ToolResponse> {
        return run_subagent_parallel_internal(params);
    }

    async function close_all_virtual_displays(_params: {}): Promise<ToolResponse> {
        const result = await toolCall('close_all_virtual_displays', {});
        const ok = (result as { success?: boolean } | null)?.success !== false;
        const error = (result as { error?: unknown } | null)?.error;
        return {
            success: ok,
            message: ok
                ? 'All virtual screens closed.'
                : `Failed to close virtual screens: ${error ? String(error) : 'unknown error'}`,
            data: result,
        };
    }

    async function wrapToolExecution<P>(func: (params: P) => Promise<ToolResponse>, params: P) {
        try {
            const result = await func(params);
            complete(result);
        } catch (error: unknown) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${errorMessage(error)}`,
            });
        }
    }

    return {
        usage_advice: (params: {}) => wrapToolExecution(usage_advice, params),
        run_subagent_main: (params: { intent: string, max_steps?: number, target_app?: string }) => wrapToolExecution(run_subagent_main, params),
        run_subagent_virtual: (params: { intent: string, max_steps?: number, agent_id?: string, target_app?: string }) => wrapToolExecution(run_subagent_virtual, params),
        close_all_virtual_displays: (params: {}) => wrapToolExecution(close_all_virtual_displays, params),
        run_subagent_parallel_virtual: (params: {
            intent_1: string, target_app_1: string, max_steps_1?: number, agent_id_1?: string,
            intent_2?: string, target_app_2?: string, max_steps_2?: number, agent_id_2?: string,
            intent_3?: string, target_app_3?: string, max_steps_3?: number, agent_id_3?: string,
            intent_4?: string, target_app_4?: string, max_steps_4?: number, agent_id_4?: string,
        }) => wrapToolExecution(run_subagent_parallel_virtual, params),
    };
})();

exports.usage_advice = UIAutomationSubAgentTools.usage_advice;
exports.run_subagent_main = UIAutomationSubAgentTools.run_subagent_main;
exports.run_subagent_virtual = UIAutomationSubAgentTools.run_subagent_virtual;
exports.close_all_virtual_displays = UIAutomationSubAgentTools.close_all_virtual_displays;
exports.run_subagent_parallel_virtual = UIAutomationSubAgentTools.run_subagent_parallel_virtual;
