/* METADATA
{
    "name": "qqbot",
    "display_name": {
        "en": "QQ Bot"
    },
    "description": {
        "en": "Expose Tencent QQ Bot configuration, background Gateway WebSocket receive service, queued inbound events, and C2C/group messaging as Vexia tools."
    },
    "enabledByDefault": true,
    "category": "Communication",
    "env": [
        {
            "name": "QQBOT_APP_ID",
            "description": { "en": "QQ Bot AppID" },
            "required": false
        },
        {
            "name": "QQBOT_APP_SECRET",
            "description": { "en": "QQ Bot AppSecret" },
            "required": false
        }
    ],
    "tools": [
        {
            "name": "usage_advice",
            "description": {
                "en": "QQ Bot advice:\\n- Save AppID and AppSecret with qqbot_configure first.\\n- Enable the events you want in the Tencent QQ Bot console, at least C2C_MESSAGE_CREATE and/or the relevant group events.\\n- After hot reload, start the Gateway WebSocket receive service manually with qqbot_service_start; pass restart=true when you need to replace an old instance.\\n- Use qqbot_receive_events to dequeue inbound events, then pass replyHint.scene / openid / group_openid / msg_id into the send tools.\\n- Note that openid is not the same as a QQ number; you usually obtain it from inbound events first."
            },
            "parameters": [],
            "advice": true
        },
        {
            "name": "qqbot_configure",
            "description": {
                "en": "Persist QQ Bot AppID, AppSecret, and sandbox mode; optionally restart the background Gateway receive service."
            },
            "parameters": [
                {
                    "name": "app_id",
                    "description": { "en": "QQ Bot AppID" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "app_secret",
                    "description": { "en": "QQ Bot AppSecret" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "use_sandbox",
                    "description": { "en": "Whether to use sandbox OpenAPI" },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "test_connection",
                    "description": { "en": "Whether to test credentials after saving" },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "restart_service",
                    "description": { "en": "Whether to force-restart the background service after saving" },
                    "type": "boolean",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_status",
            "description": {
                "en": "Read the current QQ Bot config summary, background service status, queued event count, and a summary of recently cached openids."
            },
            "parameters": []
        },
        {
            "name": "qqbot_service_start",
            "description": {
                "en": "Start the QQ Bot background Gateway WebSocket receive service immediately; optionally force a restart, which is useful right after hot reload."
            },
            "parameters": [
                {
                    "name": "restart",
                    "description": { "en": "Whether to force-stop the previous service before starting" },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "timeout_ms",
                    "description": { "en": "Timeout in milliseconds while waiting for the service to become healthy, default 4000" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_service_stop",
            "description": {
                "en": "Stop the current QQ Bot background Gateway WebSocket receive service."
            },
            "parameters": [
                {
                    "name": "timeout_ms",
                    "description": { "en": "Timeout in milliseconds while waiting for the service to stop, default 4000" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_receive_events",
            "description": {
                "en": "Read inbound QQ Bot events from the queue maintained by the background service; by default the events are consumed and removed."
            },
            "parameters": [
                {
                    "name": "limit",
                    "description": { "en": "Maximum number of events to return, default 20" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "consume",
                    "description": { "en": "Whether to remove the returned events from the queue, default true" },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "scene",
                    "description": { "en": "Optional scene filter: c2c / group / unknown" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "event_type",
                    "description": { "en": "Optional filter: keep only a specific eventType" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "include_raw",
                    "description": { "en": "Whether to return rawBody / rawPayload, default false" },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "auto_start",
                    "description": { "en": "Whether to auto-start the service when it is not running, default true" },
                    "type": "boolean",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_clear_events",
            "description": {
                "en": "Clear the current QQ Bot event queue."
            },
            "parameters": []
        },
        {
            "name": "qqbot_test_connection",
            "description": {
                "en": "Verify whether AppID/AppSecret can obtain an access token and attempt to read the bot profile and Gateway URL."
            },
            "parameters": [
                {
                    "name": "timeout_ms",
                    "description": { "en": "Timeout for this request in milliseconds (default 20000)" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_send_c2c_message",
            "description": {
                "en": "Send one C2C text message to a specific user openid. Can be used as a proactive message or a passive reply to an existing msg_id."
            },
            "parameters": [
                {
                    "name": "openid",
                    "description": { "en": "Target user openid" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "content",
                    "description": { "en": "Text content to send" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "msg_id",
                    "description": { "en": "Optional source message ID to reply to" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "event_id",
                    "description": { "en": "Optional source event ID to reply to" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "msg_seq",
                    "description": { "en": "Reply sequence number, default 1" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "msg_type",
                    "description": { "en": "Message type, default 0 (text)" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "timeout_ms",
                    "description": { "en": "Timeout for this request in milliseconds (default 20000)" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "qqbot_send_group_message",
            "description": {
                "en": "Send one group text message to a specific group_openid. Can be used as a proactive message or a passive reply to an existing msg_id."
            },
            "parameters": [
                {
                    "name": "group_openid",
                    "description": { "en": "Target group_openid" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "content",
                    "description": { "en": "Text content to send" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "msg_id",
                    "description": { "en": "Optional source message ID to reply to" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "event_id",
                    "description": { "en": "Optional source event ID to reply to" },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "msg_seq",
                    "description": { "en": "Reply sequence number, default 1" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "msg_type",
                    "description": { "en": "Message type, default 0 (text)" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "timeout_ms",
                    "description": { "en": "Timeout for this request in milliseconds (default 20000)" },
                    "type": "number",
                    "required": false
                }
            ]
        }
    ]
}
*/

import {
    ensureQQBotServiceStarted,
    qqbot_configure,
    qqbot_status,
    qqbot_service_start,
    qqbot_service_stop,
    qqbot_receive_events,
    qqbot_clear_events,
    qqbot_test_connection,
    qqbot_send_c2c_message,
    qqbot_send_group_message
} from "../shared/qqbot_runtime";

exports.ensureQQBotServiceStarted = ensureQQBotServiceStarted;
exports.qqbot_configure = qqbot_configure;
exports.qqbot_status = qqbot_status;
exports.qqbot_service_start = qqbot_service_start;
exports.qqbot_service_stop = qqbot_service_stop;
exports.qqbot_receive_events = qqbot_receive_events;
exports.qqbot_clear_events = qqbot_clear_events;
exports.qqbot_test_connection = qqbot_test_connection;
exports.qqbot_send_c2c_message = qqbot_send_c2c_message;
exports.qqbot_send_group_message = qqbot_send_group_message;
