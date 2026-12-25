/* METADATA
{
  "name": "zhipu_draw",
  "display_name": {
    "en": "Zhipu Draw"
  },
  "description": {
    "en": "Generate images via Zhipu AI image generation API from a prompt (the official cloud API currently supports text-to-image only, not image-to-image). Saves to /sdcard/Download/Vexia/plugins/draw/zhipu_draw/draws/ and returns a Markdown image reference."
  },
  "env": [
    {
      "name": "ZHIPU_API_KEY",
      "description": {
        "en": "Zhipu API key (required)"
      },
      "required": true
    },
    {
      "name": "ZHIPU_IMAGE_MODEL",
      "description": {
        "en": "Default image model (optional; used when draw_image doesn't pass model)"
      },
      "required": false
    }
  ],
  "category": "Draw",
  "tools": [
    {
      "name": "draw_image",
      "description": {
        "en": "Generate an image via Zhipu AI image generation API using a prompt (text-to-image only; the official cloud API does not currently accept reference images). Saves locally and returns a Markdown image reference."
      },
      "parameters": [
        { "name": "prompt", "description": { "en": "Prompt for image generation (Chinese or English)" }, "type": "string", "required": true },
        { "name": "size", "description": { "en": "Image size, e.g. '1024x1024' or '1280x1280' (optional, default 1024x1024)" }, "type": "string", "required": false },
        { "name": "file_name", "description": { "en": "Custom output file name (without path or extension)" }, "type": "string", "required": false },
        { "name": "model", "description": { "en": "Model name (optional; falls back to env ZHIPU_IMAGE_MODEL)" }, "type": "string", "required": false }
      ]
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const zhipuDraw = (function () {
    const HTTP_TIMEOUT_MS = 600000;
    const client = OkHttp.newBuilder()
        .connectTimeout(HTTP_TIMEOUT_MS)
        .readTimeout(HTTP_TIMEOUT_MS)
        .writeTimeout(HTTP_TIMEOUT_MS)
        .build();

    const API_BASE_URL = "https://open.bigmodel.cn/api/paas/v4/images/generations";
    const DRAW_ROOT_DIR = getPluginConfigDir("draw");
    const STORAGE_DIR = `${DRAW_ROOT_DIR}/zhipu_draw`;
    const DRAWS_DIR = `${STORAGE_DIR}/draws`;

    interface DrawImageParams {
        prompt: string;
        size?: string;
        file_name?: string;
        model?: string;
    }

    interface ZhipuImageApiResult {
        url: string;
        model?: string;
    }

    interface DrawImageResult {
        file_path: string;
        file_uri: string;
        markdown: string;
        prompt: string;
        hint: string;
    }

    function getErrorMessage(error: unknown): string {
        if (error instanceof Error) return error.message;
        return String(error);
    }

    function getErrorStack(error: unknown): string | undefined {
        if (error instanceof Error) return error.stack;
        return undefined;
    }

    function getApiKey(): string {
        const apiKey = getEnv("ZHIPU_API_KEY");
        if (!apiKey) {
            throw new Error("ZHIPU_API_KEY is not set; configure the Zhipu API key in the environment.");
        }
        return apiKey;
    }

    function sanitizeFileName(name: string): string {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_").trim();
        if (!safe) {
            return `zhipu_draw_${Date.now()}`;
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

    async function callZhipuImageAPI(params: {
        prompt: string;
        size?: string;
        model?: string;
    }): Promise<ZhipuImageApiResult> {
        const apiKey = getApiKey();
        const modelFromParam = (params.model || "").trim();
        const modelFromEnv = (getEnv("ZHIPU_IMAGE_MODEL") || "").trim();
        const effectiveModel = modelFromParam || modelFromEnv || "glm-image";

        const body = {
            model: effectiveModel,
            prompt: params.prompt,
            size: params.size || "1024x1024"
        };

        const headers = {
            "accept": "application/json",
            "content-type": "application/json",
            "Authorization": `Bearer ${apiKey}`
        };

        const request = client
            .newRequest()
            .url(API_BASE_URL)
            .method("POST")
            .headers(headers)
            .body(JSON.stringify(body), "json");

        const response = await request.build().execute();

        if (!response.isSuccessful()) {
            throw new Error(`The Zhipu image API call failed: ${response.statusCode} - ${response.content}`);
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(response.content) as unknown;
        } catch (e: unknown) {
            throw new Error(`Failed to parse the Zhipu response: ${getErrorMessage(e)}`);
        }

        const first = (parsed as any)?.data?.[0];
        if (!first || !first.url) {
            throw new Error("No usable image data in the Zhipu response; check the format the API returns");
        }

        const result: ZhipuImageApiResult = {
            url: String(first.url),
            model: first.model ? String(first.model) : undefined
        };

        if (!result.model) {
            result.model = effectiveModel;
        }

        return result;
    }

    async function draw_image(params: DrawImageParams): Promise<DrawImageResult> {
        if (!params || !params.prompt || params.prompt.trim().length === 0) {
            throw new Error("prompt must not be empty.");
        }

        const prompt = params.prompt.trim();
        const size = params.size || "1024x1024";
        const model = params.model;

        await ensureDirectories();

        const apiResult = await callZhipuImageAPI({ prompt, size, model });

        if (!apiResult.url || !apiResult.url.trim()) {
            throw new Error("The API response contains no image URL");
        }

        const baseName = buildFileName(prompt, params.file_name);
        const filePath = `${DRAWS_DIR}/${baseName}.png`;

        const downloadResult = await Tools.Files.download(apiResult.url, filePath);
        if (!downloadResult.successful) {
            throw new Error(`Image download failed: ${downloadResult.details}`);
        }

        const fileUri = `file://${filePath}`;
        const markdown = `![AI generated image](${fileUri})`;

        const hintLines: string[] = [];
        hintLines.push(`The image was generated and saved locally in ${DRAWS_DIR}.`);
        hintLines.push(`Local path: ${filePath}`);
        hintLines.push(`Prompt: ${prompt}`);
        hintLines.push(`Model: ${apiResult.model || "glm-image"}`);
        hintLines.push("");
        hintLines.push("In your next reply, output exactly this Markdown line to display the image:");
        hintLines.push("");
        hintLines.push(markdown);

        return {
            file_path: filePath,
            file_uri: fileUri,
            markdown,
            prompt,
            hint: hintLines.join("\n")
        };
    }

    async function draw_image_wrapper(params: DrawImageParams) {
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

exports.draw_image = zhipuDraw.draw_image;
