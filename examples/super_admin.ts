/*
METADATA
{
    "name": "super_admin",

    "display_name": {
        "en": "Super Admin"
    },
    "description": { "en": "Super admin toolkit providing advanced terminal and shell capabilities. The terminal tool runs in an Ubuntu environment (with sdcard/storage mounted). The shell tool executes Android system commands directly via Shizuku/Root. Useful for low-level system administration and CLI operations." },
    "enabledByDefault": true,
    "category": "System",
    "tools": [
        {
            "name": "terminal",
            "description": { "en": "Execute commands in an Ubuntu environment and collect output. Environment: full Ubuntu system with sdcard/storage mounted, allowing access to Android storage. Automatically preserves working-directory context. Strongly recommend explicitly passing timeoutMs every time to avoid hangs. Do not use commands such as `set -e` or `set -o errexit` that change shell exit behavior, because they can cause the terminal session to exit and hang. If omitted, foreground mode defaults to 15s timeout; background=true does not use this default timeout. When a command times out, the current command is cancelled and the terminal session is kept." },
            "parameters": [
                {
                    "name": "command",
                    "description": { "en": "Command to execute." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "background",
                    "description": { "en": "Run command in background. 'true' runs in background and returns immediately (good for long-running tasks like servers; AI will not receive output). 'false' or omitted runs in foreground and returns the command result." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "timeoutMs",
                    "description": { "en": "Optional timeout (ms, minimum 3000ms). Strongly recommended to pass explicitly; if omitted, foreground defaults to 15000ms, and background=true does not use the default timeout." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "terminal_wait",
            "description": { "en": "Wait until the previous command in the same terminal session finishes. Unlike sleep, this tool can return early as soon as the command actually completes. On timeout, the currently executing command is cancelled and the terminal session is kept." },
            "parameters": [
                {
                    "name": "sessionId",
                    "description": { "en": "Optional target session ID. If omitted, uses the current tool session's default terminal; subagent runs are isolated, and calls without a tool-session context use super_admin_default_session." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "timeoutMs",
                    "description": { "en": "Optional timeout (ms, minimum 3000ms). Defaults to 300000ms (5 minutes) if omitted." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "terminal_getscreen",
            "description": { "en": "Get the visible screen content for the target terminal session (single screen only, no scrollback history). Pass sessionId to target a session; if omitted, uses the current chat's default session." },
            "parameters": [
                {
                    "name": "sessionId",
                    "description": { "en": "Optional target session ID. If omitted, uses the current tool session's default terminal; subagent runs are isolated, and calls without a tool-session context use super_admin_default_session." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "terminal_input",
            "description": { "en": "Write input to the target terminal session. Pass sessionId to target a session; if omitted, uses the current chat's default session. Provide at least one of input or control. Typical usage: send input first, then control=enter to submit; use control=ctrl with input=c for Ctrl+C." },
            "parameters": [
                {
                    "name": "sessionId",
                    "description": { "en": "Optional target session ID. If omitted, uses the current tool session's default terminal; subagent runs are isolated, and calls without a tool-session context use super_admin_default_session." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "input",
                    "description": { "en": "Text to write to terminal." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "control",
                    "description": { "en": "Control key, e.g. enter / tab / esc / ctrl." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "shell",
            "description": { "en": "Execute shell commands directly on Android with Shizuku/Root. Environment: direct Android system access with system-level privileges, suitable for low-level commands such as pm/am." },
            "parameters": [
                {
                    "name": "command",
                    "description": { "en": "Shell command to execute." },
                    "type": "string",
                    "required": true
                }
            ]
        }
    ]
}*/

