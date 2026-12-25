package com.ai.assistance.vexia.core.config

import com.ai.assistance.vexia.data.model.SystemToolPromptCategory
import com.ai.assistance.vexia.data.model.ToolPrompt
import com.ai.assistance.vexia.data.model.ToolParameterSchema

object SystemToolPromptsInternal {

    val internalToolCategories: List<SystemToolPromptCategory> =
        listOf(
            SystemToolPromptCategory(
                categoryName = "Internal Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "execute_shell",
                            description = "Execute a device shell command.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "command",
                                        type = "string",
                                        description = "shell command to execute",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "apply_file",
                            description = "Applies edits to a file by finding and replacing/deleting a matched content block.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "path", type = "string", description = "file path", required = true),
                                    ToolParameterSchema(name = "environment", type = "string", description = "optional, same as read_file environment", required = false),
                                    ToolParameterSchema(name = "type", type = "string", description = "operation type: replace | delete | create", required = true),
                                    ToolParameterSchema(name = "old", type = "string", description = "the exact content to be matched and replaced/deleted (required for replace/delete)", required = false),
                                    ToolParameterSchema(name = "new", type = "string", description = "the new content to insert (required for replace/create)", required = false)
                                ),
                            details = """
  - **How it works**:
    - The tool finds the best fuzzy match of `old` in the current file content (not by line numbers) and applies the requested operation.
    - You can call this tool multiple times to apply multiple independent edits.

  - **Parameters**:
    - `type`:
      - `replace`: replace the matched `old` content with `new`
      - `delete`: delete the matched `old` content
      - `create`: create the file when it does not exist (write `new` as full file content)
    - `old`: required for `replace` / `delete`
    - `new`: required for `replace` / `create`

  - **CRITICAL RULES**:
    1. **If you need to rewrite a whole existing file**: do **NOT** use apply_file to overwrite it. Instead, call `delete_file` first, then use `apply_file` with `type=create`.
    2. **If you need to modify an existing file**: you **MUST** use `type=replace` (or `type=delete`) and provide `old` / `new`. Do **NOT** delete the whole file and rewrite it.
"""
                        ),
                        ToolPrompt(
                            name = "create_terminal_session",
                            description = "Create or get a terminal session.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "session_name",
                                        type = "string",
                                        description = "terminal session name",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "execute_in_terminal_session",
                            description = "Execute a command in a terminal session and collect full output.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "session_id",
                                        type = "string",
                                        description = "terminal session id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "command",
                                        type = "string",
                                        description = "command to execute",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "timeout_ms",
                                        type = "integer",
                                        description = "optional, command timeout in milliseconds",
                                        required = false,
                                        default = "1800000"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "execute_hidden_terminal_command",
                            description = "Execute a command in a hidden non-PTY terminal executor. Commands using the same executor_key reuse the same hidden login context and are not shown in the visible terminal UI.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "command",
                                        type = "string",
                                        description = "command to execute",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "executor_key",
                                        type = "string",
                                        description = "optional, hidden executor key used to reuse the same background shell context",
                                        required = false,
                                        default = "default"
                                    ),
                                    ToolParameterSchema(
                                        name = "timeout_ms",
                                        type = "integer",
                                        description = "optional, command timeout in milliseconds",
                                        required = false,
                                        default = "120000"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "input_in_terminal_session",
                            description = "Write input to a terminal session. At least one of input or control is required. Typical usage is sending input first, then control=enter to submit.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "session_id",
                                        type = "string",
                                        description = "terminal session id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "input",
                                        type = "string",
                                        description = "text to write to the terminal (can include newlines)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "control",
                                        type = "string",
                                        description = "control key or modifier (e.g. enter/tab/esc/up/down/left/right/home/end/pageup/pagedown, or ctrl with input=c for Ctrl+C)",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "close_terminal_session",
                            description = "Close a terminal session.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "session_id",
                                        type = "string",
                                        description = "terminal session id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_terminal_session_screen",
                            description = "Get only the current visible PTY screen content for a terminal session (single screen, no scrollback/history).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "session_id",
                                        type = "string",
                                        description = "terminal session id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "music_play",
                            description = "Play audio inside the app using the built-in music player.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "source",
                                        type = "string",
                                        description = "audio source",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "source_type",
                                        type = "string",
                                        description = "source type: path | url | uri",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "title",
                                        type = "string",
                                        description = "optional display title",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "artist",
                                        type = "string",
                                        description = "optional display artist",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "loop",
                                        type = "boolean",
                                        description = "optional, repeat this track",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "volume",
                                        type = "number",
                                        description = "optional, 0 to 1",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "start_position_ms",
                                        type = "integer",
                                        description = "optional start position in milliseconds",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "music_play_queue",
                            description = "Play an audio queue inside the app using the built-in music player.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "items",
                                        type = "array",
                                        description = "track objects with source, source_type, optional title, optional artist",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "loop",
                                        type = "boolean",
                                        description = "optional, repeat the queue",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "volume",
                                        type = "number",
                                        description = "optional, 0 to 1",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "start_index",
                                        type = "integer",
                                        description = "optional zero-based queue start index",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "start_position_ms",
                                        type = "integer",
                                        description = "optional start position in milliseconds for the first track",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "music_pause",
                            description = "Pause the current app music playback.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "music_resume",
                            description = "Resume the current app music playback.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "music_stop",
                            description = "Stop the current app music playback.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "music_seek",
                            description = "Seek the current app music playback.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "position_ms",
                                        type = "integer",
                                        description = "target position in milliseconds",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "music_set_volume",
                            description = "Set the current app music playback volume.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "volume",
                                        type = "number",
                                        description = "volume from 0 to 1",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "music_status",
                            description = "Get the current app music playback status.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "browser_click",
                            description = "Click an element on the current page by browser_snapshot ref, including refs inside same-origin iframes.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "ref", type = "string", description = "target element ref from browser_snapshot output; provide ref or selector", required = false),
                                    ToolParameterSchema(name = "selector", type = "string", description = "optional CSS selector fallback when ref is not available", required = false),
                                    ToolParameterSchema(name = "element", type = "string", description = "optional, human-readable element description", required = false),
                                    ToolParameterSchema(name = "doubleClick", type = "boolean", description = "optional, perform a double click instead of a single click", required = false, default = "false"),
                                    ToolParameterSchema(name = "button", type = "string", description = "optional mouse button: left/right/middle", required = false, default = "left"),
                                    ToolParameterSchema(name = "modifiers", type = "array", description = "optional modifier keys array: Alt/Control/ControlOrMeta/Meta/Shift", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_close",
                            description = "Close the current browser tab. Closing the last tab also closes the browser overlay.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "browser_close_all",
                            description = "Close all browser tabs. This also closes the browser overlay.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "browser_console_messages",
                            description = "Read browser console messages for the current page.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "level", type = "string", description = "optional console level: error/warning/info/debug", required = false, default = "info"),
                                    ToolParameterSchema(name = "filename", type = "string", description = "optional output file name for large results", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_drag",
                            description = "Perform drag and drop between two page elements.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "startElement", type = "string", description = "human-readable source element description", required = true),
                                    ToolParameterSchema(name = "startRef", type = "string", description = "source element ref from browser_snapshot output", required = true),
                                    ToolParameterSchema(name = "endElement", type = "string", description = "human-readable target element description", required = true),
                                    ToolParameterSchema(name = "endRef", type = "string", description = "target element ref from browser_snapshot output", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_evaluate",
                            description = "Evaluate a JavaScript function on the page or on a target element.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "function", type = "string", description = "() => { ... } or (element) => { ... }", required = true),
                                    ToolParameterSchema(name = "element", type = "string", description = "optional, human-readable element description", required = false),
                                    ToolParameterSchema(name = "ref", type = "string", description = "optional target element ref; required when element is provided", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_file_upload",
                            description = "Upload one or multiple files to the active file chooser. Omit paths to cancel the chooser.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "paths", type = "array", description = "optional absolute file paths", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_fill_form",
                            description = "Fill multiple form fields on the current page.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "fields", type = "array", description = "array of field objects with name/type/value plus ref or selector", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_handle_dialog",
                            description = "Accept or dismiss the currently open dialog.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "accept", type = "boolean", description = "true to accept, false to dismiss", required = true),
                                    ToolParameterSchema(name = "promptText", type = "string", description = "optional prompt text when handling a prompt dialog", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_hover",
                            description = "Hover over an element on the current page.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "element", type = "string", description = "optional, human-readable element description", required = false),
                                    ToolParameterSchema(name = "ref", type = "string", description = "target element ref from browser_snapshot output", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_navigate",
                            description = "Navigate the active browser tab to a URL. If no tab exists yet, the first tab is created automatically.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "url", type = "string", description = "target URL", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_navigate_back",
                            description = "Go back in the current tab history.",
                            parametersStructured = emptyList()
                        ),
                        ToolPrompt(
                            name = "browser_network_requests",
                            description = "Read network requests recorded for the current page.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "includeStatic", type = "boolean", description = "optional, include static asset requests", required = false, default = "false"),
                                    ToolParameterSchema(name = "filename", type = "string", description = "optional output file name for large results", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_press_key",
                            description = "Press a keyboard key in the current page.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "key", type = "string", description = "key name, for example ArrowLeft or a", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_resize",
                            description = "Resize the browser viewport.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "width", type = "number", description = "viewport width", required = true),
                                    ToolParameterSchema(name = "height", type = "number", description = "viewport height", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_run_code",
                            description = "Run a Playwright-style code snippet against the current tab.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "code", type = "string", description = "Playwright-style JavaScript snippet", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_select_option",
                            description = "Select option values in a dropdown element.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "element", type = "string", description = "optional, human-readable element description", required = false),
                                    ToolParameterSchema(name = "ref", type = "string", description = "target select element ref from browser_snapshot output", required = true),
                                    ToolParameterSchema(name = "values", type = "array", description = "option values or visible texts to select", required = true)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_snapshot",
                            description = "Capture a structured accessibility-style snapshot of the current page, including same-origin iframe content.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "filename", type = "string", description = "optional output snapshot file name", required = false),
                                    ToolParameterSchema(name = "selector", type = "string", description = "optional root element selector for a partial snapshot", required = false),
                                    ToolParameterSchema(name = "depth", type = "integer", description = "optional snapshot tree depth limit", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_take_screenshot",
                            description = "Take a screenshot of the current page or of a specific element.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "type", type = "string", description = "optional image type: png or jpeg", required = false, default = "png"),
                                    ToolParameterSchema(name = "filename", type = "string", description = "optional output file name", required = false),
                                    ToolParameterSchema(name = "element", type = "string", description = "optional element description; when present ref is required", required = false),
                                    ToolParameterSchema(name = "ref", type = "string", description = "optional element ref; when present element is required", required = false),
                                    ToolParameterSchema(name = "fullPage", type = "boolean", description = "optional full-page capture; cannot be used with element screenshots", required = false, default = "false")
                                )
                        ),
                        ToolPrompt(
                            name = "browser_type",
                            description = "Type text into an editable element.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "element", type = "string", description = "optional, human-readable element description", required = false),
                                    ToolParameterSchema(name = "ref", type = "string", description = "target element ref from browser_snapshot output", required = true),
                                    ToolParameterSchema(name = "text", type = "string", description = "text to type", required = true),
                                    ToolParameterSchema(name = "submit", type = "boolean", description = "optional, press Enter after typing", required = false, default = "false"),
                                    ToolParameterSchema(name = "slowly", type = "boolean", description = "optional, type character by character", required = false, default = "false")
                                )
                        ),
                        ToolPrompt(
                            name = "browser_wait_for",
                            description = "Wait for text to appear, disappear, or for a duration to pass.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "time", type = "number", description = "optional wait duration in seconds", required = false),
                                    ToolParameterSchema(name = "text", type = "string", description = "optional text that must appear", required = false),
                                    ToolParameterSchema(name = "textGone", type = "string", description = "optional text that must disappear", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "browser_tabs",
                            description = "List, create, select, or close browser tabs using 0-based indexes.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(name = "action", type = "string", description = "one of: list, create, select, close", required = true),
                                    ToolParameterSchema(name = "index", type = "integer", description = "optional tab index used by select or close", required = false)
                                )
                        ),
                        ToolPrompt(
                            name = "calculate",
                            description = "Evaluate a math expression.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "expression",
                                        type = "string",
                                        description = "math expression, e.g. \"(1+2)*3\"",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "execute_intent",
                            description = "Execute an Android Intent (activity/broadcast/service).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "action",
                                        type = "string",
                                        description = "optional, intent action",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "uri",
                                        type = "string",
                                        description = "optional, data URI",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "package",
                                        type = "string",
                                        description = "optional, package name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "component",
                                        type = "string",
                                        description = "optional, component in \"package/class\" format",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "type",
                                        type = "string",
                                        description = "optional, one of activity/broadcast/service",
                                        required = false,
                                        default = "activity"
                                    ),
                                    ToolParameterSchema(
                                        name = "flags",
                                        type = "string",
                                        description = "optional, JSON array string of int flags (or a single int)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extras",
                                        type = "string",
                                        description = "optional, JSON object string for extras",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "send_broadcast",
                            description = "Send a broadcast intent.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "action",
                                        type = "string",
                                        description = "required, broadcast action",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "uri",
                                        type = "string",
                                        description = "optional, data URI",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "package",
                                        type = "string",
                                        description = "optional, package name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "component",
                                        type = "string",
                                        description = "optional, component in \"package/class\" format",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extras",
                                        type = "string",
                                        description = "optional, JSON object string for extras",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extra_key",
                                        type = "string",
                                        description = "optional, a single string extra key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extra_value",
                                        type = "string",
                                        description = "optional, a single string extra value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extra_key2",
                                        type = "string",
                                        description = "optional, second string extra key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "extra_value2",
                                        type = "string",
                                        description = "optional, second string extra value",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "device_info",
                            description = "Get device information.",
                            parametersStructured = listOf()
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Extended Memory Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "create_memory",
                            description = "Creates a new memory node in the library. Use this when you want to save important information for future reference.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "title", type = "string", description = "required, string", required = true),
                                ToolParameterSchema(name = "content", type = "string", description = "required, string", required = true),
                                ToolParameterSchema(name = "content_type", type = "string", description = "optional", required = false, default = "\"text/plain\""),
                                ToolParameterSchema(name = "source", type = "string", description = "optional", required = false, default = "\"ai_created\""),
                                ToolParameterSchema(name = "folder_path", type = "string", description = "optional", required = false, default = "\"\""),
                                ToolParameterSchema(name = "tags", type = "string", description = "optional, comma-separated string", required = false)
                            )
                        ),
                        ToolPrompt(
                            name = "update_memory",
                            description = "Updates an existing memory node by title. Use this to modify an existing memory's content or metadata.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "old_title", type = "string", description = "required, string to identify the memory", required = true),
                                ToolParameterSchema(name = "new_title", type = "string", description = "optional, string, new title if renaming", required = false),
                                ToolParameterSchema(name = "content", type = "string", description = "optional, string", required = false),
                                ToolParameterSchema(name = "content_type", type = "string", description = "optional, string", required = false),
                                ToolParameterSchema(name = "source", type = "string", description = "optional, string", required = false),
                                ToolParameterSchema(name = "credibility", type = "number", description = "optional, float 0-1", required = false),
                                ToolParameterSchema(name = "importance", type = "number", description = "optional, float 0-1", required = false),
                                ToolParameterSchema(name = "folder_path", type = "string", description = "optional, string", required = false),
                                ToolParameterSchema(name = "tags", type = "string", description = "optional, comma-separated string", required = false)
                            )
                        ),
                        ToolPrompt(
                            name = "delete_memory",
                            description = "Deletes a memory node from the library by title. Use with caution as this operation is irreversible.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "title", type = "string", description = "required, string to identify the memory", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "link_memories",
                            description = "Creates a semantic link between two memories in the library. Use this to establish relationships between related concepts, facts, or pieces of information. This helps build a knowledge graph structure for better memory retrieval and understanding.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "source_title", type = "string", description = "required, string, the title of the source memory", required = true),
                                ToolParameterSchema(name = "target_title", type = "string", description = "required, string, the title of the target memory", required = true),
                                ToolParameterSchema(name = "link_type", type = "string", description = "optional, string, the type of relationship such as \"related\", \"causes\", \"explains\", \"part_of\", \"contradicts\", etc.", required = false, default = "\"related\""),
                                ToolParameterSchema(name = "weight", type = "number", description = "optional, float 0.0-1.0, the strength of the link with 1.0 being strongest", required = false, default = "0.7"),
                                ToolParameterSchema(name = "description", type = "string", description = "optional, string, additional context about the relationship", required = false, default = "\"\"")
                            )
                        ),
                        ToolPrompt(
                            name = "query_memory_links",
                            description = "Queries links in the memory graph. Supports filtering by link_id, source_title, target_title, and link_type. Use this before updating/deleting links to precisely identify targets.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "link_id", type = "integer", description = "optional, exact link id", required = false),
                                ToolParameterSchema(name = "source_title", type = "string", description = "optional, exact source memory title", required = false),
                                ToolParameterSchema(name = "target_title", type = "string", description = "optional, exact target memory title", required = false),
                                ToolParameterSchema(name = "link_type", type = "string", description = "optional, relation type filter", required = false),
                                ToolParameterSchema(name = "limit", type = "integer", description = "optional, int 1-200, maximum links to return", required = false, default = "20")
                            )
                        ),
                        ToolPrompt(
                            name = "update_user_profile",
                            description = "Replaces the active memory-space user.md profile after the user approves the tool call. Preserve useful existing content and write the complete Markdown document.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "markdown", type = "string", description = "required, complete contents of the active memory-space user.md, maximum 12000 characters", required = true)
                            )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Extended HTTP Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "http_request",
                            description = "Send HTTP request.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "url", type = "string", description = "url", required = true),
                                ToolParameterSchema(name = "method", type = "string", description = "GET/POST/PUT/DELETE", required = true),
                                ToolParameterSchema(name = "headers", type = "string", description = "headers", required = false),
                                ToolParameterSchema(name = "body", type = "string", description = "body", required = false),
                                ToolParameterSchema(name = "body_type", type = "string", description = "json/form/text/xml", required = false),
                                ToolParameterSchema(name = "ignore_ssl", type = "boolean", description = "ignore https certificate verification, true/false", required = false)
                            )
                        ),
                        ToolPrompt(
                            name = "multipart_request",
                            description = "Upload files.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "url", type = "string", description = "url", required = true),
                                ToolParameterSchema(name = "method", type = "string", description = "POST/PUT", required = true),
                                ToolParameterSchema(name = "headers", type = "string", description = "headers", required = false),
                                ToolParameterSchema(name = "form_data", type = "string", description = "form_data", required = false),
                                ToolParameterSchema(name = "files", type = "string", description = "JSON array string. Each item is an object: {\"field_name\": string, \"file_path\": string, \"content_type\"?: string, \"file_name\"?: string}", required = false),
                                ToolParameterSchema(name = "ignore_ssl", type = "boolean", description = "ignore https certificate verification, true/false", required = false)
                            )
                        ),
                        ToolPrompt(
                            name = "manage_cookies",
                            description = "Manage cookies.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "action", type = "string", description = "get/set/clear", required = true),
                                ToolParameterSchema(name = "domain", type = "string", description = "domain", required = false),
                                ToolParameterSchema(name = "cookies", type = "string", description = "cookies", required = false)
                            )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Extended File Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "file_exists",
                            description = "Check if a file or directory exists.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "path", type = "string", description = "target path", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "move_file",
                            description = "Move or rename a file or directory.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "source", type = "string", description = "source path", required = true),
                                ToolParameterSchema(name = "destination", type = "string", description = "destination path", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "copy_file",
                            description = "Copy a file or directory. Supports cross-environment copying between Android and Linux.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "source", type = "string", description = "source path", required = true),
                                ToolParameterSchema(name = "destination", type = "string", description = "destination path", required = true),
                                ToolParameterSchema(name = "recursive", type = "boolean", description = "boolean", required = false, default = "false"),
                                ToolParameterSchema(name = "source_environment", type = "string", description = "optional, \"android\" or \"linux\"", required = false, default = "\"android\""),
                                ToolParameterSchema(name = "dest_environment", type = "string", description = "optional, \"android\" or \"linux\". For cross-environment copy (e.g., Android → Linux or Linux → Android), specify both source_environment and dest_environment", required = false, default = "\"android\"")
                            )
                        ),
                        ToolPrompt(
                            name = "file_info",
                            description = "Get detailed information about a file or directory including type, size, permissions, owner, group, and last modified time.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "path", type = "string", description = "target path", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "zip_files",
                            description = "Compress files or directories.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "source", type = "string", description = "path to compress", required = true),
                                ToolParameterSchema(name = "destination", type = "string", description = "output zip file", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "unzip_files",
                            description = "Extract a zip file.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "source", type = "string", description = "zip file path", required = true),
                                ToolParameterSchema(name = "destination", type = "string", description = "extract path", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "open_file",
                            description = "Open a file using the system's default application.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "path", type = "string", description = "file path", required = true)
                            )
                        ),
                        ToolPrompt(
                            name = "share_file",
                            description = "Share a file with other applications.",
                            parametersStructured = listOf(
                                ToolParameterSchema(name = "path", type = "string", description = "file path", required = true),
                                ToolParameterSchema(name = "title", type = "string", description = "optional share title", required = false, default = "\"Share File\"")
                            )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Tasker Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "trigger_tasker_event",
                            description = "Trigger a Tasker event.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "task_type",
                                        type = "string",
                                        description = "Tasker event type",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "arg1",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "arg2",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "arg3",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "arg4",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "arg5",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "args_json",
                                        type = "string",
                                        description = "optional, JSON object string",
                                        required = false
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Workflow Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "get_all_workflows",
                            description = "Get all workflows.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "create_workflow",
                            description = "Create a workflow.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "name",
                                        type = "string",
                                        description = "workflow name",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "description",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "nodes",
                                        type = "string",
                                        description = "optional, nodes JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "connections",
                                        type = "string",
                                        description = "optional, connections JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enabled",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "true"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_workflow",
                            description = "Get workflow detail.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "update_workflow",
                            description = "Update a workflow.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "name",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "description",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "nodes",
                                        type = "string",
                                        description = "optional, nodes JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "connections",
                                        type = "string",
                                        description = "optional, connections JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enabled",
                                        type = "boolean",
                                        description = "optional",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "patch_workflow",
                            description = "Patch a workflow incrementally.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "name",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "description",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enabled",
                                        type = "boolean",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "node_patches",
                                        type = "string",
                                        description = "optional, node patch JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "connection_patches",
                                        type = "string",
                                        description = "optional, connection patch JSON array string",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "enable_workflow",
                            description = "Enable a workflow.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "disable_workflow",
                            description = "Disable a workflow.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "delete_workflow",
                            description = "Delete a workflow.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "trigger_workflow",
                            description = "Trigger a workflow execution.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "workflow_id",
                                        type = "string",
                                        description = "workflow id",
                                        required = true
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Chat Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "start_chat_service",
                            description = "Start the floating chat service.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "initial_mode",
                                        type = "string",
                                        description = "optional, initial floating mode: WINDOW, BALL, VOICE_BALL, FULLSCREEN, RESULT_DISPLAY, SCREEN_OCR",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "auto_enter_voice_chat",
                                        type = "boolean",
                                        description = "optional, if true then enter voice mode automatically when opening FULLSCREEN",
                                        required = false,
                                        default = "false"
                                    ),
                                    ToolParameterSchema(
                                        name = "wake_launched",
                                        type = "boolean",
                                        description = "optional, true if launched by wake word so UI can adjust behavior",
                                        required = false,
                                        default = "false"
                                    ),
                                    ToolParameterSchema(
                                        name = "timeout_ms",
                                        type = "integer",
                                        description = "optional, auto close the floating window after this timeout (milliseconds). <=0 disables auto-exit.",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "keep_if_exists",
                                        type = "boolean",
                                        description = "optional, if true and service already running, do not force floating window mode change",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "stop_chat_service",
                            description = "Stop the floating chat service.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "create_new_chat",
                            description = "Create a new chat.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "group",
                                        type = "string",
                                        description = "optional group name for the new chat",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "set_as_current_chat",
                                        type = "boolean",
                                        description = "optional, whether to switch to the new chat (default true)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "character_card_id",
                                        type = "string",
                                        description = "optional, character card id to bind for the new chat",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "list_chats",
                            description = "List chats (supports filtering and sorting).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "query",
                                        type = "string",
                                        description = "optional, title keyword filter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "match",
                                        type = "string",
                                        description = "optional, contains | exact | regex (default contains)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "limit",
                                        type = "integer",
                                        description = "optional, max results (default 50)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "sort_by",
                                        type = "string",
                                        description = "optional, updatedAt | createdAt | messageCount (default updatedAt)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "sort_order",
                                        type = "string",
                                        description = "optional, asc | desc (default desc)",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "find_chat",
                            description = "Find a chat by title and return its info.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "query",
                                        type = "string",
                                        description = "title keyword/regex",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "match",
                                        type = "string",
                                        description = "optional, contains | exact | regex (default contains)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "index",
                                        type = "integer",
                                        description = "optional, pick Nth match (default 0)",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "agent_status",
                            description = "Check a chat's input processing status.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "switch_chat",
                            description = "Switch to a chat.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "update_chat_title",
                            description = "Update a chat title.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "title",
                                        type = "string",
                                        description = "new chat title",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "delete_chat",
                            description = "Delete a chat by id.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "send_message_to_ai",
                            description = "Send a user message to AI.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "message",
                                        type = "string",
                                        description = "message content",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "optional, target chat id",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "runtime",
                                        type = "string",
                                        description = "optional, runtime slot for this send: main | floating (default floating)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "role_card_id",
                                        type = "string",
                                        description = "optional, role card id to use for this send",
                                        required = false
                                    ),
                                      ToolParameterSchema(
                                          name = "sender_name",
                                          type = "string",
                                          description = "optional, display name of the sender when AI sends as user",
                                          required = false
                                      ),
                                      ToolParameterSchema(
                                          name = "persist_turn",
                                          type = "boolean",
                                          description = "optional, whether this user/AI turn should be persisted to chat history; default true",
                                          required = false
                                      ),
                                      ToolParameterSchema(
                                          name = "notify_reply",
                                          type = "boolean",
                                          description = "optional, override whether this turn sends reply-completed notification",
                                          required = false
                                      ),
                                      ToolParameterSchema(
                                          name = "hide_user_message",
                                          type = "boolean",
                                          description = "optional, hide user message content in UI and show a placeholder marker while keeping original content in history/context",
                                          required = false
                                      ),
                                      ToolParameterSchema(
                                          name = "disable_warning",
                                          type = "boolean",
                                          description = "optional, suppress AI-generated warning markup for this turn; when true, warning-driven retry branches stop instead of continuing",
                                          required = false
                                      ),
                                      ToolParameterSchema(
                                          name = "timeout_ms",
                                          type = "integer",
                                          description = "optional, maximum wait time in milliseconds for this send, including response-stream acquisition and AI reply; default 180000",
                                          required = false
                                      )
                                )
                        ),
                        ToolPrompt(
                            name = "list_character_cards",
                            description = "List all role cards.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "get_chat_messages",
                            description = "Get messages from a specific chat (cross-chat history read).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "order",
                                        type = "string",
                                        description = "optional, asc/desc (default desc)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "limit",
                                        type = "integer",
                                        description = "optional, number of messages to return (default 20, max 200)",
                                          required = false
                                      )
                                )
                        ),
                        ToolPrompt(
                            name = "get_chat_messages_range",
                            description = "Get messages from a specific chat by zero-based message index range.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "target chat id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "order",
                                        type = "string",
                                        description = "optional, asc/desc (default asc)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "start",
                                        type = "integer",
                                        description = "zero-based start message index in the selected order, inclusive",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "end",
                                        type = "integer",
                                        description = "zero-based end message index in the selected order, inclusive",
                                        required = true
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Internal File Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "read_file_full",
                            description = "Read the full content of a file without enforcing size limit.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "path",
                                        type = "string",
                                        description = "file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "environment",
                                        type = "string",
                                        description = "optional, \"android\" (default) or \"linux\"",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "text_only",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "false"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "read_file_binary",
                            description = "Read binary file and return base64 content.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "path",
                                        type = "string",
                                        description = "file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "environment",
                                        type = "string",
                                        description = "optional, \"android\" (default) or \"linux\"",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "write_file",
                            description = "Write content to a file.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "path",
                                        type = "string",
                                        description = "file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "content",
                                        type = "string",
                                        description = "file content",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "append",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "false"
                                    ),
                                    ToolParameterSchema(
                                        name = "environment",
                                        type = "string",
                                        description = "optional, \"android\" (default) or \"linux\"",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "write_file_binary",
                            description = "Write base64 content to a binary file.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "path",
                                        type = "string",
                                        description = "file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "base64Content",
                                        type = "string",
                                        description = "base64 encoded content",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "environment",
                                        type = "string",
                                        description = "optional, \"android\" (default) or \"linux\"",
                                        required = false
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Internal UI Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "get_page_info",
                            description = "Get current page/window UI information.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "format",
                                        type = "string",
                                        description = "optional, xml/json",
                                        required = false,
                                        default = "xml"
                                    ),
                                    ToolParameterSchema(
                                        name = "detail",
                                        type = "string",
                                        description = "optional",
                                        required = false,
                                        default = "summary"
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id for multi-display",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "tap",
                            description = "Tap at screen coordinates.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "x",
                                        type = "integer",
                                        description = "x coordinate",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "y",
                                        type = "integer",
                                        description = "y coordinate",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "long_press",
                            description = "Long press at screen coordinates.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "x",
                                        type = "integer",
                                        description = "x coordinate",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "y",
                                        type = "integer",
                                        description = "y coordinate",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "swipe",
                            description = "Swipe from start to end coordinates.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "start_x",
                                        type = "integer",
                                        description = "start x",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "start_y",
                                        type = "integer",
                                        description = "start y",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "end_x",
                                        type = "integer",
                                        description = "end x",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "end_y",
                                        type = "integer",
                                        description = "end y",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "duration",
                                        type = "integer",
                                        description = "optional, duration in ms",
                                        required = false,
                                        default = "300"
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "click_element",
                            description = "Click a UI element by resource id / class name / content description / bounds.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "resourceId",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "className",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "contentDesc",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "bounds",
                                        type = "string",
                                        description = "optional, format: [left,top][right,bottom]",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "partialMatch",
                                        type = "boolean",
                                        description = "optional, enable partial match for selectors",
                                        required = false,
                                        default = "false"
                                    ),
                                    ToolParameterSchema(
                                        name = "index",
                                        type = "integer",
                                        description = "optional",
                                        required = false,
                                        default = "0"
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "set_input_text",
                            description = "Set input text in focused field.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "text",
                                        type = "string",
                                        description = "text to input (can be empty to clear)",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "press_key",
                            description = "Press a key via keyevent.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "key_code",
                                        type = "string",
                                        description = "key code, e.g. KEYCODE_HOME",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "display",
                                        type = "string",
                                        description = "optional, display id",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "capture_screenshot",
                            description = "Capture a screenshot and return a file path.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "run_ui_subagent",
                            description = "Run a lightweight UI automation subagent.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "intent",
                                        type = "string",
                                        description = "task description",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "max_steps",
                                        type = "integer",
                                        description = "optional",
                                        required = false,
                                        default = "20"
                                    ),
                                    ToolParameterSchema(
                                        name = "agent_id",
                                        type = "string",
                                        description = "optional, reuse agent session id. If omitted or 'default', uses the main screen. If provided and not 'default', the requested virtual screen session must be active/available; otherwise the run fails.",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "target_app",
                                        type = "string",
                                        description = "optional, target app package name",
                                        required = false
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Software Settings Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "read_environment_variable",
                            description = "Read current value of an environment variable by key.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "key",
                                        type = "string",
                                        description = "environment variable key",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "write_environment_variable",
                            description = "Write an environment variable by key; empty value clears it.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "key",
                                        type = "string",
                                        description = "environment variable key",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "value",
                                        type = "string",
                                        description = "optional, value to write; empty clears the key",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "list_sandbox_packages",
                            description = "List sandbox packages (built-in and external) with current enabled states and management paths.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "set_sandbox_package_enabled",
                            description = "Enable or disable a sandbox package by package_name.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "package_name",
                                        type = "string",
                                        description = "sandbox package name",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "enabled",
                                        type = "boolean",
                                        description = "true to enable, false to disable",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "restart_mcp_with_logs",
                            description = "Restart MCP plugin startup flow and return per-plugin startup logs.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "timeout_ms",
                                        type = "integer",
                                        description = "optional, max wait time in milliseconds",
                                        required = false,
                                        default = "120000"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_speech_services_config",
                            description = "Get current TTS/STT speech services configuration.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "set_speech_services_config",
                            description = "Update TTS/STT speech services configuration fields.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "tts_service_type",
                                        type = "string",
                                        description = "optional, SIMPLE_TTS/HTTP_TTS/OPENAI_WS_TTS/SILICONFLOW_TTS/MINIMAX_TTS/MIMO_TTS/DOUBAO_TTS/OPENAI_TTS/VITS_TTS",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_url_template",
                                        type = "string",
                                        description = "optional, endpoint URL template for HTTP-style TTS providers",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_api_key",
                                        type = "string",
                                        description = "optional, TTS API key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_headers",
                                        type = "string",
                                        description = "optional, HTTP-style TTS headers JSON object string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_http_method",
                                        type = "string",
                                        description = "optional, GET/POST",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_request_body",
                                        type = "string",
                                        description = "optional, TTS POST body template",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_content_type",
                                        type = "string",
                                        description = "optional, TTS content type",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_locale",
                                        type = "string",
                                        description = "optional, TTS locale tag such as zh-CN or en-US",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_voice_id",
                                        type = "string",
                                        description = "optional, TTS voice id. For MIMO voiceclone, this may be the full data:audio/...;base64,... audio sample",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_model_name",
                                        type = "string",
                                        description = "optional, TTS model name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_response_pipeline",
                                        type = "string",
                                        description = "optional, HTTP TTS response pipeline JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_vits_package_path",
                                        type = "string",
                                        description = "optional, local VITS/Piper TTS package path; accepts a .zip file or extracted package directory",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_vits_speaker_id",
                                        type = "string",
                                        description = "optional, numeric speaker id for VITS/Piper TTS packages that require it",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_vits_options",
                                        type = "string",
                                        description = "optional, VITS/Piper TTS package options JSON object string, such as sample_rate/frontend/text_mode/input names",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_cleaner_regexs",
                                        type = "string",
                                        description = "optional, TTS cleaner regex list JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_speech_rate",
                                        type = "number",
                                        description = "optional, TTS speech rate",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "tts_pitch",
                                        type = "number",
                                        description = "optional, TTS pitch",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "stt_service_type",
                                        type = "string",
                                        description = "optional, SHERPA_NCNN/OPENAI_STT/DEEPGRAM_STT",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "stt_endpoint_url",
                                        type = "string",
                                        description = "optional, STT endpoint URL",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "stt_api_key",
                                        type = "string",
                                        description = "optional, STT API key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "stt_model_name",
                                        type = "string",
                                        description = "optional, STT model name",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "test_tts_playback",
                            description = "Play one TTS test utterance using the current speech-service configuration.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "text",
                                        type = "string",
                                        description = "required, text to play once via the current TTS service",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "interrupt",
                                        type = "boolean",
                                        description = "optional, whether to interrupt current playback first",
                                        required = false,
                                        default = "true"
                                    ),
                                    ToolParameterSchema(
                                        name = "speech_rate",
                                        type = "number",
                                        description = "optional, override speech rate for this test only",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "pitch",
                                        type = "number",
                                        description = "optional, override pitch for this test only",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "list_model_configs",
                            description = "List all model configs and function-to-config bindings.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "create_model_config",
                            description = "Create a model config. Optional fields can be provided at creation.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "name",
                                        type = "string",
                                        description = "optional, config display name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_provider_type",
                                        type = "string",
                                        description = "optional, provider enum name (e.g. OPENAI_GENERIC/OPENAI_LOCAL/OPENAI_RESPONSES_GENERIC/DEEPSEEK/MIMO/GEMINI_GENERIC/LMSTUDIO/OLLAMA/MNN/LLAMA_CPP)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_endpoint",
                                        type = "string",
                                        description = "optional, API endpoint URL",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_key",
                                        type = "string",
                                        description = "optional, API key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "model_name",
                                        type = "string",
                                        description = "optional, model name; multiple models can be comma-separated",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_tokens_enabled",
                                        type = "boolean",
                                        description = "optional, enable max_tokens parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_tokens",
                                        type = "integer",
                                        description = "optional, max_tokens value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "temperature_enabled",
                                        type = "boolean",
                                        description = "optional, enable temperature parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "temperature",
                                        type = "number",
                                        description = "optional, temperature value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_p_enabled",
                                        type = "boolean",
                                        description = "optional, enable top_p parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_p",
                                        type = "number",
                                        description = "optional, top_p value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_k_enabled",
                                        type = "boolean",
                                        description = "optional, enable top_k parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_k",
                                        type = "integer",
                                        description = "optional, top_k value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "presence_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable presence_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "presence_penalty",
                                        type = "number",
                                        description = "optional, presence_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "frequency_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable frequency_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "frequency_penalty",
                                        type = "number",
                                        description = "optional, frequency_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "repetition_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable repetition_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "repetition_penalty",
                                        type = "number",
                                        description = "optional, repetition_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "context_length",
                                        type = "number",
                                        description = "optional, base context length",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_context_length",
                                        type = "number",
                                        description = "optional, max context length",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_max_context_mode",
                                        type = "boolean",
                                        description = "optional, use max_context_length as active context",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "summary_token_threshold",
                                        type = "number",
                                        description = "optional, token-ratio threshold for context summary trigger (0~1)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_summary",
                                        type = "boolean",
                                        description = "optional, enable context summary",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_summary_by_message_count",
                                        type = "boolean",
                                        description = "optional, enable summary trigger by message count",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "summary_message_count_threshold",
                                        type = "integer",
                                        description = "optional, message-count threshold for summary trigger",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "custom_parameters",
                                        type = "string",
                                        description = "optional, custom parameters JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "custom_headers",
                                        type = "string",
                                        description = "optional, custom request headers JSON object string",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "update_model_config",
                            description = "Update fields of an existing model config by config_id.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "config_id",
                                        type = "string",
                                        description = "target model config id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "name",
                                        type = "string",
                                        description = "optional, config display name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_provider_type",
                                        type = "string",
                                        description = "optional, provider enum name",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_endpoint",
                                        type = "string",
                                        description = "optional, API endpoint URL",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "api_key",
                                        type = "string",
                                        description = "optional, API key",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "model_name",
                                        type = "string",
                                        description = "optional, model name; multiple models can be comma-separated",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_tokens_enabled",
                                        type = "boolean",
                                        description = "optional, enable max_tokens parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_tokens",
                                        type = "integer",
                                        description = "optional, max_tokens value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "temperature_enabled",
                                        type = "boolean",
                                        description = "optional, enable temperature parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "temperature",
                                        type = "number",
                                        description = "optional, temperature value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_p_enabled",
                                        type = "boolean",
                                        description = "optional, enable top_p parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_p",
                                        type = "number",
                                        description = "optional, top_p value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_k_enabled",
                                        type = "boolean",
                                        description = "optional, enable top_k parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "top_k",
                                        type = "integer",
                                        description = "optional, top_k value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "presence_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable presence_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "presence_penalty",
                                        type = "number",
                                        description = "optional, presence_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "frequency_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable frequency_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "frequency_penalty",
                                        type = "number",
                                        description = "optional, frequency_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "repetition_penalty_enabled",
                                        type = "boolean",
                                        description = "optional, enable repetition_penalty parameter",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "repetition_penalty",
                                        type = "number",
                                        description = "optional, repetition_penalty value",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "context_length",
                                        type = "number",
                                        description = "optional, base context length",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_context_length",
                                        type = "number",
                                        description = "optional, max context length",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_max_context_mode",
                                        type = "boolean",
                                        description = "optional, use max_context_length as active context",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "summary_token_threshold",
                                        type = "number",
                                        description = "optional, token-ratio threshold for context summary trigger (0~1)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_summary",
                                        type = "boolean",
                                        description = "optional, enable context summary",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_summary_by_message_count",
                                        type = "boolean",
                                        description = "optional, enable summary trigger by message count",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "summary_message_count_threshold",
                                        type = "integer",
                                        description = "optional, message-count threshold for summary trigger",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "custom_parameters",
                                        type = "string",
                                        description = "optional, custom parameters JSON array string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "custom_headers",
                                        type = "string",
                                        description = "optional, custom request headers JSON object string",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_direct_image_processing",
                                        type = "boolean",
                                        description = "optional, enable direct image processing",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_direct_audio_processing",
                                        type = "boolean",
                                        description = "optional, enable direct audio processing",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_direct_video_processing",
                                        type = "boolean",
                                        description = "optional, enable direct video processing",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_google_search",
                                        type = "boolean",
                                        description = "optional, Gemini grounding switch",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_claude_1h_prompt_cache",
                                        type = "boolean",
                                        description = "optional, Claude 1-hour prompt cache switch",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "enable_tool_call",
                                        type = "boolean",
                                        description = "optional, enable provider-native tool call",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "mnn_forward_type",
                                        type = "integer",
                                        description = "optional, MNN forward type",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "mnn_thread_count",
                                        type = "integer",
                                        description = "optional, MNN thread count",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "llama_thread_count",
                                        type = "integer",
                                        description = "optional, llama.cpp thread count",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "llama_context_size",
                                        type = "integer",
                                        description = "optional, llama.cpp context size",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "llama_gpu_layers",
                                        type = "integer",
                                        description = "optional, llama.cpp GPU layer count",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "request_limit_per_minute",
                                        type = "integer",
                                        description = "optional, requests-per-minute limit (0 = unlimited)",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "max_concurrent_requests",
                                        type = "integer",
                                        description = "optional, max concurrent requests (0 = unlimited)",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "delete_model_config",
                            description = "Delete a model config by config_id (default config cannot be deleted).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "config_id",
                                        type = "string",
                                        description = "target model config id",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "list_function_model_configs",
                            description = "List function model bindings only (function_type -> config_id + model_index).",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "get_function_model_config",
                            description = "Get the single model config bound to one function_type.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "function_type",
                                        type = "string",
                                        description = "function type enum name (CHAT/SUMMARY/MEMORY/UI_CONTROLLER/TRANSLATION/GREP/IMAGE_RECOGNITION/AUDIO_RECOGNITION/VIDEO_RECOGNITION)",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "set_function_model_config",
                            description = "Bind one function type to a model config (and optional model_index).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "function_type",
                                        type = "string",
                                        description = "function type enum name (CHAT/SUMMARY/MEMORY/UI_CONTROLLER/TRANSLATION/GREP/IMAGE_RECOGNITION/AUDIO_RECOGNITION/VIDEO_RECOGNITION)",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "config_id",
                                        type = "string",
                                        description = "target model config id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "model_index",
                                        type = "integer",
                                        description = "optional, selected model index when model_name contains multiple models",
                                        required = false,
                                        default = "0"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "test_model_config_connection",
                            description = "Run the same model-config connection checks as settings UI for a given config_id.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "config_id",
                                        type = "string",
                                        description = "target model config id",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "model_index",
                                        type = "integer",
                                        description = "optional, selected model index when model_name contains multiple models",
                                        required = false,
                                        default = "0"
                                    )
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "Internal System Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "close_all_virtual_displays",
                            description = "Close all virtual display overlays.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "modify_system_setting",
                            description = "Modify a system setting.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "setting",
                                        type = "string",
                                        description = "setting key (alias: key)",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "value",
                                        type = "string",
                                        description = "setting value",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "namespace",
                                        type = "string",
                                        description = "optional, system/secure/global",
                                        required = false,
                                        default = "system"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_system_setting",
                            description = "Get a system setting.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "setting",
                                        type = "string",
                                        description = "setting key (alias: key)",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "namespace",
                                        type = "string",
                                        description = "optional, system/secure/global",
                                        required = false,
                                        default = "system"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "install_app",
                            description = "Request installing an APK.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "path",
                                        type = "string",
                                        description = "APK file path (alias: path)",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "uninstall_app",
                            description = "Request uninstalling an app.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "package_name",
                                        type = "string",
                                        description = "app package name",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "list_installed_apps",
                            description = "List installed apps.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "include_system_apps",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "false"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "start_app",
                            description = "Start an app.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "package_name",
                                        type = "string",
                                        description = "app package name",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "activity",
                                        type = "string",
                                        description = "optional, activity class name",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "stop_app",
                            description = "Stop an app background process.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "package_name",
                                        type = "string",
                                        description = "app package name",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_notifications",
                            description = "Get device notifications.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "limit",
                                        type = "integer",
                                        description = "optional",
                                        required = false,
                                        default = "10"
                                    ),
                                    ToolParameterSchema(
                                        name = "include_ongoing",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "false"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_app_usage_time",
                            description = "Get foreground app usage time from Android Usage Access. If permission is missing, ask the user to grant Usage Access first.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "package_name",
                                        type = "string",
                                        description = "optional, exact app package name to query",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "since_hours",
                                        type = "integer",
                                        description = "optional, look back this many hours",
                                        required = false,
                                        default = "24"
                                    ),
                                    ToolParameterSchema(
                                        name = "limit",
                                        type = "integer",
                                        description = "optional, max apps to return when package_name is not provided",
                                        required = false,
                                        default = "10"
                                    ),
                                    ToolParameterSchema(
                                        name = "include_system_apps",
                                        type = "boolean",
                                        description = "optional, include system apps when package_name is not provided",
                                        required = false,
                                        default = "false"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "toast",
                            description = "Show a short toast message on the device.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "message",
                                        type = "string",
                                        description = "toast text",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "send_notification",
                            description = "Send a notification using the AI reply completion notification channel.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "title",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "message",
                                        type = "string",
                                        description = "notification body",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "chat_id",
                                        type = "string",
                                        description = "optional, chat session id to open when the notification is tapped",
                                        required = false
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "get_device_location",
                            description = "Get device location.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "timeout",
                                        type = "integer",
                                        description = "optional, seconds",
                                        required = false,
                                        default = "10"
                                    ),
                                    ToolParameterSchema(
                                        name = "high_accuracy",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "false"
                                    ),
                                    ToolParameterSchema(
                                        name = "include_address",
                                        type = "boolean",
                                        description = "optional",
                                        required = false,
                                        default = "true"
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "request_bluetooth_permission",
                            description = "Request Bluetooth nearby devices permission.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "get_bluetooth_state",
                            description = "Get Bluetooth adapter state.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "request_enable_bluetooth",
                            description = "Open the system dialog to enable Bluetooth.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "list_bluetooth_bonded_devices",
                            description = "List bonded Bluetooth devices.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "scan_bluetooth_devices",
                            description = "Scan nearby Bluetooth classic and BLE devices.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("duration_ms", "integer", "optional, scan duration in milliseconds", false, "10000"),
                                    ToolParameterSchema("include_ble", "boolean", "optional, include BLE scan", false, "true")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_connect",
                            description = "Connect to a Bluetooth classic device.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("address", "string", "Bluetooth MAC address", true),
                                    ToolParameterSchema("uuid", "string", "optional RFCOMM UUID", false)
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_listen",
                            description = "Listen for another device connecting to this phone over Bluetooth classic.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("name", "string", "optional service name", false, "Vexia Bluetooth"),
                                    ToolParameterSchema("uuid", "string", "optional RFCOMM UUID", false)
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_accept",
                            description = "Accept an incoming Bluetooth classic connection from a listener session.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("listener_session_id", "string", "listener session ID", true),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "30000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_send",
                            description = "Send text or base64 bytes to a Bluetooth classic session.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "Bluetooth session ID", true),
                                    ToolParameterSchema("text", "string", "UTF-8 text to send", false),
                                    ToolParameterSchema("data_base64", "string", "base64 bytes to send", false)
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_read",
                            description = "Read text or bytes from a Bluetooth classic session.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "Bluetooth session ID", true),
                                    ToolParameterSchema("max_bytes", "integer", "optional maximum bytes to read", false, "4096"),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "3000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_send_and_read",
                            description = "Send text or bytes to a Bluetooth classic session and read the response.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "Bluetooth session ID", true),
                                    ToolParameterSchema("text", "string", "UTF-8 text to send", false),
                                    ToolParameterSchema("data_base64", "string", "base64 bytes to send", false),
                                    ToolParameterSchema("max_bytes", "integer", "optional maximum bytes to read", false, "4096"),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "3000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_close",
                            description = "Close a Bluetooth classic, listener, or BLE session.",
                            parametersStructured = listOf(ToolParameterSchema("session_id", "string", "Bluetooth session ID", true))
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_connect",
                            description = "Connect to a BLE device.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("address", "string", "Bluetooth MAC address", true),
                                    ToolParameterSchema("auto_connect", "boolean", "optional BLE autoConnect flag", false, "false")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_discover_services",
                            description = "Discover BLE services and characteristics.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "10000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_read_characteristic",
                            description = "Read a BLE characteristic.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("service_uuid", "string", "service UUID", true),
                                    ToolParameterSchema("characteristic_uuid", "string", "characteristic UUID", true),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "5000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_write_characteristic",
                            description = "Write text or base64 bytes to a BLE characteristic.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("service_uuid", "string", "service UUID", true),
                                    ToolParameterSchema("characteristic_uuid", "string", "characteristic UUID", true),
                                    ToolParameterSchema("text", "string", "UTF-8 text to write", false),
                                    ToolParameterSchema("data_base64", "string", "base64 bytes to write", false)
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_write_and_read_characteristic",
                            description = "Write text or base64 bytes to a BLE characteristic and read another characteristic response.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("write_service_uuid", "string", "write service UUID", true),
                                    ToolParameterSchema("write_characteristic_uuid", "string", "write characteristic UUID", true),
                                    ToolParameterSchema("read_service_uuid", "string", "read service UUID", true),
                                    ToolParameterSchema("read_characteristic_uuid", "string", "read characteristic UUID", true),
                                    ToolParameterSchema("text", "string", "UTF-8 text to write", false),
                                    ToolParameterSchema("data_base64", "string", "base64 bytes to write", false),
                                    ToolParameterSchema("timeout_ms", "integer", "optional wait time in milliseconds", false, "5000")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_subscribe_characteristic",
                            description = "Subscribe or unsubscribe BLE characteristic notifications.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("service_uuid", "string", "service UUID", true),
                                    ToolParameterSchema("characteristic_uuid", "string", "characteristic UUID", true),
                                    ToolParameterSchema("enable", "boolean", "optional subscription state", false, "true")
                                )
                        ),
                        ToolPrompt(
                            name = "bluetooth_ble_read_notifications",
                            description = "Read received BLE notifications.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema("session_id", "string", "BLE session ID", true),
                                    ToolParameterSchema("limit", "integer", "optional notification count", false, "20")
                                )
                        )
                    )
            ),
            SystemToolPromptCategory(
                categoryName = "FFmpeg Tools",
                tools =
                    listOf(
                        ToolPrompt(
                            name = "ffmpeg_execute",
                            description = "Execute an FFmpeg command (arguments only; do not include the leading ffmpeg).",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "command",
                                        type = "string",
                                        description = "FFmpeg command arguments only, without the leading ffmpeg",
                                        required = true
                                    )
                                )
                        ),
                        ToolPrompt(
                            name = "ffmpeg_info",
                            description = "Get FFmpeg information.",
                            parametersStructured = listOf()
                        ),
                        ToolPrompt(
                            name = "ffmpeg_convert",
                            description = "Convert a video file using FFmpeg.",
                            parametersStructured =
                                listOf(
                                    ToolParameterSchema(
                                        name = "input_path",
                                        type = "string",
                                        description = "input file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "output_path",
                                        type = "string",
                                        description = "output file path",
                                        required = true
                                    ),
                                    ToolParameterSchema(
                                        name = "format",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "resolution",
                                        type = "string",
                                        description = "optional, e.g. 1280x720",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "bitrate",
                                        type = "string",
                                        description = "optional, e.g. 1000k",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "audio_codec",
                                        type = "string",
                                        description = "optional",
                                        required = false
                                    ),
                                    ToolParameterSchema(
                                        name = "video_codec",
                                        type = "string",
                                        description = "optional, use h264 for H.264 encoding",
                                        required = false
                                    )
                                )
                        )
                    )
            )
        )

}
