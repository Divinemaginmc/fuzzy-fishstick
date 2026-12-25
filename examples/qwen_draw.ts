/* METADATA
{
  "name": "qwen_draw",

  "display_name": {
      "en": "Qwen Draw"
  },
  "description": {
    "en": "Generate images via Alibaba Cloud Model Studio (DashScope). Text-to-image uses the async task API; image-to-image accepts 1-3 reference images via image_urls or local image_paths (local files are sent as data URIs). Saves to /sdcard/Download/Vexia/plugins/draw/qwen_draw/draws/ and returns a Markdown image reference."
  },
  "env": [
    {
      "name": "DASHSCOPE_API_KEY",
      "description": {
        "en": "DashScope API key (required)"
      },
      "required": true
    },
    {
      "name": "DASHSCOPE_API_BASE_URL",
      "description": {
        "en": "DashScope API base URL (optional; defaults to https://dashscope.aliyuncs.com; intl: https://dashscope-intl.aliyuncs.com)"
      },
      "required": false
    },
    {
      "name": "QWEN_IMAGE_MODEL",
      "description": {
        "en": "Default text-to-image model (optional; used when draw_image omits model and no reference images are given), e.g. qwen-image-plus or wan2.2-t2i-flash"
      },
      "required": false
    },
    {
      "name": "QWEN_IMAGE_EDIT_MODEL",
      "description": {
        "en": "Default image-edit model (optional; used when reference images are given and model is omitted, default qwen-image-edit-plus)"
      },
      "required": false
    }
  ],
  "category": "Draw",
  "tools": [
    {
      "name": "draw_image",
      "description": {
        "en": "Generate or edit an image via DashScope. Pass image_urls or image_paths for image-to-image (1-3 images; local files are sent as data URIs). Saves locally and returns a Markdown image reference."
      },
      "parameters": [
        { "name": "prompt", "description": { "en": "Prompt for image generation or editing (Chinese or English)" }, "type": "string", "required": true },
        { "name": "model", "description": { "en": "Model name (optional; text-to-image falls back to QWEN_IMAGE_MODEL / qwen-image-plus, image-to-image to QWEN_IMAGE_EDIT_MODEL / qwen-image-edit-plus)" }, "type": "string", "required": false },
        { "name": "size", "description": { "en": "Output image resolution, e.g. '1664*928' or '1024x1024' (optional; some edit models may not support it)" }, "type": "string", "required": false },
        { "name": "n", "description": { "en": "Number of images (optional; default 1)" }, "type": "number", "required": false },
        { "name": "negative_prompt", "description": { "en": "Negative prompt (optional)" }, "type": "string", "required": false },
        { "name": "prompt_extend", "description": { "en": "Enable prompt extension (optional; default true)" }, "type": "boolean", "required": false },
        { "name": "watermark", "description": { "en": "Enable watermark (optional; default false)" }, "type": "boolean", "required": false },
        { "name": "image_urls", "description": { "en": "Public reference image URLs for image-to-image (optional, up to 3). Accepts a string array, JSON string, or comma-separated string." }, "type": "array", "required": false },
        { "name": "image_paths", "description": { "en": "Local reference image paths for image-to-image (optional; converted to data URIs, up to 3)" }, "type": "array", "required": false },
        { "name": "file_name", "description": { "en": "Custom output file name (without path or extension)" }, "type": "string", "required": false },
        { "name": "api_base_url", "description": { "en": "DashScope API base URL (optional; falls back to env DASHSCOPE_API_BASE_URL or https://dashscope.aliyuncs.com)" }, "type": "string", "required": false },
        { "name": "poll_interval_ms", "description": { "en": "Polling interval (milliseconds), default 2000" }, "type": "number", "required": false },
        { "name": "max_wait_time_ms", "description": { "en": "Max wait time (milliseconds), default 10 minutes" }, "type": "number", "required": false }
      ]
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const qwenDraw = (function () {
    const HTTP_TIMEOUT_MS = 600000;
    const client = OkHttp.newBuilder()
        .connectTimeout(HTTP_TIMEOUT_MS)
        .readTimeout(HTTP_TIMEOUT_MS)
        .writeTimeout(HTTP_TIMEOUT_MS)
        .build();

    const DEFAULT_API_BASE_URL = "https://dashscope.aliyuncs.com";
    const DEFAULT_MODEL = "qwen-image-plus";
    const DEFAULT_EDIT_MODEL = "qwen-image-edit-plus";
    const MAX_IMAGE_REFERENCES = 3;

    const DRAW_ROOT_DIR = getPluginConfigDir("draw");
    const STORAGE_DIR = `${DRAW_ROOT_DIR}/qwen_draw`;
    const DRAWS_DIR = `${STORAGE_DIR}/draws`;

    const POLL_INTERVAL_MS = 2000;
    const MAX_WAIT_TIME_MS = 600000;

    function isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === "object" && value !== null;
    }

    function getErrorMessage(error: unknown): string {
        if (error instanceof Error) return error.message;
        return String(error);
    }

    function getErrorStack(error: unknown): string | undefined {
        if (error instanceof Error) return error.stack;
        return undefined;
    }

    function normalizePositiveInt(value: unknown, fallback: number): number {
        if (value === undefined || value === null) return fallback;
        const n = typeof value === "number" ? value : parseInt(String(value), 10);
        if (!Number.isFinite(n) || n <= 0) return fallback;
        return Math.floor(n);
    }

    function joinUrl(baseUrl: string, path: string): string {
        const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
        const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
        return `${normalizedBase}${normalizedPath}`;
    }

    function getApiKey(): string {
        const apiKey = getEnv("DASHSCOPE_API_KEY");
        if (!apiKey) {
            throw new Error("DASHSCOPE_API_KEY is not set; configure the DashScope API key in the environment.");
        }
        return apiKey;
    }

    function getApiBaseUrl(customBaseUrl?: string | null): string {
        const fromParam = (customBaseUrl || "").trim();
        if (fromParam) return fromParam;

        const fromEnv = (getEnv("DASHSCOPE_API_BASE_URL") || "").trim();
        if (fromEnv) return fromEnv;

        return DEFAULT_API_BASE_URL;
    }

    function getTextToImageEndpoint(baseUrl: string): string {
        const trimmed = baseUrl.trim();
        if (!trimmed) return joinUrl(DEFAULT_API_BASE_URL, "api/v1/services/aigc/text2image/image-synthesis");

        if (trimmed.includes("/api/v1/services/aigc/text2image/image-synthesis")) return trimmed;
        if (trimmed.includes("/api/v1/services/aigc/multimodal-generation/generation")) {
            return trimmed.replace(
                "/api/v1/services/aigc/multimodal-generation/generation",
                "/api/v1/services/aigc/text2image/image-synthesis"
            );
        }

        if (trimmed.endsWith("/api/v1")) return joinUrl(trimmed, "services/aigc/text2image/image-synthesis");
        if (trimmed.endsWith("/api/v1/")) return joinUrl(trimmed, "services/aigc/text2image/image-synthesis");

        return joinUrl(trimmed, "api/v1/services/aigc/text2image/image-synthesis");
    }

    function getImageEditEndpoint(baseUrl: string): string {
        const trimmed = baseUrl.trim();
        if (!trimmed) return joinUrl(DEFAULT_API_BASE_URL, "api/v1/services/aigc/multimodal-generation/generation");

        if (trimmed.includes("/api/v1/services/aigc/multimodal-generation/generation")) return trimmed;
        if (trimmed.includes("/api/v1/services/aigc/text2image/image-synthesis")) {
            return trimmed.replace(
                "/api/v1/services/aigc/text2image/image-synthesis",
                "/api/v1/services/aigc/multimodal-generation/generation"
            );
        }

        if (trimmed.endsWith("/api/v1")) return joinUrl(trimmed, "services/aigc/multimodal-generation/generation");
        if (trimmed.endsWith("/api/v1/")) return joinUrl(trimmed, "services/aigc/multimodal-generation/generation");

        return joinUrl(trimmed, "api/v1/services/aigc/multimodal-generation/generation");
    }

    function getTaskEndpoint(baseUrl: string, taskId: string): string {
        const trimmed = baseUrl.trim();
        const safeBase = trimmed || DEFAULT_API_BASE_URL;
        if (safeBase.includes("/api/v1/tasks/")) {
            const idx = safeBase.indexOf("/api/v1/tasks/");
            return safeBase.substring(0, idx) + `/api/v1/tasks/${taskId}`;
        }
        if (safeBase.endsWith("/api/v1")) return joinUrl(safeBase, `tasks/${taskId}`);
        if (safeBase.endsWith("/api/v1/")) return joinUrl(safeBase, `tasks/${taskId}`);
        return joinUrl(safeBase, `api/v1/tasks/${taskId}`);
    }

    function sanitizeFileName(name: string): string {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_").trim();
        if (!safe) return `qwen_draw_${Date.now()}`;
        return safe.substring(0, 80);
    }

    function buildFileName(prompt: string, customName?: string | null): string {
        if (customName && customName.trim().length > 0) {
            return sanitizeFileName(customName);
        }
        const shortPrompt = prompt.length > 40 ? `${prompt.substring(0, 40)}...` : prompt;
        const base = sanitizeFileName(shortPrompt || "image");
        const timestamp = Date.now();
        return `${base}_${timestamp}`;
    }

    function normalizeSize(size?: string | null): string | undefined {
        const raw = String(size || "").trim();
        if (!raw) return undefined;

        const cleaned = raw.replace(/×/g, "*").replace(/x/gi, "*").replace(/\s+/g, "");
        if (!/^\d+\*\d+$/.test(cleaned)) return undefined;
        return cleaned;
    }

    function parseStringList(value: unknown, fieldName: string): string[] {
        if (value === undefined || value === null || value === "") {
            return [];
        }
        if (Array.isArray(value)) {
            return value.map(item => String(item || "").trim()).filter(item => item.length > 0);
        }
        if (typeof value === "string") {
            const trimmed = value.trim();
            if (!trimmed) return [];
            try {
                const parsed = JSON.parse(trimmed) as unknown;
                if (Array.isArray(parsed)) {
                    return parsed.map(item => String(item || "").trim()).filter(item => item.length > 0);
                }
            } catch {
                // ignore and try comma-separated parsing
            }
            return trimmed.split(",").map(item => item.trim()).filter(item => item.length > 0);
        }
        throw new Error(`${fieldName} must be an array of strings, a JSON string, or a comma-separated string.`);
    }

    function isProbablyUrl(value: string): boolean {
        return /^https?:\/\//i.test(String(value || "").trim());
    }

    function guessMimeTypeFromPath(filePath: string): string {
        const lower = String(filePath || "").toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        return "image/png";
    }

    async function readLocalImageAsDataUrl(filePath: string): Promise<string> {
        const trimmedPath = String(filePath || "").trim();
        if (!trimmedPath) {
            throw new Error("image_path must not be empty.");
        }
        const existsResult = await Tools.Files.exists(trimmedPath);
        if (!existsResult.exists) {
            throw new Error(`Reference image not found: ${trimmedPath}`);
        }
        const binaryResult = await Tools.Files.readBinary(trimmedPath);
        const base64Content = binaryResult && (binaryResult as any).contentBase64
            ? String((binaryResult as any).contentBase64).trim()
            : "";
        if (!base64Content) {
            throw new Error(`Failed to read the local image: ${trimmedPath}`);
        }
        return `data:${guessMimeTypeFromPath(trimmedPath)};base64,${base64Content}`;
    }

    async function resolveImageReferences(imageUrls: unknown, imagePaths: unknown): Promise<string[]> {
        const resolvedUrls = parseStringList(imageUrls, "image_urls");
        const resolvedPaths = parseStringList(imagePaths, "image_paths");
        for (const url of resolvedUrls) {
            if (!isProbablyUrl(url) && !url.toLowerCase().startsWith("data:image/")) {
                throw new Error(`image_urls contains an invalid link: ${url}`);
            }
        }
        for (const filePath of resolvedPaths) {
            resolvedUrls.push(await readLocalImageAsDataUrl(filePath));
        }
        if (resolvedUrls.length > MAX_IMAGE_REFERENCES) {
            throw new Error(`Image-to-image accepts at most ${MAX_IMAGE_REFERENCES} reference images.`);
        }
        return resolvedUrls;
    }

    function guessExtensionFromUrl(url: string): string {
        const match = url.match(/\.(png|jpg|jpeg|webp|gif)(?:\?|#|$)/i);
        if (match && match[1]) return match[1].toLowerCase();
        return "png";
    }

    async function ensureDirectories(): Promise<void> {
        const dirs = [DRAW_ROOT_DIR, STORAGE_DIR, DRAWS_DIR];
        for (const dir of dirs) {
            try {
                const result = await Tools.Files.mkdir(dir);
                if (!result.successful) {
                    console.warn(`Failed to create the directory (it may already exist): ${dir} -> ${result.details}`);
                }
            } catch (e: unknown) {
                console.warn(`Error while creating the directory: ${dir} -> ${getErrorMessage(e)}`);
            }
        }
    }

    function extractImmediateImageUrl(parsed: unknown): string {
        const output = isRecord(parsed) && isRecord(parsed["output"]) ? (parsed["output"] as Record<string, unknown>) : null;
        if (!output) return "";
        const results = output["results"];
        const firstResult = Array.isArray(results) && results.length > 0 ? results[0] : null;
        if (isRecord(firstResult)) {
            const url = firstResult["url"];
            if ((typeof url === "string" || typeof url === "number") && String(url).trim()) {
                return String(url).trim();
            }
        }
        const choices = output["choices"];
        const firstChoice = Array.isArray(choices) && choices.length > 0 ? choices[0] : null;
        const message = isRecord(firstChoice) && isRecord(firstChoice["message"]) ? firstChoice["message"] as Record<string, unknown> : null;
        const content = message ? message["content"] : null;
        if (Array.isArray(content)) {
            for (const item of content) {
                if (!isRecord(item)) continue;
                const image = item["image"];
                if (typeof image === "string" && image.trim()) return image.trim();
                const url = item["url"] || item["image_url"];
                if (typeof url === "string" && url.trim()) return url.trim();
            }
        }
        return "";
    }

    async function createTask(params: {
        prompt: string;
        model?: string;
        size?: string;
        n?: number;
        negative_prompt?: string;
        prompt_extend?: boolean;
        watermark?: boolean;
        api_base_url?: string;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
    }): Promise<{ task_id: string; image_url: string; effective_model: string; reference_count: number }> {
        const apiKey = getApiKey();
        const apiBaseUrl = getApiBaseUrl(params.api_base_url);
        const references = await resolveImageReferences(params.image_urls, params.image_paths);
        const isEdit = references.length > 0;
        const endpoint = isEdit ? getImageEditEndpoint(apiBaseUrl) : getTextToImageEndpoint(apiBaseUrl);

        const modelFromParam = (params.model || "").trim();
        const modelFromEnv = (getEnv(isEdit ? "QWEN_IMAGE_EDIT_MODEL" : "QWEN_IMAGE_MODEL") || "").trim();
        const effectiveModel = modelFromParam || modelFromEnv || (isEdit ? DEFAULT_EDIT_MODEL : DEFAULT_MODEL);

        const parameters: Record<string, unknown> = {
            n: typeof params.n === "number" && Number.isFinite(params.n) && params.n > 0 ? Math.floor(params.n) : 1,
            prompt_extend: params.prompt_extend === undefined ? true : !!params.prompt_extend,
            watermark: params.watermark === undefined ? false : !!params.watermark
        };

        const normalizedSize = normalizeSize(params.size);
        if (normalizedSize) {
            parameters.size = normalizedSize;
        }

        const negativePrompt = (params.negative_prompt || "").trim();
        if (negativePrompt) {
            parameters.negative_prompt = negativePrompt;
        }

        const content: Array<Record<string, string>> = [];
        for (const image of references) {
            content.push({ image });
        }
        content.push({ text: params.prompt });

        const body: Record<string, unknown> = isEdit
            ? {
                model: effectiveModel,
                input: {
                    messages: [
                        {
                            role: "user",
                            content
                        }
                    ]
                },
                parameters
            }
            : {
                model: effectiveModel,
                input: {
                    prompt: params.prompt
                },
                parameters
            };

        const headers = {
            "accept": "application/json",
            "content-type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
            "X-DashScope-Async": "enable"
        };

        const request = client
            .newRequest()
            .url(endpoint)
            .method("POST")
            .headers(headers)
            .body(JSON.stringify(body), "json");

        const response = await request.build().execute();

        if (!response.isSuccessful()) {
            throw new Error(`DashScope task creation failed: ${response.statusCode} - ${response.content}`);
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(response.content) as unknown;
        } catch (e: unknown) {
            throw new Error(`Failed to parse the DashScope task creation response: ${getErrorMessage(e)}`);
        }

        const output = isRecord(parsed) && isRecord(parsed["output"]) ? (parsed["output"] as Record<string, unknown>) : null;
        const taskId = output && typeof output["task_id"] === "string" ? (output["task_id"] as string) : "";
        const immediateUrl = extractImmediateImageUrl(parsed);
        if (!taskId && !immediateUrl) {
            throw new Error(`No output.task_id or image URL in the DashScope response: ${response.content}`);
        }

        return {
            task_id: taskId,
            image_url: immediateUrl,
            effective_model: effectiveModel,
            reference_count: references.length
        };
    }

    async function pollTask(params: {
        task_id: string;
        api_base_url?: string;
        poll_interval_ms?: number;
        max_wait_time_ms?: number;
    }): Promise<{ image_url: string; task_status: string }> {
        const apiKey = getApiKey();
        const apiBaseUrl = getApiBaseUrl(params.api_base_url);

        const pollIntervalMs = normalizePositiveInt(params.poll_interval_ms, POLL_INTERVAL_MS);
        const maxWaitTimeMs = normalizePositiveInt(params.max_wait_time_ms, MAX_WAIT_TIME_MS);

        const startTime = Date.now();
        let attempts = 0;

        while (Date.now() - startTime < maxWaitTimeMs) {
            attempts++;

            const endpoint = getTaskEndpoint(apiBaseUrl, params.task_id);
            const headers = {
                "accept": "application/json",
                "Authorization": `Bearer ${apiKey}`
            };

            const request = client
                .newRequest()
                .url(endpoint)
                .method("GET")
                .headers(headers);

            const response = await request.build().execute();

            if (!response.isSuccessful()) {
                throw new Error(`DashScope task query failed: ${response.statusCode} - ${response.content}`);
            }

            let parsed: unknown;
            try {
                parsed = JSON.parse(response.content) as unknown;
            } catch (e: unknown) {
                throw new Error(`Failed to parse the DashScope task query response: ${getErrorMessage(e)}`);
            }

            const output = isRecord(parsed) && isRecord(parsed["output"]) ? (parsed["output"] as Record<string, unknown>) : null;
            const taskStatus = output && typeof output["task_status"] === "string" ? String(output["task_status"]) : "";

            if (taskStatus === "SUCCEEDED") {
                const results = output ? output["results"] : null;
                const first = Array.isArray(results) && results.length > 0 ? results[0] : null;
                const url = isRecord(first) ? first["url"] : undefined;
                if ((typeof url !== "string" && typeof url !== "number") || String(url).trim().length === 0) {
                    throw new Error(`The task finished but no image URL was found: ${response.content}`);
                }
                return { image_url: String(url), task_status: taskStatus };
            }

            if (taskStatus === "FAILED") {
                throw new Error(`Task failed: ${response.content}`);
            }

            if (attempts % 5 === 0) {
                console.log(`Task status: ${taskStatus || "UNKNOWN"}, still waiting...`);
            }

            await Tools.System.sleep(pollIntervalMs);
        }

        throw new Error(`Task timed out after more than ${Math.ceil(maxWaitTimeMs / 60000)} minutes`);
    }

    async function draw_image(params: {
        prompt: string;
        model?: string;
        size?: string;
        n?: number;
        negative_prompt?: string;
        prompt_extend?: boolean;
        watermark?: boolean;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
        file_name?: string;
        api_base_url?: string;
        poll_interval_ms?: number;
        max_wait_time_ms?: number;
    }) {
        if (!params || !params.prompt || params.prompt.trim().length === 0) {
            throw new Error("prompt must not be empty.");
        }

        const prompt = params.prompt.trim();

        await ensureDirectories();

        const createResult = await createTask({
            prompt,
            model: params.model,
            size: params.size,
            n: params.n,
            negative_prompt: params.negative_prompt,
            prompt_extend: params.prompt_extend,
            watermark: params.watermark,
            api_base_url: params.api_base_url,
            image_urls: params.image_urls,
            image_paths: params.image_paths
        });

        const pollResult = createResult.image_url
            ? { image_url: createResult.image_url, task_status: "SUCCEEDED" }
            : await pollTask({
                task_id: createResult.task_id,
                api_base_url: params.api_base_url,
                poll_interval_ms: params.poll_interval_ms,
                max_wait_time_ms: params.max_wait_time_ms
            });

        const ext = guessExtensionFromUrl(pollResult.image_url);
        const baseName = buildFileName(prompt, params.file_name);
        const filePath = `${DRAWS_DIR}/${baseName}.${ext}`;

        const downloadResult = await Tools.Files.download(pollResult.image_url, filePath);
        if (!downloadResult.successful) {
            throw new Error(`Image download failed: ${downloadResult.details}`);
        }

        const fileUri = `file://${filePath}`;
        const markdown = `![AI generated image](${fileUri})`;

        const hintLines: string[] = [];
        hintLines.push(`The image was generated and saved locally in ${DRAWS_DIR}.`);
        if (createResult.reference_count > 0) {
            hintLines.push(`${createResult.reference_count} reference images were used.`);
        }
        hintLines.push(`Local path: ${filePath}`);
        hintLines.push("");
        hintLines.push("In your next reply, output exactly this Markdown line to display the image:");
        hintLines.push("");
        hintLines.push(markdown);

        return {
            file_path: filePath,
            file_uri: fileUri,
            markdown,
            prompt,
            model: createResult.effective_model,
            task_id: createResult.task_id || null,
            task_status: pollResult.task_status,
            image_url: pollResult.image_url,
            reference_count: createResult.reference_count,
            hint: hintLines.join("\n")
        };
    }

    async function draw_image_wrapper(params: {
        prompt: string;
        model?: string;
        size?: string;
        n?: number;
        negative_prompt?: string;
        prompt_extend?: boolean;
        watermark?: boolean;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
        file_name?: string;
        api_base_url?: string;
        poll_interval_ms?: number;
        max_wait_time_ms?: number;
    }) {
        try {
            const result = await draw_image(params);
            complete({
                success: true,
                message: `Image generated and saved to ${DRAWS_DIR}; the Markdown image hint is returned.`,
                data: result
            });
        } catch (error: unknown) {
            console.error("draw_image failed:", error);
            complete({
                success: false,
                message: `Image generation failed: ${getErrorMessage(error)}`,
                error_stack: getErrorStack(error)
            });
        }
    }

    return {
        draw_image: draw_image_wrapper
    };
})();

exports.draw_image = qwenDraw.draw_image;
