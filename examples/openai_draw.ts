/* METADATA
{
  "name": "openai_draw",

  "display_name": {
      "en": "OpenAI Draw"
  },
  "description": {
    "en": "Generate or edit images with an OpenAI-compatible API, including animated GIFs with GPT Image 2.6. Accepts public URLs and local reference images. Saves original image or animation bytes to /sdcard/Download/Vexia/plugins/draw/openai_draw/draws/ and returns a Markdown image reference."
  },
  "category": "Draw",
  "env": [
    {
      "name": "OPENAI_API_KEY",
      "description": {
        "en": "OpenAI API key (required)"
      },
      "required": true
    },
    {
      "name": "OPENAI_API_BASE_URL",
      "description": {
        "en": "OpenAI API base URL (optional; defaults to https://api.openai.com)"
      },
      "required": false
    },
    {
      "name": "OPENAI_IMAGE_MODEL",
      "description": {
        "en": "Default image model (optional; used when draw_image does not pass model). GPT Image 2.6: gpt-image-2.6-sunburst / gpt-image-2.6-flare. GIF output requires animation access for the selected model."
      },
      "required": false
    }
  ],
  "tools": [
    {
      "name": "draw_image",
      "description": {
        "en": "Generate or edit images. Use gpt-image-2.6-sunburst / gpt-image-2.6-flare with output_format=gif for animated loops; describe the motion and loop in the prompt. Supply reference images with image_urls / image_paths. Saves locally and returns Markdown."
      },
      "parameters": [
        { "name": "prompt", "description": { "en": "Prompt for image generation or editing (Chinese or English)" }, "type": "string", "required": true },
        { "name": "model", "description": { "en": "Model name (optional; falls back to env OPENAI_IMAGE_MODEL, then default)" }, "type": "string", "required": false },
        { "name": "size", "description": { "en": "Image or GIF frame size, e.g. 1024x1024 or auto. For GIF, auto is recommended; custom dimensions must be multiples of 16 and fit the model pixel budget." }, "type": "string", "required": false },
        { "name": "quality", "description": { "en": "Image quality (optional; omitted means the API default). GPT Image supports low / medium / high / auto; the gpt-image-2.5 series also supports xhigh / max" }, "type": "string", "required": false },
        { "name": "background", "description": { "en": "Background (optional): auto / opaque / transparent. transparent requires model support and png / webp output." }, "type": "string", "required": false },
        { "name": "output_format", "description": { "en": "Output format: png / jpeg / webp / gif; default png. Use gif with GPT Image 2.6 for animation. The saved extension matches the format." }, "type": "string", "required": false },
        { "name": "frame_count", "description": { "en": "GIF only: integer from 2 to 16; the API defaults to 9 frames when omitted." }, "type": "number", "required": false },
        { "name": "frame_duration_ms", "description": { "en": "GIF only: integer milliseconds per frame, at least 20; recommended 20–2000. The API defaults to 200 and encodes delays rounded to 10 ms." }, "type": "number", "required": false },
        { "name": "complexity", "description": { "en": "GPT Image 2.6 planning complexity: low / medium / high, independent of rendering quality. Omit to use the model default." }, "type": "string", "required": false },
        { "name": "image_urls", "description": { "en": "Public reference image URLs for image-to-image (optional). Accepts a string array, JSON string, or comma-separated string." }, "type": "array", "required": false },
        { "name": "image_paths", "description": { "en": "Local reference image paths for image-to-image (optional; uploaded as multipart, no image host required). Accepts a string array, JSON string, or comma-separated string." }, "type": "array", "required": false },
        { "name": "file_name", "description": { "en": "Custom output file name (without path or extension)" }, "type": "string", "required": false },
        { "name": "api_base_url", "description": { "en": "OpenAI API base URL (optional; falls back to env OPENAI_API_BASE_URL or https://api.openai.com)" }, "type": "string", "required": false }
      ]
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const openaiDraw = (function () {
    const HTTP_TIMEOUT_MS = 600000;
    const client = OkHttp.newBuilder()
        .connectTimeout(HTTP_TIMEOUT_MS)
        .readTimeout(HTTP_TIMEOUT_MS)
        .writeTimeout(HTTP_TIMEOUT_MS)
        .build();
    const DEFAULT_API_BASE_URL = "https://api.openai.com";
    const DEFAULT_MODEL = "gpt-image-1";

    const DRAW_ROOT_DIR = getPluginConfigDir("draw");
    const STORAGE_DIR = `${DRAW_ROOT_DIR}/openai_draw`;
    const DRAWS_DIR = `${STORAGE_DIR}/draws`;

    function getApiKey(): string {
        const apiKey = getEnv("OPENAI_API_KEY");
        if (!apiKey) {
            throw new Error("OPENAI_API_KEY is not set; configure the OpenAI API key in the environment.");
        }
        return apiKey;
    }

    function joinUrl(baseUrl: string, path: string): string {
        const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
        const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
        return `${normalizedBase}${normalizedPath}`;
    }

    function getApiBaseUrl(customBaseUrl?: string | null): string {
        const fromParam = (customBaseUrl || "").trim();
        if (fromParam) return fromParam;

        const fromEnv = (getEnv("OPENAI_API_BASE_URL") || "").trim();
        if (fromEnv) return fromEnv;

        return DEFAULT_API_BASE_URL;
    }

    function getImageEndpoint(baseUrl: string, kind: "generations" | "edits" = "generations"): string {
        const trimmed = baseUrl.trim();
        const path = kind === "edits" ? "images/edits" : "images/generations";
        if (!trimmed) return joinUrl(DEFAULT_API_BASE_URL, `v1/${path}`);

        if (trimmed.includes(`/v1/${path}`)) return trimmed;
        if (trimmed.includes("/v1/images/generations") && kind === "edits") {
            return trimmed.replace("/v1/images/generations", "/v1/images/edits");
        }
        if (trimmed.includes("/v1/images/edits") && kind === "generations") {
            return trimmed.replace("/v1/images/edits", "/v1/images/generations");
        }

        if (trimmed.endsWith("/v1")) return joinUrl(trimmed, path);
        if (trimmed.endsWith("/v1/")) return joinUrl(trimmed, path);

        return joinUrl(trimmed, `v1/${path}`);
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
        return "application/octet-stream";
    }

    function fileNameFromPath(filePath: string, fallbackIndex: number): string {
        const normalized = String(filePath || "").replace(/\\/g, "/");
        const name = normalized.split("/").pop() || "";
        return name || `reference_${fallbackIndex}.png`;
    }

    function sanitizeFileName(name: string): string {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_").trim();
        if (!safe) {
            return `openai_draw_${Date.now()}`;
        }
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

    async function ensureDirectories() {
        const dirs = [DRAW_ROOT_DIR, STORAGE_DIR, DRAWS_DIR];
        for (const dir of dirs) {
            try {
                const result = await Tools.Files.mkdir(dir);
                if (!result.successful) {
                    console.warn(`Failed to create the directory (it may already exist): ${dir} -> ${result.details}`);
                }
            } catch (e: any) {
                console.warn(`Error while creating the directory: ${dir} -> ${e?.message || e}`);
            }
        }
    }

    function normalizeBase64(base64: string): string {
        const raw = base64.trim();
        if (!raw) return raw;

        // Some providers may return: data:image/png;base64,xxxx
        const prefixIndex = raw.indexOf("base64,");
        if (raw.startsWith("data:") && prefixIndex >= 0) {
            return raw.substring(prefixIndex + "base64,".length).trim();
        }

        return raw;
    }

    function putOptionalField(target: Record<string, string>, key: string, value?: string) {
        const trimmed = (value ?? "").trim();
        if (trimmed) {
            target[key] = trimmed;
        }
    }

    type ImageOutputFormat = "png" | "jpeg" | "webp" | "gif";

    type ImageOutputOptions = {
        output_format?: ImageOutputFormat;
        frame_count?: number;
        frame_duration_ms?: number;
        complexity?: "low" | "medium" | "high";
    };

    function validateOutputOptions(params: ImageOutputOptions, size?: string, background?: string): ImageOutputFormat {
        const format = params.output_format ?? "png";
        if (!["png", "jpeg", "webp", "gif"].includes(format)) {
            throw new Error("output_format must be png, jpeg, webp or gif.");
        }
        if (params.complexity !== undefined && !["low", "medium", "high"].includes(params.complexity)) {
            throw new Error("complexity must be low, medium or high.");
        }
        if (format !== "gif" && (params.frame_count !== undefined || params.frame_duration_ms !== undefined)) {
            throw new Error("frame_count and frame_duration_ms only apply to output_format=gif.");
        }
        if (params.frame_count !== undefined &&
            (!Number.isInteger(params.frame_count) || params.frame_count < 2 || params.frame_count > 16)) {
            throw new Error("frame_count must be an integer between 2 and 16.");
        }
        if (params.frame_duration_ms !== undefined &&
            (!Number.isSafeInteger(params.frame_duration_ms) || params.frame_duration_ms < 20)) {
            throw new Error("frame_duration_ms must be an integer of at least 20 milliseconds.");
        }
        if (background?.trim() === "transparent" && format !== "png" && format !== "webp") {
            throw new Error("A transparent background needs png or webp output.");
        }
        const requestedSize = size?.trim();
        if (format === "gif" && requestedSize && requestedSize !== "auto") {
            const dimensions = /^(\d+)x(\d+)$/.exec(requestedSize);
            if (!dimensions || dimensions.slice(1).some(value => {
                const edge = Number(value);
                return !Number.isSafeInteger(edge) || edge <= 0 || edge % 16 !== 0;
            })) {
                throw new Error("GIF size must be auto, or WIDTHxHEIGHT with both sides positive multiples of 16.");
            }
        }
        return format;
    }

    type OpenAIImageResponse = {
        output_format?: ImageOutputFormat;
        data?: Array<{ b64_json?: string; url?: string; revised_prompt?: string }>;
    };

    type OpenAIImageApiResult = {
        b64_json: string;
        revised_prompt?: string;
        effective_model: string;
        reference_count: number;
        output_format: ImageOutputFormat;
    };

    async function parseOpenAIImageResponse(content: string, effectiveModel: string, referenceCount: number, outputFormat: ImageOutputFormat): Promise<OpenAIImageApiResult> {
        let parsed: OpenAIImageResponse;
        try {
            parsed = JSON.parse(content);
        } catch (error) {
            console.error("Failed to parse the OpenAI image response:", error);
            throw new Error("Failed to parse the OpenAI response; check the format the API returns.");
        }

        const item = parsed?.data?.[0];
        if (!item) {
            throw new Error("No data[0] in the OpenAI response; check the format the API returns.");
        }
        if (parsed.output_format !== undefined && parsed.output_format !== outputFormat) {
            throw new Error(`The API returned ${parsed.output_format} but ${outputFormat} was requested.`);
        }

        if (typeof item.b64_json === "string" && item.b64_json.trim().length > 0) {
            return {
                b64_json: item.b64_json,
                revised_prompt: item.revised_prompt,
                effective_model: effectiveModel,
                reference_count: referenceCount,
                output_format: outputFormat
            };
        }

        if (typeof item.url === "string" && item.url.trim().length > 0) {
            const tmpName = `openai_tmp_${Date.now()}`;
            const tmpPath = `${DRAWS_DIR}/${tmpName}.${outputFormat}`;
            const downloadResult = await Tools.Files.download(item.url, tmpPath);
            if (!downloadResult.successful) {
                throw new Error(`Image download failed: ${downloadResult.details}`);
            }

            const readBinary = await Tools.Files.readBinary(tmpPath);
            const contentBase64 = readBinary.contentBase64;
            if (contentBase64.trim().length === 0) {
                throw new Error("Failed to read the downloaded image: contentBase64 is empty");
            }

            try {
                await Tools.Files.deleteFile(tmpPath);
            } catch (error) {
                console.error(`Failed to clean up the temporary OpenAI download: ${tmpPath}`, error);
            }

            return {
                b64_json: contentBase64,
                revised_prompt: item.revised_prompt,
                effective_model: effectiveModel,
                reference_count: referenceCount,
                output_format: outputFormat
            };
        }

        throw new Error("The OpenAI response has neither b64_json nor url; check the model, the parameters and endpoint compatibility.");
    }

    async function callOpenAIImageApi(params: {
        prompt: string;
        model?: string;
        size?: string;
        quality?: string;
        background?: string;
        api_base_url?: string;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
    } & ImageOutputOptions): Promise<OpenAIImageApiResult> {
        const outputFormat = validateOutputOptions(params, params.size, params.background);
        const apiKey = getApiKey();
        const apiBaseUrl = getApiBaseUrl(params.api_base_url);
        const imageUrls = parseStringList(params.image_urls, "image_urls");
        const imagePaths = parseStringList(params.image_paths, "image_paths");
        const modelFromParam = (params.model || "").trim();
        const modelFromEnv = (getEnv("OPENAI_IMAGE_MODEL") || "").trim();
        const effectiveModel = modelFromParam || modelFromEnv || DEFAULT_MODEL;
        const referenceCount = imageUrls.length + imagePaths.length;
        const imageFields: Record<string, string> = {};
        putOptionalField(imageFields, "size", params.size);
        putOptionalField(imageFields, "quality", params.quality);
        putOptionalField(imageFields, "background", params.background);
        putOptionalField(imageFields, "output_format", params.output_format);
        putOptionalField(imageFields, "complexity", params.complexity);

        for (const url of imageUrls) {
            if (!isProbablyUrl(url)) {
                throw new Error(`image_urls contains an invalid link: ${url}`);
            }
        }
        for (const filePath of imagePaths) {
            const existsResult = await Tools.Files.exists(filePath);
            if (!existsResult.exists) {
                throw new Error(`Reference image not found: ${filePath}`);
            }
        }

        if (referenceCount > 0) {
            const endpoint = getImageEndpoint(apiBaseUrl, "edits");
            const headers: Record<string, string> = {
                "accept": "application/json",
                "Authorization": `Bearer ${apiKey}`
            };

            const tempFiles: string[] = [];
            try {
                const files: Array<{ field_name: string; file_path: string; content_type?: string; file_name?: string }> = [];
                // The OpenAI image edit endpoint only accepts multipart files; remote references must be downloaded and uploaded as image[].
                for (let index = 0; index < imageUrls.length; index += 1) {
                    const tempPath = `${DRAWS_DIR}/openai_ref_${Date.now()}_${index}.png`;
                    const downloadResult = await Tools.Files.download(imageUrls[index], tempPath);
                    if (!downloadResult.successful) {
                        throw new Error(`Reference image download failed: ${downloadResult.details}`);
                    }
                    tempFiles.push(tempPath);
                    files.push({
                        field_name: "image[]",
                        file_path: tempPath,
                        content_type: "image/png",
                        file_name: `reference_url_${index + 1}.png`
                    });
                }
                imagePaths.forEach((filePath, index) => {
                    files.push({
                        field_name: "image[]",
                        file_path: filePath,
                        content_type: guessMimeTypeFromPath(filePath),
                        file_name: fileNameFromPath(filePath, index + 1)
                    });
                });

                const formData: Record<string, string> = {
                    model: effectiveModel,
                    prompt: params.prompt,
                    ...imageFields
                };
                // Multipart fields must be text; the frame parameters in a JSON generation request stay numeric.
                if (params.frame_count !== undefined) formData.frame_count = params.frame_count.toString();
                if (params.frame_duration_ms !== undefined) formData.frame_duration_ms = params.frame_duration_ms.toString();
                const response = await Tools.Net.uploadFile({
                    url: endpoint,
                    method: "POST",
                    headers,
                    form_data: formData,
                    files
                });
                if (response.statusCode < 200 || response.statusCode >= 300) {
                    throw new Error(`The OpenAI image edit API call failed: ${response.statusCode} - ${response.content}`);
                }
                return parseOpenAIImageResponse(response.content, effectiveModel, referenceCount, outputFormat);
            } finally {
                for (const tempPath of tempFiles) {
                    try {
                        await Tools.Files.deleteFile(tempPath);
                    } catch (error: any) {
                        console.error(`Failed to clean up the temporary OpenAI reference: ${tempPath}`, error);
                    }
                }
            }
        }

        const endpoint = getImageEndpoint(apiBaseUrl, "generations");
        // response_format is not sent: the GPT Image family rejects it with 400 Unknown parameter,
        // and always returns b64_json; models that return a url are downloaded by parseOpenAIImageResponse.
        const body = {
            model: effectiveModel,
            prompt: params.prompt,
            ...imageFields,
            frame_count: params.frame_count,
            frame_duration_ms: params.frame_duration_ms
        };

        const request = client
            .newRequest()
            .url(endpoint)
            .method("POST")
            .headers({
                "accept": "application/json",
                "content-type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            })
            .body(JSON.stringify(body), "json");

        const response = await request.build().execute();

        if (!response.isSuccessful()) {
            throw new Error(`The OpenAI image API call failed: ${response.statusCode} - ${response.content}`);
        }

        return parseOpenAIImageResponse(response.content, effectiveModel, 0, outputFormat);
    }

    async function draw_image(params: {
        prompt: string;
        model?: string;
        size?: string;
        quality?: string;
        background?: string;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
        file_name?: string;
        api_base_url?: string;
    } & ImageOutputOptions) {
        if (!params || !params.prompt || params.prompt.trim().length === 0) {
            throw new Error("prompt must not be empty.");
        }

        const prompt = params.prompt.trim();

        await ensureDirectories();

        const apiResult = await callOpenAIImageApi({
            prompt,
            model: params.model,
            size: params.size,
            quality: params.quality,
            background: params.background,
            output_format: params.output_format,
            frame_count: params.frame_count,
            frame_duration_ms: params.frame_duration_ms,
            complexity: params.complexity,
            api_base_url: params.api_base_url,
            image_urls: params.image_urls,
            image_paths: params.image_paths
        });

        const baseName = buildFileName(prompt, params.file_name);
        const filePath = `${DRAWS_DIR}/${baseName}.${apiResult.output_format}`;
        const imageBase64 = normalizeBase64(apiResult.b64_json);
        // Keep the original GIF frames; never name a static proxy response .gif and claim an animation.
        if (apiResult.output_format === "gif" &&
            !imageBase64.startsWith("R0lGODdh") && !imageBase64.startsWith("R0lGODlh")) {
            throw new Error("A GIF animation was requested, but the API did not return a GIF file.");
        }

        const writeResult = await Tools.Files.writeBinary(filePath, imageBase64);
        if (!writeResult.successful) {
            throw new Error(`Failed to save the image: ${writeResult.details}`);
        }

        const fileUri = `file://${filePath}`;
        const mediaLabel = apiResult.output_format === "gif" ? "animation" : "image";
        const markdown = `![AI generated ${mediaLabel}](${fileUri})`;

        const hintLines: string[] = [];
        hintLines.push(`The ${mediaLabel} was generated and saved locally in ${DRAWS_DIR}.`);
        if (apiResult.reference_count > 0) {
            hintLines.push(`${apiResult.reference_count} reference images were used.`);
        }
        hintLines.push(`Local path: ${filePath}`);
        hintLines.push("");
        hintLines.push(`In your next reply, output exactly this Markdown line to display the ${mediaLabel}:`);
        hintLines.push("");
        hintLines.push(markdown);

        return {
            file_path: filePath,
            file_uri: fileUri,
            markdown,
            prompt,
            revised_prompt: apiResult.revised_prompt || null,
            model: apiResult.effective_model,
            reference_count: apiResult.reference_count,
            output_format: apiResult.output_format,
            hint: hintLines.join("\n")
        };
    }

    async function draw_image_wrapper(params: {
        prompt: string;
        model?: string;
        size?: string;
        quality?: string;
        background?: string;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
        file_name?: string;
        api_base_url?: string;
    } & ImageOutputOptions) {
        try {
            const result = await draw_image(params);
            complete({
                success: true,
                message: `Image generated and saved to ${DRAWS_DIR}; the Markdown image hint is returned.`,
                data: result
            });
        } catch (error: any) {
            console.error("draw_image failed:", error);
            complete({
                success: false,
                message: `Image generation failed: ${error?.message || error}`,
                error_stack: error?.stack
            });
        }
    }

    return {
        draw_image: draw_image_wrapper
    };
})();

exports.draw_image = openaiDraw.draw_image;
