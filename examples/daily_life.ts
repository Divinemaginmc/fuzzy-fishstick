/*
METADATA
{
    "name": "daily_life",

    "display_name": {
        "en": "Daily Life Toolkit"
    },
    "description": { "en": "Daily life utilities: date/time, device status, battery/memory overview, weather lookup, reminders, alarms, SMS, calls, single-message WeChat send, single-message QQ send, Moments posting, flashlight, volume control, Wi‑Fi toggle, screenshots, photos, dark mode, wake AI at a specified time for a one-time scheduled task." },
    "enabledByDefault": true,
    "category": "Life",
    "tools": [
        {
            "name": "get_current_date",
            "description": { "en": "Get the current date and time in various formats." },
            "parameters": [
                {
                    "name": "format",
                    "description": { "en": "Date format: 'short', 'medium', 'long', or a custom format." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "device_status",
            "description": { "en": "Get device status information, including battery and memory usage." },
            "parameters": []
        },
        {
            "name": "set_reminder",
            "description": { "en": "Create a reminder or to-do item." },
            "parameters": [
                {
                    "name": "title",
                    "description": { "en": "Title of the reminder or to-do item." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "description",
                    "description": { "en": "Additional details for the reminder (optional)." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "due_date",
                    "description": { "en": "Due date of the reminder (ISO string)." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "schedule_one_time_task",
            "description": { "en": "Wake the AI at a specified time to execute a one-time scheduled task (chat/role/sender default to getChatId/getCallerCardId/getCallerName)." },
            "parameters": [
                {
                    "name": "trigger_time",
                    "description": { "en": "Trigger time (format examples, not current time: 2026-01-04 10:30, 2026-01-04 10:30:00, 2026-01-04T10:30:00, 2026-01-04)." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "message",
                    "description": { "en": "Wake message content (optional)." },
                    "type": "string",
                    "required": false
                },
            ]
        },
        {
            "name": "set_alarm",
            "description": { "en": "Set an alarm on the device." },
            "parameters": [
                {
                    "name": "hour",
                    "description": { "en": "Alarm hour (0-23)." },
                    "type": "number",
                    "required": true
                },
                {
                    "name": "minute",
                    "description": { "en": "Alarm minute (0-59)." },
                    "type": "number",
                    "required": true
                },
                {
                    "name": "message",
                    "description": { "en": "Alarm label." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "days",
                    "description": { "en": "Repeat days for the alarm (number array, 1=Sunday, 7=Saturday)." },
                    "type": "array",
                    "required": false
                }
            ]
        },
        {
            "name": "send_message",
            "description": { "en": "Send an SMS message." },
            "parameters": [
                {
                    "name": "phone_number",
                    "description": { "en": "Recipient phone number." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "message",
                    "description": { "en": "SMS message content." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "wechat_send_message",
            "description": { "en": "Send a text message via WeChat by opening the share UI; the user selects the contact and confirms sending." },
            "parameters": [
                {
                    "name": "message",
                    "description": { "en": "Text content to send." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "qq_send_message",
            "description": { "en": "Send a text message via QQ by opening the share UI; the user selects the contact and confirms sending." },
            "parameters": [
                {
                    "name": "message",
                    "description": { "en": "Text content to send." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "wechat_post_moments",
            "description": { "en": "Post text to WeChat Moments by opening the editor with prefilled content; the user confirms and posts." },
            "parameters": [
                {
                    "name": "message",
                    "description": { "en": "Text content to post to Moments." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "make_phone_call",
            "description": { "en": "Make a phone call." },
            "parameters": [
                {
                    "name": "phone_number",
                    "description": { "en": "Phone number to dial." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "emergency",
                    "description": { "en": "Whether this is an emergency call." },
                    "type": "boolean",
                    "required": false
                }
            ]
        },
        {
            "name": "search_weather",
            "description": { "en": "Search current weather information." },
            "parameters": [
                {
                    "name": "location",
                    "description": { "en": "Location to query (city name or 'current' for current location)." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "toggle_flashlight",
            "description": { "en": "Turn the flashlight on or off." },
            "parameters": [
                {
                    "name": "state",
                    "description": { "en": "Flashlight state: 'on' to turn on, 'off' to turn off." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "adjust_volume",
            "description": { "en": "Adjust device volume by simulating key presses." },
            "parameters": [
                {
                    "name": "action",
                    "description": { "en": "Volume action: 'up' to increase, 'down' to decrease, 'mute' to mute." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "count",
                    "description": { "en": "Number of key presses (default: 1)." },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "toggle_wifi",
            "description": { "en": "Turn Wi-Fi on or off." },
            "parameters": [
                {
                    "name": "state",
                    "description": { "en": "Wi-Fi state: 'on' to enable, 'off' to disable." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "take_screenshot",
            "description": { "en": "Take a screenshot of the current screen." },
            "parameters": [
                {
                    "name": "file_path",
                    "description": { "en": "Screenshot save path, e.g. /sdcard/Pictures/screenshot.png. If omitted, a default path with a timestamp filename will be used." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "take_photo",
            "description": { "en": "Open the camera app to take a photo." },
            "parameters": []
        },
        {
            "name": "toggle_dark_mode",
            "description": { "en": "Toggle system dark mode (dark theme)." },
            "parameters": [
                {
                    "name": "state",
                    "description": { "en": "Mode: 'on' to enable, 'off' to disable, 'auto' for automatic." },
                    "type": "string",
                    "required": true
                }
            ]
        }
    ]
}*/

