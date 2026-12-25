/* METADATA
{
    "name": "extended_http_tools",

    "display_name": {
        "en": "Extended HTTP Tools"
    },
    "description": {
        "en": "Allows file uploads and direct network access operations such as GET/POST."
    },
    "enabledByDefault": true,
    "category": "Network",
    "tools": [
        {
            "name": "http_request",
            "description": { "en": "Send an HTTP request." },
            "parameters": [
                { "name": "url", "description": { "en": "Request URL" }, "type": "string", "required": true },
                { "name": "method", "description": { "en": "Method: GET/POST/PUT/DELETE" }, "type": "string", "required": true },
                { "name": "headers", "description": { "en": "Optional: headers (JSON object string)" }, "type": "string", "required": false },
                { "name": "body", "description": { "en": "Optional: body (string)" }, "type": "string", "required": false },
                { "name": "body_type", "description": { "en": "Optional: json/form/text/xml" }, "type": "string", "required": false },
                { "name": "ignore_ssl", "description": { "en": "Optional: ignore HTTPS certificate verification (true/false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "multipart_request",
            "description": { "en": "Upload files (multipart)." },
            "parameters": [
                { "name": "url", "description": { "en": "Request URL" }, "type": "string", "required": true },
                { "name": "method", "description": { "en": "Method: POST/PUT" }, "type": "string", "required": true },
                { "name": "headers", "description": { "en": "Optional: headers (JSON object string)" }, "type": "string", "required": false },
                { "name": "form_data", "description": { "en": "Optional: form_data (string)" }, "type": "string", "required": false },
                { "name": "files", "description": { "en": "Optional: files (JSON array string)" }, "type": "string", "required": false },
                { "name": "ignore_ssl", "description": { "en": "Optional: ignore HTTPS certificate verification (true/false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "manage_cookies",
            "description": { "en": "Manage cookies." },
            "parameters": [
                { "name": "action", "description": { "en": "Action: get/set/clear" }, "type": "string", "required": true },
                { "name": "domain", "description": { "en": "Optional: domain" }, "type": "string", "required": false },
                { "name": "cookies", "description": { "en": "Optional: cookies (string)" }, "type": "string", "required": false }
            ]
        }
    ]
}*/

const ExtendedHttpTools = (function () {

    const MAX_INLINE_HTTP_RESPONSE_CHARS = 12_000;

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: any;
    }

    async function http_request(params: {
        url: string;
        method: string;
        headers?: string;
        body?: string;
        body_type?: string;
        ignore_ssl?: boolean;
    }): Promise<ToolResponse> {
        const toolParams: ToolParams = {
            url: params.url,
            method: params.method,
        };
        if (params.headers !== undefined) toolParams.headers = params.headers;
        if (params.body !== undefined) toolParams.body = params.body;
        if (params.body_type !== undefined) toolParams.body_type = params.body_type;
        if (params.ignore_ssl !== undefined) toolParams.ignore_ssl = params.ignore_ssl;

        const result = await toolCall({ name: "http_request", params: toolParams });
        const success = result.statusCode >= 200 && result.statusCode < 400;

        const contentStr = typeof result?.content === "string" ? result.content : "";
        if (contentStr.length > MAX_INLINE_HTTP_RESPONSE_CHARS) {
            await Tools.Files.mkdir(VEXIA_CLEAN_ON_EXIT_DIR, true);

            const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
            const rand = Math.floor(Math.random() * 1_000_000);

            let ext = "txt";
            const ct = typeof result?.contentType === "string" ? result.contentType.toLowerCase() : "";
            if (ct.includes("json")) ext = "json";
            else if (ct.includes("html")) ext = "html";
            else if (ct.includes("xml")) ext = "xml";

            const filePath = `${VEXIA_CLEAN_ON_EXIT_DIR}/http_response_${timestamp}_${rand}.${ext}`;
            await Tools.Files.write(filePath, contentStr, false);

            const resultMeta = {
                url: result?.url,
                statusCode: result?.statusCode,
                statusMessage: result?.statusMessage,
                headers: result?.headers,
                contentType: result?.contentType,
                size: result?.size,
                content: "(saved_to_file)",
            };

            return {
                success,
                message: `HTTP request finished; the response was too large and has been saved to ${filePath}. Use read_file_part to read a line range, or grep_code to search inside that file.`,
                data: {
                    result: resultMeta,
                    content_saved_to: filePath,
                    vexia_clean_on_exit_dir: VEXIA_CLEAN_ON_EXIT_DIR,
                },
            };
        }

        return { success, message: 'HTTP request finished', data: result };
    }

    async function multipart_request(params: {
        url: string;
        method: string;
        headers?: string;
        form_data?: string;
        files?: string;
        ignore_ssl?: boolean;
    }): Promise<ToolResponse> {
        const toolParams: ToolParams = {
            url: params.url,
            method: params.method,
        };
        if (params.headers !== undefined) toolParams.headers = params.headers;
        if (params.form_data !== undefined) toolParams.form_data = params.form_data;
        if (params.files !== undefined) toolParams.files = params.files;
        if (params.ignore_ssl !== undefined) toolParams.ignore_ssl = params.ignore_ssl;

        const result = await toolCall({ name: "multipart_request", params: toolParams });
        const success = result.statusCode >= 200 && result.statusCode < 400;
        return { success, message: 'File upload finished', data: result };
    }

    async function manage_cookies(params: { action: string; domain?: string; cookies?: string }): Promise<ToolResponse> {
        const toolParams: ToolParams = {
            action: params.action,
        };
        if (params.domain !== undefined) toolParams.domain = params.domain;
        if (params.cookies !== undefined) toolParams.cookies = params.cookies;

        const result = await toolCall({ name: "manage_cookies", params: toolParams });
        const success = result.statusCode >= 200 && result.statusCode < 400;
        return { success, message: 'Cookie operation finished', data: result };
    }

    async function wrapToolExecution<P>(func: (params: P) => Promise<ToolResponse>, params: P) {
        try {
            const result = await func(params);
            complete(result);
        } catch (error: any) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    async function main() {
        const results: any[] = [];

        // These tools make outbound requests or write cookies, so the self-test leaves them alone.
        results.push({ tool: 'http_request', result: { success: null, message: 'not tested, it would make an outbound request' } });
        results.push({ tool: 'multipart_request', result: { success: null, message: 'not tested, it would upload a file and make an outbound request' } });
        results.push({ tool: 'manage_cookies', result: { success: null, message: 'not tested, it would read and write cookies' } });

        complete({
            success: true,
            message: "Extended HTTP tool package loaded; the network tests were skipped",
            data: { results }
        });
    }

    return {
        http_request: (params: {
            url: string;
            method: string;
            headers?: string;
            body?: string;
            body_type?: string;
            ignore_ssl?: boolean;
        }) => wrapToolExecution(http_request, params),
        multipart_request: (params: {
            url: string;
            method: string;
            headers?: string;
            form_data?: string;
            files?: string;
            ignore_ssl?: boolean;
        }) => wrapToolExecution(multipart_request, params),
        manage_cookies: (params: { action: string; domain?: string; cookies?: string }) => wrapToolExecution(manage_cookies, params),
        main,
    };
})();

exports.http_request = ExtendedHttpTools.http_request;
exports.multipart_request = ExtendedHttpTools.multipart_request;
exports.manage_cookies = ExtendedHttpTools.manage_cookies;
exports.main = ExtendedHttpTools.main;