const superAdmin = (function () {
    const MAX_INLINE_TERMINAL_OUTPUT_CHARS = 12_000;
    const DEFAULT_FOREGROUND_TIMEOUT_MS = 15_000;
    const DEFAULT_WAIT_TIMEOUT_MS = 300_000;
    const MIN_TIMEOUT_MS = 3_000;
    const DEFAULT_TERMINAL_SESSION_NAME = "super_admin_default_session";
    const BACKGROUND_TERMINAL_SESSION_PREFIX = "super_admin_background";

    function getCurrentChatSessionSuffix(): string {
        const toolSessionId = getToolSessionId();
        if (toolSessionId === undefined) {
            return "";
        }
        const normalizedToolSessionId = toolSessionId.trim();
        if (!normalizedToolSessionId) {
            return "";
        }
        return normalizedToolSessionId.replace(/[^a-zA-Z0-9._-]+/g, "_");
    }

    function getDefaultTerminalSessionName(): string {
        const chatSuffix = getCurrentChatSessionSuffix();
        return chatSuffix
            ? `${DEFAULT_TERMINAL_SESSION_NAME}_${chatSuffix}`
            : DEFAULT_TERMINAL_SESSION_NAME;
    }

    function getBackgroundTerminalSessionName(): string {
        const chatSuffix = getCurrentChatSessionSuffix();
        const prefix = chatSuffix
            ? `${BACKGROUND_TERMINAL_SESSION_PREFIX}_${chatSuffix}`
            : BACKGROUND_TERMINAL_SESSION_PREFIX;
        return `${prefix}_${Date.now()}`;
    }

    interface TerminalExecutionFailure {
        message: string;
        data: TerminalCommandResultData;
    }

    function isTerminalExecutionFailure(error: unknown): error is TerminalExecutionFailure {
        if (typeof error !== "object" || error === null ||
            !("message" in error) || typeof error.message !== "string" || !("data" in error)) return false;
        const data = error.data;
        if (typeof data !== "object" || data === null) return false;
        return "command" in data && typeof data.command === "string" &&
            "output" in data && typeof data.output === "string" &&
            "sessionId" in data && typeof data.sessionId === "string" &&
            "exitCode" in data && typeof data.exitCode === "number" &&
            "sessionAlive" in data && typeof data.sessionAlive === "boolean";
    }

    async function executeTerminalWithDetails(sessionId: string, command: string, timeout: number | undefined): Promise<{
        result: TerminalCommandResultData;
        failureMessage: string | null;
    }> {
        try {
            return { result: await Tools.System.terminal.exec(sessionId, command, timeout), failureMessage: null };
        } catch (error) {
            console.error("[terminal/execute]", error);
            // A failed command already ran. Preserve its typed evidence without executing it again.
            if (!isTerminalExecutionFailure(error)) throw error;
            return { result: error.data, failureMessage: error.message };
        }
    }

    async function persistTerminalOutputIfTooLong(command: string, result: TerminalCommandResultData) {
        const outputStr = result.output;

        if (outputStr.length <= MAX_INLINE_TERMINAL_OUTPUT_CHARS) {
            return null;
        }

        await Tools.Files.mkdir(VEXIA_CLEAN_ON_EXIT_DIR, true);

        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const rand = Math.floor(Math.random() * 1_000_000);
        const filePath = `${VEXIA_CLEAN_ON_EXIT_DIR}/terminal_output_${timestamp}_${rand}.log`;

        await Tools.Files.write(filePath, outputStr, false);

        return {
            command,
            output: "(saved_to_file)",
            exitCode: result.exitCode,
            sessionId: result.sessionId,
            timedOut: result.timedOut === true,
            sessionAlive: result.sessionAlive,
            context_preserved: result.sessionAlive,
            output_saved_to: filePath,
            output_chars: outputStr.length,
            vexia_clean_on_exit_dir: VEXIA_CLEAN_ON_EXIT_DIR,
            hint: "Output is large and saved to file. Use read_file_part or grep_code to inspect it.",
        };
    }

    /**
     * Run a terminal command in the Ubuntu environment and collect the output
     * Runtime: a full Ubuntu system with sdcard and storage mounted
     * Do not use set -e / set -o errexit or anything that changes shell exit behaviour; it can kill the terminal session and hang it
     * @param command - the command to run
     * @param background - run in the background ("true" returns immediately, suited to long-lived tasks such as starting a server; the AI does not receive the output of that command)
     * @param timeoutMs - optional timeout in milliseconds, minimum 3000. Pass it explicitly when you can; foreground calls default to 15000ms and background mode ignores that default.
     */
    async function terminal(params: { command: string, background?: string, timeoutMs?: string }): Promise<any> {
        try {
            if (!params.command) {
                throw new Error("The command must not be empty");
            }

            const command = params.command;
            const background = params.background;
            const timeoutMs = params.timeoutMs;

            console.log(`Running terminal command: ${command}`);

            const isBackground = background === "true";
            let timeout: number | undefined;
            if (!isBackground) {
                if (timeoutMs !== undefined) {
                    const parsedTimeout = parseInt(timeoutMs, 10);
                    if (!Number.isFinite(parsedTimeout) || parsedTimeout < MIN_TIMEOUT_MS) {
                        throw new Error(`timeoutMs must be an integer of at least ${MIN_TIMEOUT_MS} milliseconds`);
                    }
                    timeout = parsedTimeout;
                } else {
                    timeout = DEFAULT_FOREGROUND_TIMEOUT_MS;
                }
            }

            if (isBackground) {
                const session = await Tools.System.terminal.create(getBackgroundTerminalSessionName());
                const sessionId = session.sessionId;

                // Run the command through the system tool
                (async () => {
                    try {
                        await Tools.System.terminal.exec(sessionId, command);
                    } catch (error) {
                        console.error(`[terminal/background] error: ${error.message}`);
                        console.error(error.stack);
                    }
                })();

                return {
                    command: command,
                    background: true,
                    sessionId: sessionId,
                    started: true
                };
            }

            // Create or reuse the default session
            const session = await Tools.System.terminal.create(getDefaultTerminalSessionName());
            const sessionId = session.sessionId;

            // Run the command through the system tool
            const execution = await executeTerminalWithDetails(sessionId, command, timeout);
            const result = execution.result;
            const timedOut = result.timedOut === true;

            const persistedResult = await persistTerminalOutputIfTooLong(command, result);
            const terminalResult = persistedResult === null
                ? {
                    command: command,
                    output: result.output,
                    exitCode: result.exitCode,
                    sessionId: result.sessionId,
                    timedOut: timedOut,
                    timeoutMsUsed: timeout,
                    sessionAlive: result.sessionAlive,
                    context_preserved: result.sessionAlive
                }
                : { ...persistedResult, timeoutMsUsed: timeout };

            // The SDK returns timeout details for compatibility; the model-facing tool must
            // still fail, including the output or its persisted-file reference in data.
            if (timedOut || execution.failureMessage !== null) {
                return {
                    success: false,
                    message: timedOut ? `Command timed out after ${timeout}ms` : execution.failureMessage,
                    data: terminalResult
                };
            }

            return terminalResult;
        } catch (error) {
            console.error(`[terminal] error: ${error.message}`);
            console.error(error.stack);

            throw error;
        }
    }

    async function bash(params: { command: string, background?: string, timeoutMs?: string }): Promise<any> {
        return terminal(params);
    }

    /**
     * Wait until the previous command in the same terminal session has finished
     * How it works: append an internal marker command to the session. Sessions run in order, so once the marker starts the earlier commands have finished.
     * @param sessionId - optional session id; defaults to the current tool session, or super_admin_default_session outside a tool session
     * @param timeoutMs - optional timeout in milliseconds, minimum 3000; defaults to 300000
     */
    async function terminal_wait(params: { sessionId?: string, timeoutMs?: string } = {}): Promise<any> {
        try {
            const timeoutMs = params.timeoutMs;
            let timeout = DEFAULT_WAIT_TIMEOUT_MS;
            if (timeoutMs !== undefined) {
                const parsedTimeout = parseInt(timeoutMs, 10);
                if (!Number.isFinite(parsedTimeout) || parsedTimeout < MIN_TIMEOUT_MS) {
                    throw new Error(`timeoutMs must be an integer of at least ${MIN_TIMEOUT_MS} milliseconds`);
                }
                timeout = parsedTimeout;
            }

            const session =
                params.sessionId
                    ? { sessionId: params.sessionId }
                    : await Tools.System.terminal.create(getDefaultTerminalSessionName());
            const sessionId = session.sessionId;

            const marker = `__VEXIA_TERMINAL_WAIT_DONE_${Date.now()}_${Math.floor(Math.random() * 1_000_000)}__`;
            const waitCommand = `printf '${marker}\\n'`;
            const startedAt = Date.now();
            const execution = await executeTerminalWithDetails(sessionId, waitCommand, timeout);
            const result = execution.result;
            const elapsedMs = Date.now() - startedAt;
            const timedOut = result.timedOut === true;
            const outputStr = result.output;
            const markerSeen = outputStr.includes(marker);

            const waitResult = {
                sessionId,
                timedOut,
                timeoutMsUsed: timeout,
                elapsedMs,
                waitCompleted: execution.failureMessage === null && !timedOut && markerSeen,
                markerSeen,
                exitCode: result.exitCode,
                sessionAlive: result.sessionAlive,
                context_preserved: result.sessionAlive
            };

            // A missing completion marker is not a successful wait. Keep the execution
            // details with the failure, so the caller can inspect the same session.
            if (execution.failureMessage !== null || timedOut || !markerSeen) {
                return {
                    success: false,
                    message: execution.failureMessage !== null ? execution.failureMessage : timedOut
                        ? `Terminal wait timed out after ${timeout}ms`
                        : "Terminal wait completed without observing the completion marker",
                    data: { ...waitResult, output: outputStr }
                };
            }

            return waitResult;
        } catch (error) {
            console.error(`[terminal_wait] error: ${error.message}`);
            console.error(error.stack);
            throw error;
        }
    }

    /**
     * Run a shell command on Android through Shizuku or root
     * Runtime: direct access to Android with system-level privileges
     * @param command - the shell command to run
     */
    async function shell(params: { command: string }): Promise<any> {
        try {
            if (!params.command) {
                throw new Error("The command must not be empty");
            }
            const command = params.command;

            console.log(`Running shell command: ${command}`);

            // Run the shell operation through Shizuku or root
            const result = await Tools.System.shell(`${command}`);

            return {
                command: command,
                output: result.output,
                exitCode: result.exitCode
            };
        } catch (error) {
            console.error(`[shell] error: ${error.message}`);
            console.error(error.stack);

            throw error;
        }
    }

    /**
     * Read what the target terminal session shows (one screen, no history)
     * @param sessionId - optional session id; defaults to the current tool session, or super_admin_default_session outside a tool session
     */
    async function terminal_getscreen(params: { sessionId?: string } = {}): Promise<any> {
        try {
            const session =
                params.sessionId
                    ? { sessionId: params.sessionId }
                    : await Tools.System.terminal.create(getDefaultTerminalSessionName());
            const sessionId = session.sessionId;
            const result = await Tools.System.terminal.screen(sessionId);
            return {
                sessionId: result.sessionId ?? sessionId,
                rows: result.rows,
                cols: result.cols,
                content: result.content
            };
        } catch (error) {
            console.error(`[terminal_getscreen] error: ${error.message}`);
            console.error(error.stack);
            throw error;
        }
    }

    /**
     * Write input into the target terminal session
     * @param sessionId - optional session id; defaults to the current tool session, or super_admin_default_session outside a tool session
     * @param input - text input
     * @param control - control key
     */
    async function terminal_input(params: { sessionId?: string, input?: string, control?: string } = {}): Promise<any> {
        try {
            if (params.input === undefined && params.control === undefined) {
                throw new Error("Provide at least one of input or control");
            }

            const session =
                params.sessionId
                    ? { sessionId: params.sessionId }
                    : await Tools.System.terminal.create(getDefaultTerminalSessionName());
            const sessionId = session.sessionId;
            const result = await Tools.System.terminal.input(sessionId, {
                input: params.input,
                control: params.control
            });

            return {
                sessionId,
                input: params.input,
                control: params.control,
                result
            };
        } catch (error) {
            console.error(`[terminal_input] error: ${error.message}`);
            console.error(error.stack);
            throw error;
        }
    }

    return {
        terminal,
        bash,
        terminal_wait,
        terminal_getscreen,
        terminal_input,
        shell
    };
})();

// Exported one by one
exports.terminal = superAdmin.terminal;
exports.bash = superAdmin.bash;
exports.terminal_wait = superAdmin.terminal_wait;
exports.terminal_getscreen = superAdmin.terminal_getscreen;
exports.terminal_input = superAdmin.terminal_input;
exports.shell = superAdmin.shell; 