const dailyLife = (function () {
    /**
     * Get the current date and time in various formats
     * @param params - Optional parameters including format
     */
    async function get_current_date(params: { format?: string }): Promise<any> {
        try {
            const format = params.format || 'medium';
            const now = new Date();

            let formattedDate: string;

            switch (format) {
                case 'short':
                    formattedDate = now.toLocaleDateString();
                    break;
                case 'long':
                    formattedDate = now.toLocaleDateString(undefined, {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    break;
                case 'medium':
                default:
                    formattedDate = now.toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    break;
            }

            return {
                timestamp: now.getTime(),
                iso: now.toISOString(),
                formatted: formattedDate,
                date: {
                    year: now.getFullYear(),
                    month: now.getMonth() + 1,
                    day: now.getDate(),
                    weekday: now.toLocaleDateString(undefined, { weekday: 'long' })
                },
                time: {
                    hours: now.getHours(),
                    minutes: now.getMinutes(),
                    seconds: now.getSeconds()
                }
            };
        } catch (error) {
            console.error(`[get_current_date] error: ${error.message}`);
            console.error(error.stack);
            throw error;
        }
    }

    /**
     * Get device status information
     */
    async function device_status(): Promise<any> {
        try {
            // Get device information using the System tool
            const deviceInfo = await Tools.System.getDeviceInfo();

            return {
                battery: {
                    level: deviceInfo.batteryLevel,
                    charging: deviceInfo.batteryCharging
                },
                memory: {
                    total: deviceInfo.totalMemory,
                    available: deviceInfo.availableMemory
                },
                storage: {
                    total: deviceInfo.totalStorage,
                    available: deviceInfo.availableStorage
                },
                device: {
                    model: deviceInfo.model,
                    manufacturer: deviceInfo.manufacturer,
                    androidVersion: deviceInfo.androidVersion
                },
                network: deviceInfo.networkType
            };
        } catch (error) {
            throw new Error(`Failed to get device status: ${error.message}`);
        }
    }

    /**
     * Search for current weather information
     * @param params - Parameters with optional location
     */
    async function search_weather(params: { location?: string }): Promise<any> {
        try {
            // Default to "current weather" if no location is provided
            const location = params.location || "current";

            // Build the search URL
            const searchUrl = location === "current" ?
                "https://www.baidu.com/s?wd=current+weather" :
                `https://www.baidu.com/s?wd=${encodeURIComponent(location + " weather")}`;

            console.log(`Searching for weather: ${searchUrl}`);

            // Use the visit_web tool to open the search page directly
            const result = await Tools.Net.visit(searchUrl);

            // Pull the useful information out of the page content
            // The result is page content rather than structured search results, so we extract what we need
            const extractedInfo = extractWeatherInfo(result.content);

            return {
                success: true,
                query: location === "current" ? "current weather" : `${location} weather`,
                location: location,
                timestamp: new Date().toISOString(),
                url: result.url,
                title: result.title,
                weather_info: extractedInfo,
                note: "Weather data is extracted from page content; treat it as reference only."
            };
        } catch (error) {
            console.error(`[search_weather] error: ${error.message}`);
            console.error(error.stack);

            throw new Error(`Failed to get weather information: ${error.message}`);
        }
    }

    /**
     * Extract weather information from page content
     * @param content - the page content
     * @returns the extracted weather information
     */
    function extractWeatherInfo(content: string): string {
        // Return part of the page content directly, keeping more of the original information
        // Strip the obvious HTML tags without over-processing
        const cleanContent = content
            .replace(/<\/?[^>]+(>|$)/g, " ") // simply strip HTML tags
            .replace(/\s+/g, " ")            // collapse extra whitespace
            .trim();

        // Return a longer excerpt
        const maxLength = 1500; // return more content

        return cleanContent.length > maxLength ?
            cleanContent.substring(0, maxLength) + "..." :
            cleanContent;
    }

    /**
     * Set a reminder or to-do item
     * @param params - Parameters with reminder details
     */
    async function set_reminder(params: { title: string; description?: string; due_date?: string }): Promise<any> {
        try {
            if (!params.title) {
                throw new Error("Reminder title is required");
            }

            console.log("Creating reminder...");
            console.log("Trying to create a calendar event with an implicit Intent...");

            // Create the Intent
            const intent = new Intent(IntentAction.ACTION_INSERT);
            // Set the calendar event URI
            intent.setData("content://com.android.calendar/events");

            // Set the event details
            intent.putExtra("title", params.title);
            if (params.description) {
                intent.putExtra("description", params.description);
            }

            // Handle the date
            if (params.due_date) {
                const dueDate = new Date(params.due_date);
                // Use a millisecond timestamp
                const beginTime = dueDate.getTime();
                const endTime = beginTime + 3600000; // default to one hour later
                intent.putExtra("beginTime", beginTime);
                intent.putExtra("endTime", endTime);

                // Add separate date and time components for compatibility
                intent.putExtra("eventTimezone", "UTC");
                intent.putExtra("allDay", false);
            } else {
                // Default to one hour from now
                const now = new Date();
                const beginTime = now.getTime();
                const endTime = beginTime + 3600000;
                intent.putExtra("beginTime", beginTime);
                intent.putExtra("endTime", endTime);

                // Add separate date and time components
                intent.putExtra("eventTimezone", "UTC");
                intent.putExtra("allDay", false);
            }

            // Set the reminder
            intent.putExtra("hasAlarm", 1);

            // Add flags
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            // Start the Intent
            const result = await intent.start();

            // Return the result
            return {
                success: true,
                message: "Reminder created",
                title: params.title,
                description: params.description || undefined,
                due_date: params.due_date || undefined,
                method: "implicit_intent",
                raw_result: result
            };
        } catch (error) {
            console.error(`[set_reminder] error: ${error.message}`);
            console.error(error.stack);

            return {
                success: false,
                message: `Failed to create the reminder: ${error.message}`,
                title: params.title,
                description: params.description || undefined,
                due_date: params.due_date || undefined,
                error: error.message
            };
        }
    }

    /**
     * Create a one-time scheduled workflow to send a reminder message to a chat.
     */
    async function schedule_one_time_task(params: {
        trigger_time: string;
        message?: string;
    }): Promise<any> {
        if (!params.trigger_time) {
            throw new Error("trigger_time is required");
        }

        const resolvedChatId = getChatId();
        if (!resolvedChatId) {
            throw new Error("chat_id is required (call from a chat context)");
        }

        const resolvedRoleCardId = getCallerCardId();
        const resolvedSenderName = getCallerName();
        const resolvedLang = getLang();
        const workflowName = resolvedLang?.toLowerCase()?.startsWith("zh")
            ? `One-time scheduled task ${params.trigger_time}`
            : `One-time scheduled task ${params.trigger_time}`;
        const description = resolvedLang?.toLowerCase()?.startsWith("zh")
            ? `One-time scheduled task, trigger time ${params.trigger_time}`
            : `One-time scheduled task at ${params.trigger_time}`;
        const timedTriggerTag = `[Scheduled Trigger:${params.trigger_time}]`;
        const defaultMessage = `[Automated Task] Time is up, starting the one-time scheduled task. Current time is ${params.trigger_time}`;
        const messageContent = params.message
            ? `${params.message}\n${timedTriggerTag}`
            : `${defaultMessage}\n${timedTriggerTag}`;

        const created = await Tools.Workflow.create(workflowName, description, null, null, true);
        const workflowId = created?.id;

        if (!workflowId) {
            throw new Error("Failed to create workflow: missing workflow id");
        }

        const uniqueId = Date.now().toString();
        const triggerNodeId = `trigger_${uniqueId}`;
        const startNodeId = `start_${uniqueId}`;
        const sendNodeId = `send_${uniqueId}`;
        const deleteNodeId = `delete_${uniqueId}`;

        const sendMessageOptions: NonNullable<Parameters<typeof Tools.Chat.sendMessage>[4]> = {
            hide_user_message: true,
            notify_reply: true,
            persist_turn: true,
            disable_warning: false,
        };
        const sendMessageArgs: Parameters<typeof Tools.Chat.sendMessage> = [
            messageContent,
            resolvedChatId,
            resolvedRoleCardId || undefined,
            resolvedSenderName || undefined,
            sendMessageOptions
        ];
        const [typedMessage, typedChatId, typedRoleCardId, typedSenderName, typedOptions] = sendMessageArgs;

        const actionConfig: Record<string, any> = {
            message: typedMessage,
            chat_id: typedChatId,
            hide_user_message: true,
            notify_reply: true,
            persist_turn: true,
            disable_warning: false,
        };

        if (typedRoleCardId) {
            actionConfig.role_card_id = typedRoleCardId;
        }
        if (typedSenderName) {
            actionConfig.sender_name = typedSenderName;
        }

        const nodeTexts = resolvedLang?.toLowerCase()?.startsWith("zh")
            ? {
                triggerName: "Scheduled trigger",
                triggerDesc: "One-time scheduled trigger",
                startName: "Start the chat service",
                startDesc: "Start the chat service so a message can be sent",
                sendName: "Wake the AI",
                sendDesc: "Send a wake-up message to the chat so the AI runs the task",
                deleteName: "Delete the workflow",
                deleteDesc: "Delete itself after running",
            }
            : {
                triggerName: "Scheduled Trigger",
                triggerDesc: "One-time scheduled trigger",
                startName: "Start Chat Service",
                startDesc: "Start chat service to enable messaging",
                sendName: "Wake AI",
                sendDesc: "Send a wake message to trigger AI task execution",
                deleteName: "Delete Workflow",
                deleteDesc: "Delete itself after execution"
            };

        const nodes: Workflow.NodeInput[] = [
            {
                id: triggerNodeId,
                type: "trigger",
                name: nodeTexts.triggerName,
                description: nodeTexts.triggerDesc,
                position: { x: 0, y: 0 },
                triggerType: "schedule",
                triggerConfig: {
                    schedule_type: "specific_time",
                    specific_time: params.trigger_time,
                    repeat: "false",
                    enabled: "true"
                }
            },
            {
                id: startNodeId,
                type: "execute",
                name: nodeTexts.startName,
                description: nodeTexts.startDesc,
                position: { x: 260, y: 0 },
                actionType: "start_chat_service",
                actionConfig: {
                    initial_mode: "BALL",
                    keep_if_exists: "true"
                }
            },
            {
                id: sendNodeId,
                type: "execute",
                name: nodeTexts.sendName,
                description: nodeTexts.sendDesc,
                position: { x: 520, y: 0 },
                actionType: "send_message_to_ai",
                actionConfig
            },
            {
                id: deleteNodeId,
                type: "execute",
                name: nodeTexts.deleteName,
                description: nodeTexts.deleteDesc,
                position: { x: 1040, y: 0 },
                actionType: "delete_workflow",
                actionConfig: {
                    workflow_id: workflowId
                }
            }
        ];

        const connections: Workflow.ConnectionInput[] = [
            {
                sourceNodeId: triggerNodeId,
                targetNodeId: startNodeId,
                condition: "on_success"
            },
            {
                sourceNodeId: startNodeId,
                targetNodeId: sendNodeId,
                condition: "on_success"
            },
            {
                sourceNodeId: sendNodeId,
                targetNodeId: deleteNodeId,
                condition: "on_success"
            }
        ];

        await Tools.Workflow.update(workflowId, {
            name: workflowName,
            description,
            enabled: true,
            nodes,
            connections
        });

        return {
            success: true,
            message: "One-time reminder workflow created",
            data: {
                workflow_id: workflowId,
                trigger_time: params.trigger_time,
                chat_id: resolvedChatId,
                role_card_id: resolvedRoleCardId || undefined,
                workflow_name: workflowName
            }
        };
    }

    /**
     * Set an alarm on the device
     * @param params - Parameters with alarm details
     */
    async function set_alarm(params: { hour: number; minute: number; message: string; days?: number[] }): Promise<any> {
        try {
            if (params.hour === undefined || params.minute === undefined) {
                throw new Error("Hour and minute are required for setting an alarm");
            }
            const repeatDays = Array.isArray(params.days)
                ? params.days.filter((day): day is number => typeof day === 'number')
                : [];

            if (params.hour < 0 || params.hour > 23) {
                throw new Error("Hour must be between 0 and 23");
            }

            if (params.minute < 0 || params.minute > 59) {
                throw new Error("Minute must be between 0 and 59");
            }

            console.log("Setting alarm..." + params.hour + ":" + params.minute);
            console.log("Trying to set the alarm with an implicit Intent...");

            // Create the Intent using the standard Android alarm action
            const intent = new Intent("android.intent.action.SET_ALARM");
            // Alternatively the constant can be used: new Intent(IntentAction.ACTION_MAIN);

            // Set the alarm details using the correct parameter names
            intent.putExtra("android.intent.extra.alarm.HOUR", params.hour);
            intent.putExtra("android.intent.extra.alarm.MINUTES", params.minute);

            // Add the label
            intent.putExtra("android.intent.extra.alarm.MESSAGE", params.message);


            // Set repeat days when provided
            if (repeatDays.length > 0) {
                intent.putExtra("android.intent.extra.alarm.DAYS", repeatDays);
            }

            // Do not skip the UI confirmation: some devices require the user to confirm
            // intent.putExtra("android.intent.extra.alarm.SKIP_UI", true);

            // The alarm should ring immediately
            intent.putExtra("android.intent.extra.alarm.VIBRATE", true);

            // Add flags: the NEW_TASK flag is required to start an Activity
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            // Make sure the Intent is treated as an Activity launch and not a broadcast
            // Add the DEFAULT category manually so the Intent is handled correctly
            intent.addCategory("android.intent.category.DEFAULT");

            // Start the Intent: this shows the alarm setup screen
            const result = await intent.start();

            // Return the result
            return {
                success: true,
                message: "Alarm set",
                alarm_time: `${params.hour.toString().padStart(2, '0')}:${params.minute.toString().padStart(2, '0')}`,
                label: params.message || undefined,
                repeat_days: params.days || undefined,
                method: "implicit_intent",
                raw_result: result
            };
        } catch (error) {
            console.error(`[set_alarm] error: ${error.message}`);
            console.error(error.stack);

            return {
                success: false,
                message: `Failed to set the alarm: ${error.message}`,
                alarm_time: `${params.hour.toString().padStart(2, '0')}:${params.minute.toString().padStart(2, '0')}`,
                label: params.message || undefined,
                repeat_days: params.days || undefined,
                error: error.message
            };
        }
    }

    /**
     * Send a text message
     * @param params - Parameters with message details
     */
    async function send_message(params: { phone_number: string; message: string }): Promise<any> {
        try {
            if (!params.phone_number) {
                throw new Error("Phone number is required");
            }

            if (!params.message) {
                throw new Error("Message content is required");
            }

            console.log(`Sending SMS to: ${params.phone_number}`);

            // Create the SMS Intent
            const intent = new Intent(IntentAction.ACTION_SENDTO);

            // Set the SMS URI
            const smsUri = `smsto:${params.phone_number}`;
            intent.setData(smsUri);

            // Add the message body
            intent.putExtra("sms_body", params.message);

            // Add the required flags
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            // Start the Intent
            const result = await intent.start();

            return {
                success: true,
                message: "SMS compose screen opened",
                phone_number: params.phone_number,
                content_preview: params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message,
                raw_result: result
            };
        } catch (error) {
            console.error(`Failed to send the SMS: ${error.message}`);
            return {
                success: false,
                message: `Failed to send the SMS: ${error.message}`,
                phone_number: params.phone_number
            };
        }
    }

    /**
    * Use Intent to share a text message via WeChat
    * @param params - Parameters with message content
    */
    async function wechat_send_message(params: { message: string }): Promise<any> {
        try {
            if (!params.message) {
                throw new Error("Message content is required");
            }

            console.log("Opening WeChat through an Intent to send a text message...");

            const intent = new Intent(IntentAction.ACTION_SEND);
            intent.setType("text/plain");
            intent.putExtra("android.intent.extra.TEXT", params.message);
            intent.setComponent("com.tencent.mm", "com.tencent.mm.ui.tools.ShareImgUI");
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            const result = await intent.start();

            return {
                success: true,
                message: "WeChat share screen opened; pick a contact and confirm sending",
                content_preview: params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message,
                raw_result: result
            };
        } catch (error) {
            console.error(`[wechat_send_message] error: ${error.message}`);
            console.error(error.stack);
            return {
                success: false,
                message: `Failed to open WeChat for sending: ${error.message}`,
                content_preview: params.message ? (params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message) : ""
            };
        }
    }

    /**
    * Use Intent to share a text message via QQ
    * @param params - Parameters with message content
    */
    async function qq_send_message(params: { message: string }): Promise<any> {
        try {
            if (!params.message) {
                throw new Error("Message content is required");
            }

            console.log("Opening QQ through an Intent to send a text message...");

            const intent = new Intent(IntentAction.ACTION_SEND);
            intent.setType("text/plain");
            intent.putExtra("android.intent.extra.TEXT", params.message);
            intent.setComponent("com.tencent.mobileqq", "com.tencent.mobileqq.activity.JumpActivity");
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            const result = await intent.start();

            return {
                success: true,
                message: "QQ share screen opened; pick a contact and confirm sending",
                content_preview: params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message,
                raw_result: result
            };
        } catch (error) {
            console.error(`[qq_send_message] error: ${error.message}`);
            console.error(error.stack);
            return {
                success: false,
                message: `Failed to open QQ for sending: ${error.message}`,
                content_preview: params.message ? (params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message) : ""
            };
        }
    }

    /**
    * Use Intent to open WeChat Moments publish screen with text prefilled
    * @param params - Parameters with message content
    */
    async function wechat_post_moments(params: { message: string }): Promise<any> {
        try {
            if (!params.message) {
                throw new Error("Message content is required");
            }

            console.log("Opening the WeChat Moments composer through an Intent...");

            const intent = new Intent(IntentAction.ACTION_SEND);
            intent.setType("text/plain");
            intent.setComponent("com.tencent.mm", "com.tencent.mm.ui.tools.ShareToTimeLineUI");
            intent.putExtra("android.intent.extra.TEXT", params.message);
            intent.putExtra("Kdescription", params.message);
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            const result = await intent.start();

            return {
                success: true,
                message: "WeChat Moments composer opened; check the content and publish",
                content_preview: params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message,
                raw_result: result
            };
        } catch (error) {
            console.error(`[wechat_post_moments] error: ${error.message}`);
            console.error(error.stack);
            return {
                success: false,
                message: `Failed to open WeChat Moments: ${error.message}`,
                content_preview: params.message ? (params.message.length > 30 ? params.message.substring(0, 30) + "..." : params.message) : ""
            };
        }
    }

    /**
     * Make a phone call
     * @param params - Parameters with call details
     */
    async function make_phone_call(params: { phone_number: string; emergency?: boolean }): Promise<any> {
        try {
            if (!params.phone_number) {
                throw new Error("Phone number is required");
            }

            console.log(`Calling: ${params.phone_number}`);

            // Pick the right Intent action
            // Emergency numbers use ACTION_CALL_EMERGENCY, everything else ACTION_DIAL
            const isEmergency = params.emergency === true;
            const action = isEmergency ? IntentAction.ACTION_CALL_EMERGENCY : IntentAction.ACTION_DIAL;

            // Create the dial Intent
            const intent = new Intent(action);

            // Set the phone URI
            const phoneUri = `tel:${params.phone_number}`;
            intent.setData(phoneUri);

            // Add the required flags
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);

            // Start the Intent
            const result = await intent.start();

            return {
                success: true,
                message: isEmergency ? "Emergency call placed" : "Dialer opened",
                phone_number: params.phone_number,
                is_emergency: isEmergency,
                raw_result: result
            };
        } catch (error) {
            console.error(`Failed to place the call: ${error.message}`);
            return {
                success: false,
                message: `Failed to place the call: ${error.message}`,
                phone_number: params.phone_number,
                is_emergency: params.emergency === true
            };
        }
    }

    /**
     * Toggle flashlight on or off
     * @param params - Parameters with flashlight state
     */
    async function toggle_flashlight(params: { state: string }): Promise<any> {
        try {
            if (!params.state) {
                throw new Error("Flashlight state is required");
            }

            // Normalize state to lowercase
            const state = params.state.toLowerCase();

            if (state !== 'on' && state !== 'off') {
                throw new Error("Invalid state. Must be 'on' or 'off'");
            }

            console.log(`${state === 'on' ? 'Turning on' : 'Turning off'} the flashlight...`);

            // Convert state to numeric value (1 for on, 0 for off)
            const stateValue = state === 'on' ? '1' : '0';

            // Set FlashState using Tools.System.setSetting
            const flashStateResult = await Tools.System.setSetting('FlashState', stateValue, 'system');
            console.log(`FlashState set result: ${JSON.stringify(flashStateResult)}`);

            // Set back_flashlight_state using Tools.System.setSetting
            const backFlashlightResult = await Tools.System.setSetting('back_flashlight_state', stateValue, 'system');
            console.log(`back_flashlight_state set result: ${JSON.stringify(backFlashlightResult)}`);

            return {
                success: true,
                message: `Flashlight ${state === 'on' ? 'on' : 'off'}`,
                state: state,
                flash_state_result: flashStateResult,
                back_flashlight_result: backFlashlightResult
            };
        } catch (error) {
            console.error(`Flashlight operation failed: ${error.message}`);
            return {
                success: false,
                message: `Flashlight operation failed: ${error.message}`,
                state: params.state
            };
        }
    }

    /**
     * Adjust device volume using simulated key presses
     * @param params - Parameters with volume action and count
     */
    async function adjust_volume(params: { action: string; count?: number }): Promise<any> {
        try {
            if (!params.action) {
                throw new Error("Volume action is required");
            }

            // Normalize action to lowercase
            const action = params.action.toLowerCase();

            if (action !== 'up' && action !== 'down' && action !== 'mute') {
                throw new Error("Invalid action. Must be 'up', 'down', or 'mute'");
            }

            // Parse count parameter
            let count = params.count === undefined ? 1 : params.count;
            if (!Number.isFinite(count) || count < 1 || count > 20) {
                throw new Error("Count must be a number between 1 and 20");
            }

            console.log(`Adjusting volume: ${action === 'up' ? 'increase' : action === 'down' ? 'decrease' : 'mute'}, count: ${count}`);

            // Map action to Android key code string
            let keyCode: string;
            let actionName: string;

            switch (action) {
                case 'up':
                    keyCode = 'KEYCODE_VOLUME_UP';
                    actionName = 'increase';
                    break;
                case 'down':
                    keyCode = 'KEYCODE_VOLUME_DOWN';
                    actionName = 'decrease';
                    break;
                case 'mute':
                    keyCode = 'KEYCODE_VOLUME_MUTE';
                    actionName = 'mute';
                    count = 1; // Mute should only be pressed once
                    break;
                default:
                    throw new Error("Invalid action");
            }

            // Simulate key presses using Tools.UI.pressKey
            const results: any[] = [];
            for (let i = 0; i < count; i++) {
                const result = await Tools.UI.pressKey(keyCode);
                results.push(result);
                console.log(`Key press ${i + 1} result: ${JSON.stringify(result)}`);

                // Add a small delay between key presses to make them more natural
                if (i < count - 1) {
                    await sleep(100);
                }
            }

            return {
                success: true,
                message: `Volume ${actionName} finished, ${count} presses applied`,
                action: action,
                key_code: keyCode,
                count: count,
                results: results
            };
        } catch (error) {
            console.error(`Volume adjustment failed: ${error.message}`);
            return {
                success: false,
                message: `Volume adjustment failed: ${error.message}`,
                action: params.action,
                count: params.count || 1
            };
        }
    }

    /**
     * Toggle Wi-Fi on or off
     * @param params - Parameters with Wi-Fi state
     */
    async function toggle_wifi(params: { state: string }): Promise<any> {
        try {
            if (!params.state || (params.state.toLowerCase() !== 'on' && params.state.toLowerCase() !== 'off')) {
                throw new Error("State is required and must be 'on' or 'off'");
            }

            const state = params.state.toLowerCase();
            console.log(`${state === 'on' ? 'Enabling' : 'Disabling'} Wi-Fi...`);

            const command = state === 'on' ? 'svc wifi enable' : 'svc wifi disable';
            const result = await Tools.System.shell(command);

            return {
                success: true,
                message: `Wi-Fi ${state === 'on' ? 'enabled' : 'disabled'}`,
                state: state,
                raw_result: result
            };
        } catch (error) {
            console.error(`Wi-Fi operation failed: ${error.message}`);
            return {
                success: false,
                message: `Wi-Fi operation failed: ${error.message}`,
                state: params.state
            };
        }
    }

    /**
     * Take a screenshot
     * @param params - Optional parameters with file path
     */
    async function take_screenshot(params: { file_path?: string }): Promise<any> {
        try {
            const result = await Tools.UI.captureScreenshot();
            let filePath = result;

            if (params.file_path) {
                const targetPath = params.file_path;
                const lastSlashIndex = targetPath.lastIndexOf('/');
                if (lastSlashIndex > 0) {
                    const targetDir = targetPath.substring(0, lastSlashIndex);
                    await Tools.Files.mkdir(targetDir, true);
                }
                await Tools.Files.move(filePath, targetPath);
                filePath = targetPath;
            }

            console.log(`Screenshot saved to: ${filePath}`);

            return {
                success: true,
                message: `Screenshot saved to ${filePath}`,
                file_path: filePath,
                raw_result: result
            };
        } catch (error) {
            console.error(`Screenshot failed: ${error.message}`);
            return {
                success: false,
                message: `Screenshot failed: ${error.message}`
            };
        }
    }

    /**
     * Open camera to take a photo
     */
    async function take_photo(): Promise<any> {
        try {
            console.log("Opening the camera app...");

            const intent = new Intent(IntentAction.ACTION_IMAGE_CAPTURE);
            intent.addFlag(IntentFlag.ACTIVITY_NEW_TASK);
            const result = await intent.start();

            return {
                success: true,
                message: "Camera app opened",
                raw_result: result
            };
        } catch (error) {
            console.error(`Failed to open the camera: ${error.message}`);
            return {
                success: false,
                message: `Failed to open the camera: ${error.message}`
            };
        }
    }

    /**
     * Toggle dark mode
     * @param params - Parameters with dark mode state
     */
    async function toggle_dark_mode(params: { state: string }): Promise<any> {
        try {
            if (!params.state) {
                throw new Error("Dark mode state is required");
            }

            const state = params.state.toLowerCase();
            let shellArg: string;
            let stateName: string;

            switch (state) {
                case 'on':
                    shellArg = 'yes';
                    stateName = 'on';
                    break;
                case 'off':
                    shellArg = 'no';
                    stateName = 'off';
                    break;
                case 'auto':
                    shellArg = 'auto';
                    stateName = 'auto';
                    break;
                default:
                    throw new Error("Invalid state. Must be 'on', 'off', or 'auto'");
            }

            console.log(`Setting night mode to ${stateName}...`);

            const command = `cmd uimode night ${shellArg}`;
            const result = await Tools.System.shell(command);


            return {
                success: true,
                message: `Night mode set to ${stateName}`,
                state: state,
                raw_result: result
            };
        } catch (error) {
            console.error(`Night mode operation failed: ${error.message}`);
            return {
                success: false,
                message: `Night mode operation failed: ${error.message}`,
                state: params.state
            };
        }
    }

    /**
     * Wait for the given number of milliseconds
     * @param ms how many milliseconds to wait
     */
    async function sleep(ms: number): Promise<void> {
        if (!Number.isFinite(ms) || ms < 0) {
            throw new Error("Sleep duration must be a non-negative number");
        }
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Test and demonstrate all daily life functions
     * This function shows examples of all available daily life functions
     */
    async function main(): Promise<any> {
        try {
            // Build the test result object; add an interface so the types line up
            const results: {
                date?: any;
                device?: any;
                weather?: any;
                reminder?: any;
                alarm?: any;
                message?: any;
                call?: any;
                wifi?: any;
                screenshot?: any;
                photo?: any;
                dark_mode?: any;
            } = {};

            // 1. Test the current date and time helper
            // console.log("Testing the current date and time...");
            // try {
            //     const dateResult = await get_current_date({});
            //     results.date = dateResult;
            //     console.log("✓ Date and time retrieved");
            // } catch (error) {
            //     results.date = { error: `Failed to get the date and time: ${error.message}` };
            //     console.log("✗ Failed to get the date and time");
            // }

            // // 2. Test the device status helper
            // console.log("Testing the device status...");
            // try {
            //     const deviceResult = await device_status();
            //     results.device = deviceResult;
            //     console.log("✓ Device status retrieved");
            // } catch (error) {
            //     results.device = { error: `Failed to get the device status: ${error.message}` };
            //     console.log("✗ Failed to get the device status");
            // }

            // // 3. Test the weather search
            // console.log("Testing the weather search...");
            // try {
            //     const weatherResult = await search_weather({ location: "current" });
            //     results.weather = weatherResult;
            //     console.log("✓ Weather search succeeded");
            // } catch (error) {
            //     results.weather = { error: `Weather search failed: ${error.message}` };
            //     console.log("✗ Weather search failed");
            // }

            // // 4. Test the reminder helper
            // // console.log("Testing reminder creation...");
            // // try {
            // //     const reminderResult = await set_reminder({
            // //         title: "Test reminder",
            // //         description: "This is a test reminder",
            // //         // a future time can be used
            // //         due_date: new Date(Date.now() + 3600000).toISOString() // one hour later
            // //     });
            // //     results.reminder = reminderResult;
            // //     console.log("✓ Reminder created");
            // // } catch (error) {
            // //     results.reminder = { error: `Failed to create the reminder: ${error.message}` };
            // //     console.log("✗ Failed to create the reminder");
            // // }

            // // 5. Test the alarm helper
            // console.log("Testing the alarm...");
            // try {
            //     // take the current time and set the alarm five minutes ahead
            //     const now = new Date();
            //     const hour = now.getHours();
            //     const minute = (now.getMinutes() + 5) % 60;

            //     const alarmResult = await set_alarm({
            //         hour: hour.toString(),
            //         minute: minute.toString(),
            //         message: "Test alarm",
            //         // repeat days could be tested here, for example every Monday and Friday
            //         // days: [2, 6]  // 2 is Monday, 6 is Friday
            //     });
            //     results.alarm = alarmResult;
            //     console.log("✓ Alarm set");
            // } catch (error) {
            //     results.alarm = { error: `Failed to set the alarm: ${error.message}` };
            //     console.log("✗ Failed to set the alarm");
            // }

            // // 6. Test message sending
            // console.log("Testing the SMS helper...");
            // try {
            //     // use a test number: the common carrier service numbers are fine for testing
            //     const testPhoneNumber = "10086";
            //     const testMessage = "This is a test SMS and will not actually be sent";

            //     // call the SMS helper directly
            //     const smsResult = await send_message({
            //         phone_number: testPhoneNumber,
            //         message: testMessage
            //     });
            //     results.message = smsResult;
            //     console.log("✓ SMS compose screen opened");

            //     // wait for the user to look at the SMS screen
            //     await sleep(5000);
            // } catch (error) {
            //     results.message = { error: `SMS test failed: ${error.message}` };
            //     console.log("✗ SMS test failed");
            // }

            // // 7. Test the dialler
            // console.log("Testing the dialler...");
            // try {
            //     // use a test number: the common carrier service numbers are fine for testing
            //     const testPhoneNumber = "10086";

            //     // call the dial helper directly
            //     const dialResult = await make_phone_call({
            //         phone_number: testPhoneNumber,
            //         emergency: false
            //     });
            //     results.call = dialResult;
            //     console.log("✓ Dialler opened");

            //     // wait for the user to look at the dialler
            //     await sleep(5000);
            // } catch (error) {
            //     results.call = { error: `Dialler test failed: ${error.message}` };
            //     console.log("✗ Dialler test failed");
            // }

            // 8. Test toggling Wi-Fi
            // console.log("Testing the Wi-Fi switch...");
            // try {
            //     // Turn Wi-Fi off, wait, then turn it on
            //     await toggle_wifi({ state: 'off' });
            //     await sleep(3000);
            //     const wifiResult = await toggle_wifi({ state: 'on' });
            //     results.wifi = wifiResult;
            //     console.log("✓ Wi-Fi switch test succeeded");
            // } catch (error) {
            //     results.wifi = { error: `Wi-Fi switch test failed: ${error.message}` };
            //     console.log("✗ Wi-Fi switch test failed");
            // }

            // 9. Test taking a screenshot
            // console.log("Testing the screenshot helper...");
            // try {
            //     const screenshotResult = await take_screenshot({});
            //     results.screenshot = screenshotResult;
            //     console.log("✓ Screenshot captured");
            // } catch (error) {
            //     results.screenshot = { error: `Screenshot failed: ${error.message}` };
            //     console.log("✗ Screenshot failed");
            // }

            // 10. Test taking a photo
            // console.log("Testing the camera helper...");
            // try {
            //     const photoResult = await take_photo();
            //     results.photo = photoResult;
            //     if (photoResult.success) {
            //         console.log("✓ Camera opened");
            //         await sleep(5000); // Wait for user to see camera
            //     } else {
            //         console.log(`✗ Failed to open the camera: ${photoResult.message}`);
            //     }
            // } catch (error) {
            //     results.photo = { error: `Failed to open the camera: ${error.message}` };
            //     console.log("✗ Failed to open the camera");
            // }

            // 11. Test toggling dark mode
            // console.log("Testing the night mode switch...");
            // try {
            //     // Turn dark mode on, then set to auto
            //     await toggle_dark_mode({ state: 'on' });
            //     await sleep(2000);
            //     const darkModeResult = await toggle_dark_mode({ state: 'auto' });
            //     results.dark_mode = darkModeResult;
            //     console.log("✓ Night mode switched");
            // } catch (error) {
            //     results.dark_mode = { error: `Night mode switch failed: ${error.message}` };
            //     console.log("✗ Night mode switch failed");
            // }

            // Return every test result
            return {
                message: "Daily life feature test finished",
                test_results: results,
                timestamp: new Date().toISOString(),
                summary: "Exercised the daily life features, including weather search, dialling and SMS. Check the per-feature test results."
            };
        } catch (error) {
            return {
                success: false,
                message: `Error while running the tests: ${error.message}`
            };
        }
    }

    /**
     * Wrapper that normalises the return value of every daily_life function
     * @param func the original function
     * @param params the function parameters
     * @param successMessage message used when the call succeeds
     * @param failMessage message used when the call fails
     * @param additionalInfo optional extra information
     */
    async function daily_wrap<T>(
        func: (params: any) => Promise<any>,
        params: any,
        successMessage: string,
        failMessage: string,
        additionalInfo: string = ""
    ): Promise<void> {
        try {
            console.log(`Running function: ${func.name || 'anonymous'}`);
            console.log(`Parameters:`, JSON.stringify(params, undefined, 2));

            // Run the original function
            const result = await func(params);

            console.log(`Function ${func.name || 'anonymous'} result:`, JSON.stringify(result, undefined, 2));

            // If the original function already called complete there is nothing left to do
            if (result === undefined) return;

            // Branch on the result type
            if (typeof result === "boolean") {
                // boolean result
                complete({
                    success: result,
                    message: result ? successMessage : failMessage,
                    additionalInfo: additionalInfo
                });
            } else {
                // data result
                complete({
                    success: true,
                    message: successMessage,
                    additionalInfo: additionalInfo,
                    data: result
                });
            }
        } catch (error) {
            // Log the error in detail
            console.error(`Function ${func.name || 'anonymous'} failed!`);
            console.error(`Error message: ${error.message}`);
            console.error(`Error stack: ${error.stack}`);

            // Handle the error
            complete({
                success: false,
                message: `${failMessage}: ${error.message}`,
                additionalInfo: additionalInfo,
                error_stack: error.stack
            });
        }
    }

    return {
        get_current_date: async (params) => await daily_wrap(
            get_current_date,
            params,
            "Current date and time retrieved",
            "Failed to get the current date and time"
        ),
        device_status: async (params) => await daily_wrap(
            device_status,
            params,
            "Device status retrieved",
            "Failed to get the device status"
        ),
        search_weather: async (params) => await daily_wrap(
            search_weather,
            params,
            "Weather information retrieved",
            "Failed to get the weather information"
        ),
        set_reminder: async (params) => await daily_wrap(
            set_reminder,
            params,
            "Reminder created",
            "Failed to create the reminder"
        ),
        schedule_one_time_task: async (params) => await daily_wrap(
            schedule_one_time_task,
            params,
            "One-time scheduled task created",
            "Failed to create the one-time scheduled task"
        ),
        set_alarm: async (params) => await daily_wrap(
            set_alarm,
            params,
            "Alarm set",
            "Failed to set the alarm"
        ),
        send_message: async (params) => await daily_wrap(
            send_message,
            params,
            "SMS sent",
            "Failed to send the SMS"
        ),
        wechat_send_message: async (params) => await daily_wrap(
            wechat_send_message,
            params,
            "Message sent through WeChat",
            "Failed to send the message through WeChat"
        ),
        qq_send_message: async (params) => await daily_wrap(
            qq_send_message,
            params,
            "Message sent through QQ",
            "Failed to send the message through QQ"
        ),
        wechat_post_moments: async (params) => await daily_wrap(
            wechat_post_moments,
            params,
            "WeChat Moments opened",
            "Failed to open WeChat Moments"
        ),
        make_phone_call: async (params) => await daily_wrap(
            make_phone_call,
            params,
            "Call placed",
            "Failed to place the call"
        ),
        toggle_flashlight: async (params) => await daily_wrap(
            toggle_flashlight,
            params,
            "Flashlight operation succeeded",
            "Flashlight operation failed"
        ),
        adjust_volume: async (params) => await daily_wrap(
            adjust_volume,
            params,
            "Volume adjusted",
            "Volume adjustment failed"
        ),
        toggle_wifi: async (params) => await daily_wrap(
            toggle_wifi,
            params,
            "Wi-Fi operation succeeded",
            "Wi-Fi operation failed"
        ),
        take_screenshot: async (params) => await daily_wrap(
            take_screenshot,
            params,
            "Screenshot captured",
            "Screenshot failed"
        ),
        take_photo: async (params) => await daily_wrap(
            take_photo,
            params,
            "Camera opened",
            "Failed to open the camera"
        ),
        toggle_dark_mode: async (params) => await daily_wrap(
            toggle_dark_mode,
            params,
            "Night mode operation succeeded",
            "Night mode operation failed"
        ),
        main: async (params) => await daily_wrap(
            main,
            params,
            "Main function succeeded",
            "Main function failed"
        )
    }
})();

// Exported one by one
exports.get_current_date = dailyLife.get_current_date;
exports.device_status = dailyLife.device_status;
exports.search_weather = dailyLife.search_weather;
exports.set_reminder = dailyLife.set_reminder;
exports.schedule_one_time_task = dailyLife.schedule_one_time_task;
exports.set_alarm = dailyLife.set_alarm;
exports.send_message = dailyLife.send_message;
exports.wechat_send_message = dailyLife.wechat_send_message;
exports.qq_send_message = dailyLife.qq_send_message;
exports.wechat_post_moments = dailyLife.wechat_post_moments;
exports.make_phone_call = dailyLife.make_phone_call;
exports.toggle_flashlight = dailyLife.toggle_flashlight;
exports.adjust_volume = dailyLife.adjust_volume;
exports.main = dailyLife.main;
exports.toggle_wifi = dailyLife.toggle_wifi;
exports.take_screenshot = dailyLife.take_screenshot;
exports.take_photo = dailyLife.take_photo;
exports.toggle_dark_mode = dailyLife.toggle_dark_mode;
