/* METADATA
{
  "name": "spacexai_draw",
  "display_name": {
    "en": "SpaceXAI Images and Video"
  },
  "description": {
    "en": "Generate images and videos with the SpaceXAI APIs and save them locally. Images support text-to-image and image-to-image via public reference URLs or local file paths (local files are sent as data URIs, no image host required)."
  },
  "env": [
    {
      "name": "XAI_API_KEY",
      "description": {
        "en": "SpaceXAI API key (required)"
      },
      "required": true
    },
    {
      "name": "XAI_API_BASE_URL",
      "description": {
        "en": "SpaceXAI API base URL (optional; default https://api.x.ai/v1)"
      },
      "required": false
    },
    {
      "name": "XAI_IMAGE_MODEL",
      "description": {
        "en": "Default image model (optional; used when model is omitted, default grok-imagine-image-2.0)"
      },
      "required": false
    },
    {
      "name": "XAI_VIDEO_MODEL",
      "description": {
        "en": "Default video model (optional; used when model is omitted, default grok-imagine-video)"
      },
      "required": false
    }
  ],
  "category": "Draw",
  "tools": [
    {
      "name": "draw_image",
      "description": {
        "en": "Generate or edit an image with the SpaceXAI image API. Text-to-image when no reference is given; image-to-image when image_urls or image_paths are provided (up to 5). Local files are sent as data URIs. Saves locally and returns a Markdown image reference."
      },
      "parameters": [
        { "name": "prompt", "description": { "en": "Multiline prompt for image generation or editing (Chinese or English)" }, "type": "string", "required": true },
        { "name": "model", "description": { "en": "SpaceXAI image model name; falls back to XAI_IMAGE_MODEL, then grok-imagine-image-2.0" }, "type": "string", "required": false },
        { "name": "aspect_ratio", "description": { "en": "Canvas aspect ratio, e.g. 9:16 or 2:3; controls shape, not detail (optional)" }, "type": "string", "required": false },
        { "name": "resolution", "description": { "en": "Output resolution tier: 1k, 2k, or 4k; controls pixel detail without changing aspect ratio (optional)" }, "type": "string", "required": false },
        { "name": "quality", "description": { "en": "Generation quality: low, medium, or auto; affects quality, latency, and cost, not dimensions (optional)" }, "type": "string", "required": false },
        { "name": "image_urls", "description": { "en": "Public reference image URLs for image-to-image (optional). Accepts a string array, JSON string, or comma-separated string. Up to 5 images." }, "type": "array", "required": false },
        { "name": "image_paths", "description": { "en": "Local reference image paths for image-to-image (optional; converted to data URIs, no image host required). Accepts a string array, JSON string, or comma-separated string. Up to 5 images." }, "type": "array", "required": false },
        { "name": "file_name", "description": { "en": "Custom output file name (without path or extension)" }, "type": "string", "required": false }
      ]
    },
    {
      "name": "draw_video",
      "description": {
        "en": "Generate a video with the SpaceXAI video API. Supports text-to-video, image-to-video, and video editing. Polls until completion, downloads locally, and returns local video link hints."
      },
      "parameters": [
        { "name": "prompt", "description": { "en": "Multiline video prompt" }, "type": "string", "required": true },
        { "name": "model", "description": { "en": "Video model; falls back to XAI_VIDEO_MODEL, then grok-imagine-video" }, "type": "string", "required": false },
        { "name": "aspect_ratio", "description": { "en": "Output aspect ratio. Supported: 1:1, 16:9, 9:16, 4:3, 3:4, 3:2, 2:3. Defaults to 16:9; not supported for video editing." }, "type": "string", "required": false },
        { "name": "resolution", "description": { "en": "Output resolution, only 480p or 720p. Defaults to 480p; not supported for video editing." }, "type": "string", "required": false },
        { "name": "duration", "description": { "en": "Output duration from 1 to 15 seconds. Defaults to 5; not supported for video editing." }, "type": "number", "required": false },
        { "name": "image_url", "description": { "en": "Input image URL for image-to-video (optional)" }, "type": "string", "required": false },
        { "name": "image_path", "description": { "en": "Local input image path for image-to-video (optional; converted to a data URL)" }, "type": "string", "required": false },
        { "name": "video_url", "description": { "en": "Input video URL for video editing (optional)" }, "type": "string", "required": false },
        { "name": "file_name", "description": { "en": "Custom output file name (without path or extension)" }, "type": "string", "required": false },
        { "name": "poll_interval_ms", "description": { "en": "Polling interval in milliseconds, default 5000" }, "type": "number", "required": false },
        { "name": "max_wait_time_ms", "description": { "en": "Maximum wait time in milliseconds, default 600000" }, "type": "number", "required": false }
      ]
    }
  ]
}*/
/// <reference path="./types/index.d.ts" />

const spacexaiDraw = (function () {
    const HTTP_TIMEOUT_MS = 600000;
    const client = OkHttp.newBuilder()
        .connectTimeout(HTTP_TIMEOUT_MS)
        .readTimeout(HTTP_TIMEOUT_MS)
        .writeTimeout(HTTP_TIMEOUT_MS)
        .build();

    const DEFAULT_IMAGE_MODEL = "grok-imagine-image-2.0";
    const DEFAULT_VIDEO_MODEL = "grok-imagine-video";
    const DEFAULT_POLL_INTERVAL_MS = 5000;
    const DEFAULT_MAX_WAIT_TIME_MS = 600000;
    const DEFAULT_VIDEO_ASPECT_RATIO = "16:9";
    const DEFAULT_VIDEO_RESOLUTION = "480p";
    const DEFAULT_VIDEO_DURATION = 5;
    const IMAGE_RESOLUTIONS = ["1k", "2k", "4k"];
    const VIDEO_ASPECT_RATIOS = ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"];
    const VIDEO_RESOLUTIONS = ["480p", "720p"];
    const MIN_VIDEO_DURATION = 1;
    const MAX_VIDEO_DURATION = 15;

    const DEFAULT_BASE_URL = "https://api.x.ai/v1";

    const DRAW_ROOT_DIR = getPluginConfigDir("draw");
    const STORAGE_DIR = `${DRAW_ROOT_DIR}/spacexai_draw`;
    const DRAWS_DIR = `${STORAGE_DIR}/draws`;
    const VIDEOS_DIR = `${STORAGE_DIR}/videos`;
    type JsonMap = Record<string, any>;
    const MAX_IMAGE_REFERENCES = 5;
    type ImageParams = {
        prompt: string;
        model?: string;
        aspect_ratio?: string;
        resolution?: string;
        quality?: string;
        image_urls?: string[] | string;
        image_paths?: string[] | string;
        file_name?: string;
    };
    type ImagePayloadResult = {
        response_format: "url" | "b64_json";
        image_url: string;
        b64_json: string;
        mime_type: string;
        source_field: string;
    };
    type VideoParams = {
        prompt: string;
        model?: string;
        aspect_ratio?: string;
        resolution?: string;
        duration?: number | string;
        image_url?: string;
        image_path?: string;
        video_url?: string;
        file_name?: string;
        poll_interval_ms?: number | string;
        max_wait_time_ms?: number | string;
    };

    function getErrorMessage(error: unknown): string {
        if (error instanceof Error) return error.message;
        return String(error);
    }

    function getErrorStack(error: unknown): string | undefined {
        if (error instanceof Error) return error.stack;
        return undefined;
    }

    function isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === "object" && value !== null && !Array.isArray(value);
    }

    function getApiKey(): string {
        const apiKey = getEnv("XAI_API_KEY");
        if (!apiKey) {
            throw new Error("XAI_API_KEY is not set; configure the SpaceXAI API key in the environment.");
        }
        return apiKey;
    }

    function getBaseUrl(): string {
        const base = String(getEnv("XAI_API_BASE_URL") || getEnv("XAI_BASE_URL") || "").trim();
        return (base || DEFAULT_BASE_URL).replace(/\/+$/, "");
    }

    function getImageApiEndpoint(): string {
        return `${getBaseUrl()}/images/generations`;
    }

    function getImageEditApiEndpoint(): string {
        return `${getBaseUrl()}/images/edits`;
    }

    function getVideoGenerationEndpoint(): string {
        return `${getBaseUrl()}/videos/generations`;
    }

    function getVideoQueryEndpoint(requestId: string): string {
        return `${getBaseUrl()}/videos/${encodeURIComponent(requestId)}`;
    }

    function getDefaultImageModel(): string {
        const fromEnv = String(getEnv("XAI_IMAGE_MODEL") || "").trim();
        return fromEnv || DEFAULT_IMAGE_MODEL;
    }

    function getDefaultVideoModel(): string {
        const fromEnv = String(getEnv("XAI_VIDEO_MODEL") || "").trim();
        return fromEnv || DEFAULT_VIDEO_MODEL;
    }

    function sanitizeFileName(name: string, fallbackPrefix: string): string {
        const safe = String(name || "").replace(/[\\/:*?"<>|]/g, "_").trim();
        if (!safe) {
            return `${fallbackPrefix}_${Date.now()}`;
        }
        return safe.substring(0, 80);
    }

    function buildFileName(prompt: string, customName: string | null | undefined, fallbackPrefix: string): string {
        if (customName && customName.trim().length > 0) {
            return sanitizeFileName(customName, fallbackPrefix);
        }
        const shortPrompt = prompt.length > 40 ? `${prompt.substring(0, 40)}...` : prompt;
        const base = sanitizeFileName(shortPrompt || fallbackPrefix, fallbackPrefix);
        return `${base}_${Date.now()}`;
    }

    function guessExtensionFromUrl(url: string, fallback: string): string {
        const match = String(url || "").match(/\.(png|jpg|jpeg|webp|gif|mp4|mov|webm|mkv)(?:\?|#|$)/i);
        if (match && match[1]) {
            return match[1].toLowerCase();
        }
        return fallback;
    }

    function guessMimeTypeFromPath(path: string): string {
        const normalized = String(path || "").trim().toLowerCase();
        if (normalized.endsWith(".png")) return "image/png";
        if (normalized.endsWith(".webp")) return "image/webp";
        if (normalized.endsWith(".gif")) return "image/gif";
        if (normalized.endsWith(".jpg") || normalized.endsWith(".jpeg")) return "image/jpeg";
        return "application/octet-stream";
    }

    function isProbablyUrl(value: string): boolean {
        return /^https?:\/\//i.test(String(value || "").trim());
    }

    function normalizePositiveInteger(value: unknown, fallback: number): number {
        if (value === undefined || value === null || value === "") return fallback;
        const parsed = typeof value === "number" ? value : parseInt(String(value), 10);
        if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
        return Math.floor(parsed);
    }

    function normalizeImageResolution(value: unknown): string {
        const raw = String(value || "").trim().toLowerCase();
        if (!raw) return "";
        if (!IMAGE_RESOLUTIONS.includes(raw)) {
            throw new Error(`Image resolution must be one of ${IMAGE_RESOLUTIONS.join(", ")}.`);
        }
        return raw;
    }

    function normalizeVideoAspectRatio(value: unknown): string {
        const raw = String(value || "").trim();
        if (!raw) return DEFAULT_VIDEO_ASPECT_RATIO;
        if (!VIDEO_ASPECT_RATIOS.includes(raw)) {
            throw new Error(`aspect_ratio must be one of ${VIDEO_ASPECT_RATIOS.join(", or ")}.`);
        }
        return raw;
    }

    function normalizeVideoResolution(value: unknown): string {
        const raw = String(value || "").trim().toLowerCase();
        if (!raw) return DEFAULT_VIDEO_RESOLUTION;
        if (!VIDEO_RESOLUTIONS.includes(raw)) {
            throw new Error(`resolution must be one of ${VIDEO_RESOLUTIONS.join(", or ")}.`);
        }
        return raw;
    }

    function normalizeVideoDuration(value: unknown): number {
        if (value === undefined || value === null || value === "") return DEFAULT_VIDEO_DURATION;
        const parsed = typeof value === "number" ? value : parseInt(String(value), 10);
        if (!Number.isFinite(parsed)) {
            throw new Error("duration must be a number.");
        }
        const normalized = Math.floor(parsed);
        if (normalized < MIN_VIDEO_DURATION || normalized > MAX_VIDEO_DURATION) {
            throw new Error(`duration must be between ${MIN_VIDEO_DURATION} and ${MAX_VIDEO_DURATION} seconds.`);
        }
        return normalized;
    }

    async function ensureDirectories(): Promise<void> {
        const dirs = [DRAW_ROOT_DIR, STORAGE_DIR, DRAWS_DIR, VIDEOS_DIR];
        for (const dir of dirs) {
            try {
                const result = await Tools.Files.mkdir(dir);
                if (!result.successful) {
                    console.warn(`Failed to create the directory (it may already exist): ${dir} -> ${result.details}`);
                }
            } catch (error) {
                console.warn(`Error while creating the directory: ${dir} -> ${getErrorMessage(error)}`);
            }
        }
    }

    async function parseJsonResponse(response: { content: string }, label: string): Promise<JsonMap> {
        try {
            const parsed = JSON.parse(response.content) as unknown;
            if (!isRecord(parsed)) {
                throw new Error("The response is not an object");
            }
            return parsed as JsonMap;
        } catch (error) {
            throw new Error(`Failed to parse the ${label} response: ${getErrorMessage(error)}`);
        }
    }

    function extractApiErrorMessage(payload: JsonMap): string {
        const directError = payload.error;
        if (typeof directError === "string" && directError.trim()) {
            return directError.trim();
        }
        if (isRecord(directError)) {
            if (typeof directError.message === "string" && directError.message.trim()) {
                return directError.message.trim();
            }
            if (typeof directError.code === "string" && directError.code.trim()) {
                return directError.code.trim();
            }
        }
        return "";
    }
    function parseImageDataUrl(value: string): { base64: string; mime_type: string } | null {
        const raw = String(value || "").trim();
        if (!raw.toLowerCase().startsWith("data:")) return null;
        const commaIndex = raw.indexOf(",");
        if (commaIndex < 0) return null;
        const header = raw.substring(5, commaIndex);
        if (!/(?:^|;)base64(?:;|$)/i.test(header)) return null;
        const base64 = raw.substring(commaIndex + 1).replace(/\s+/g, "");
        if (!base64) return null;
        const mimeType = String(header.split(";")[0] || "image/png").trim().toLowerCase();
        return {
            base64,
            mime_type: mimeType || "image/png"
        };
    }
    function isLikelyBase64(value: string): boolean {
        const normalized = String(value || "").replace(/\s+/g, "");
        return normalized.length >= 16
            && normalized.length % 4 !== 1
            && /^[A-Za-z0-9+/]*={0,2}$/.test(normalized);
    }
    function normalizeImageValue(
        value: unknown,
        sourceField: string,
        allowRawBase64: boolean,
        mimeType = ""
    ): ImagePayloadResult | null {
        if (typeof value !== "string") return null;
        const raw = value.trim();
        if (!raw) return null;
        const dataUrl = parseImageDataUrl(raw);
        if (dataUrl) {
            return {
                response_format: "b64_json",
                image_url: "",
                b64_json: dataUrl.base64,
                mime_type: dataUrl.mime_type,
                source_field: sourceField
            };
        }
        if (isProbablyUrl(raw)) {
            return {
                response_format: "url",
                image_url: raw,
                b64_json: "",
                mime_type: "",
                source_field: sourceField
            };
        }
        if (allowRawBase64 && isLikelyBase64(raw)) {
            return {
                response_format: "b64_json",
                image_url: "",
                b64_json: raw.replace(/\s+/g, ""),
                mime_type: String(mimeType || "image/png").trim().toLowerCase(),
                source_field: sourceField
            };
        }
        return null;
    }
    function extractImageFromRecord(record: JsonMap, sourcePrefix: string): ImagePayloadResult | null {
        const mimeType = typeof record.mime_type === "string"
            ? record.mime_type
            : (typeof record.content_type === "string" ? record.content_type : "");
        for (const field of ["url", "image_url"]) {
            const result = normalizeImageValue(record[field], `${sourcePrefix}.${field}`, false, mimeType);
            if (result) return result;
        }
        for (const field of ["b64_json", "base64"]) {
            const result = normalizeImageValue(record[field], `${sourcePrefix}.${field}`, true, mimeType);
            if (result) return result;
        }
        return null;
    }
    function extractImagePayload(payload: JsonMap): ImagePayloadResult | null {
        for (const arrayField of ["data", "images"]) {
            const values = Array.isArray(payload[arrayField]) ? payload[arrayField] : [];
            if (values.length === 0) continue;
            const first = values[0];
            const result = isRecord(first)
                ? extractImageFromRecord(first as JsonMap, `${arrayField}[0]`)
                : normalizeImageValue(first, `${arrayField}[0]`, true);
            if (result) return result;
        }
        return extractImageFromRecord(payload, "top_level");
    }
    function summarizeObjectKeys(value: unknown): string {
        if (!isRecord(value)) return "none";
        const keys = Object.keys(value).sort().slice(0, 20);
        return keys.length > 0 ? keys.join(",") : "empty";
    }
    function summarizeFirstArrayItem(payload: JsonMap, field: string): string {
        const values = Array.isArray(payload[field]) ? payload[field] : [];
        if (values.length === 0) return "none";
        const first = values[0];
        if (isRecord(first)) return `keys=[${summarizeObjectKeys(first)}]`;
        return typeof first;
    }
    function extractEndpointHost(endpoint: string): string {
        const match = String(endpoint || "").match(/^https?:\/\/([^/?#]+)/i);
        return match && match[1] ? match[1].replace(/^.*@/, "") : "unknown";
    }
    function sanitizeDiagnosticText(value: string): string {
        return String(value || "")
            .replace(/bearer\s+[^\s,;]+/ig, "Bearer [redacted]")
            .replace(/(api[_ -]?key|authorization|token)\s*[:=]\s*[^\s,;]+/ig, "$1=[redacted]")
            .substring(0, 240);
    }
    function buildImageResponseDiagnostic(payload: JsonMap, statusCode: number, endpoint: string): string {
        const apiError = sanitizeDiagnosticText(extractApiErrorMessage(payload));
        const parts = [
            `HTTP ${statusCode}`,
            `endpoint_host=${extractEndpointHost(endpoint)}`,
            `top_level_keys=[${summarizeObjectKeys(payload)}]`,
            `data[0]=${summarizeFirstArrayItem(payload, "data")}`,
            `images[0]=${summarizeFirstArrayItem(payload, "images")}`
        ];
        if (apiError) parts.push(`api_error=${apiError}`);
        return parts.join("; ");
    }
    function guessImageExtension(mimeType: string, base64: string): string {
        const normalizedMime = String(mimeType || "").trim().toLowerCase();
        if (normalizedMime === "image/jpeg" || normalizedMime === "image/jpg") return "jpg";
        if (normalizedMime === "image/webp") return "webp";
        if (normalizedMime === "image/gif") return "gif";
        if (normalizedMime === "image/png") return "png";
        const prefix = String(base64 || "").substring(0, 16);
        if (prefix.startsWith("/9j/")) return "jpg";
        if (prefix.startsWith("UklGR")) return "webp";
        if (prefix.startsWith("R0lGOD")) return "gif";
        return "png";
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

    function buildImageReference(url: string): JsonMap {
        return {
            url,
            type: "image_url"
        };
    }

    async function readLocalImageAsDataUrl(filePath: string): Promise<string> {
        const trimmedPath = String(filePath || "").trim();
        if (!trimmedPath) {
            throw new Error("image_path must not be empty.");
        }

        const existsResult = await Tools.Files.exists(trimmedPath);
        if (!existsResult.exists) {
            throw new Error(`Local image not found: ${trimmedPath}`);
        }

        const binaryResult = await Tools.Files.readBinary(trimmedPath);
        const base64Content = binaryResult && binaryResult.contentBase64
            ? String(binaryResult.contentBase64).trim()
            : "";
        if (!base64Content) {
            throw new Error(`Failed to read the local image: ${trimmedPath}`);
        }

        return `data:${guessMimeTypeFromPath(trimmedPath)};base64,${base64Content}`;
    }

    async function resolveImageReferences(
        imageUrls: unknown,
        imagePaths: unknown
    ): Promise<string[]> {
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

    async function resolveVideoInputs(
        imageUrl: string | undefined,
        imagePath: string | undefined,
        videoUrl: string | undefined
    ): Promise<{ image?: string; video_url?: string; input_type: string }> {
        const trimmedImageUrl = String(imageUrl || "").trim();
        const trimmedImagePath = String(imagePath || "").trim();
        const trimmedVideoUrl = String(videoUrl || "").trim();

        const imageInputCount = (trimmedImageUrl ? 1 : 0) + (trimmedImagePath ? 1 : 0);
        if (imageInputCount > 1) {
            throw new Error("Pass either image_url or image_path, not both.");
        }
        if (trimmedVideoUrl && imageInputCount > 0) {
            throw new Error("Video generation takes one input source at a time: text, image or video. Do not pass image_* together with video_url.");
        }

        if (trimmedImageUrl) {
            if (!isProbablyUrl(trimmedImageUrl)) {
                throw new Error("image_url must be an http or https link.");
            }
            return {
                image: trimmedImageUrl,
                input_type: "image_url"
            };
        }

        if (trimmedImagePath) {
            return {
                image: await readLocalImageAsDataUrl(trimmedImagePath),
                input_type: "image_path"
            };
        }

        if (trimmedVideoUrl) {
            if (!isProbablyUrl(trimmedVideoUrl)) {
                throw new Error("video_url must be an http or https link.");
            }
            return {
                video_url: trimmedVideoUrl,
                input_type: "video_url"
            };
        }

        return {
            input_type: "text"
        };
    }

    async function callXaiImageApi(params: ImageParams): Promise<ImagePayloadResult & { effective_model: string; reference_count: number }> {
        const apiKey = getApiKey();
        const modelFromParam = String(params.model || "").trim();
        const effectiveModel = modelFromParam || getDefaultImageModel();
        const references = await resolveImageReferences(params.image_urls, params.image_paths);
        const body: JsonMap = {
            model: effectiveModel,
            prompt: params.prompt
        };
        for (const field of ["aspect_ratio", "quality"] as const) {
            const value = String(params[field] || "").trim();
            if (value) body[field] = value;
        }
        const resolution = normalizeImageResolution(params.resolution);
        if (resolution) body.resolution = resolution;
        if (references.length === 1) {
            body.image = buildImageReference(references[0]);
        } else if (references.length > 1) {
            body.image_urls = references;
        }
        const endpoint = references.length > 0 ? getImageEditApiEndpoint() : getImageApiEndpoint();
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
            let failurePayload: JsonMap = {};
            try {
                const parsedFailure = JSON.parse(response.content) as unknown;
                if (isRecord(parsedFailure)) failurePayload = parsedFailure as JsonMap;
            } catch (_) {
                // Keep diagnostics structural when an upstream returns non-JSON content.
            }
            const diagnostic = buildImageResponseDiagnostic(failurePayload, response.statusCode, endpoint);
            throw new Error(`The xAI image API call failed. ${diagnostic}`);
        }

        const parsed = await parseJsonResponse(response, "xAI image generation");
        const imageResult = extractImagePayload(parsed);
        if (!imageResult) {
            const diagnostic = buildImageResponseDiagnostic(parsed, response.statusCode, endpoint);
            throw new Error(`No image data in the xAI response; check the model and parameters. ${diagnostic}`);
        }
        return {
            ...imageResult,
            effective_model: effectiveModel,
            reference_count: references.length
        };
    }

    async function createVideoTask(params: VideoParams & { image?: string; video_url?: string }) {
        const apiKey = getApiKey();
        const modelFromParam = String(params.model || "").trim();
        const effectiveModel = modelFromParam || getDefaultVideoModel();

        const body: JsonMap = {
            model: effectiveModel,
            prompt: String(params.prompt || "").trim()
        };

        const isVideoEdit = Boolean(params.video_url);
        if (!isVideoEdit) {
            body.aspect_ratio = normalizeVideoAspectRatio(params.aspect_ratio);
            body.resolution = normalizeVideoResolution(params.resolution);
            body.duration = normalizeVideoDuration(params.duration);
        }

        if (params.image) {
            body.image = {
                url: params.image
            };
        }
        if (params.video_url) {
            body.video_url = params.video_url;
        }

        const request = client
            .newRequest()
            .url(getVideoGenerationEndpoint())
            .method("POST")
            .headers({
                "accept": "application/json",
                "content-type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            })
            .body(JSON.stringify(body), "json");

        const response = await request.build().execute();
        if (!response.isSuccessful()) {
            throw new Error(`xAI video task creation failed: ${response.statusCode} - ${response.content}`);
        }

        const parsed = await parseJsonResponse(response, "xAI video creation");
        const requestId = typeof parsed.request_id === "string" ? parsed.request_id.trim() : "";
        const status = typeof parsed.status === "string" ? parsed.status.trim() : "";

        if (!requestId) {
            throw new Error(`No request_id in the xAI creation response: ${response.content}`);
        }

        return {
            request_id: requestId,
            status,
            effective_model: effectiveModel,
            aspect_ratio: typeof body.aspect_ratio === "string" ? body.aspect_ratio : null,
            resolution: typeof body.resolution === "string" ? body.resolution : null,
            duration: typeof body.duration === "number" ? body.duration : null
        };
    }

    async function queryVideoTaskStatus(requestId: string): Promise<{
        status: string;
        video_url: string;
        content_type: string;
        expires_at: string;
        duration: number | null;
        respect_moderation: string;
        error_message: string;
    }> {
        const apiKey = getApiKey();
        const endpoint = getVideoQueryEndpoint(requestId);
        const request = client
            .newRequest()
            .url(endpoint)
            .method("GET")
            .headers({
                "accept": "application/json",
                "Authorization": `Bearer ${apiKey}`
            });

        const response = await request.build().execute();
        if (!response.isSuccessful()) {
            throw new Error(`xAI video query failed: ${response.statusCode} - ${response.content}`);
        }

        const parsed = await parseJsonResponse(response, "xAI video query");
        const status = typeof parsed.status === "string" ? parsed.status.trim() : "";
        const video = isRecord(parsed.video) ? parsed.video as JsonMap : null;
        const videoUrl = video && typeof video.url === "string" ? video.url.trim() : "";
        const contentType = video && typeof video.content_type === "string" ? video.content_type.trim() : "";
        const expiresAt = video && typeof video.expires_at === "string" ? video.expires_at.trim() : "";
        const duration = video && typeof video.duration === "number" ? video.duration : null;
        const respectModeration = video && typeof video.respect_moderation === "string"
            ? video.respect_moderation.trim()
            : "";
        const errorMessage = extractApiErrorMessage(parsed);

        return {
            status,
            video_url: videoUrl,
            content_type: contentType,
            expires_at: expiresAt,
            duration,
            respect_moderation: respectModeration,
            error_message: errorMessage
        };
    }

    function normalizeVideoTaskStatus(status: string): "processing" | "completed" | "failed" {
        const normalized = String(status || "").trim().toLowerCase();
        if (normalized === "done") return "completed";
        if (normalized === "expired") return "failed";
        return "processing";
    }

    async function draw_image(params: ImageParams) {
        if (!params || !params.prompt || params.prompt.trim().length === 0) {
            throw new Error("prompt must not be empty.");
        }
        const prompt = params.prompt.trim();
        await ensureDirectories();
        const apiResult = await callXaiImageApi({
            prompt,
            model: params.model,
            aspect_ratio: params.aspect_ratio,
            resolution: params.resolution,
            quality: params.quality,
            image_urls: params.image_urls,
            image_paths: params.image_paths
        });
        const ext = apiResult.response_format === "url"
            ? guessExtensionFromUrl(apiResult.image_url, "png")
            : guessImageExtension(apiResult.mime_type, apiResult.b64_json);
        const baseName = buildFileName(prompt, params.file_name, "spacexai_draw");
        const filePath = `${DRAWS_DIR}/${baseName}.${ext}`;
        if (apiResult.response_format === "url") {
            const downloadResult = await Tools.Files.download(apiResult.image_url, filePath);
            if (!downloadResult.successful) {
                throw new Error(`Image download failed: ${downloadResult.details}`);
            }
        } else {
            const writeResult = await Tools.Files.writeBinary(filePath, apiResult.b64_json);
            if (!writeResult.successful) {
                throw new Error(`Failed to save the base64 image: ${writeResult.details}`);
            }
        }
        const fileUri = `file://${filePath}`;
        const markdown = `![AI generated image](${fileUri})`;
        const hintLines: string[] = [];
        hintLines.push(`The image was generated and saved locally in ${DRAWS_DIR}.`);
        if (apiResult.reference_count > 0) {
            hintLines.push(`${apiResult.reference_count} reference images were used.`);
        }
        hintLines.push(`Local path: ${filePath}`);
        hintLines.push("");
        hintLines.push("In your next reply, output exactly this Markdown line to display the image:");
        hintLines.push("");
        hintLines.push(markdown);

        return {
            prompt,
            model: apiResult.effective_model,
            response_format: apiResult.response_format,
            response_source: apiResult.source_field,
            remote_image_url: apiResult.image_url || null,
            reference_count: apiResult.reference_count,
            file_path: filePath,
            file_uri: fileUri,
            markdown,
            hint: hintLines.join("\n")
        };
    }

    async function draw_video(params: VideoParams) {
        const prompt = String(params && params.prompt ? params.prompt : "").trim();
        if (!prompt) {
            throw new Error("prompt must not be empty.");
        }

        await ensureDirectories();

        const resolvedInputs = await resolveVideoInputs(params.image_url, params.image_path, params.video_url);
        const createdTask = await createVideoTask({
            ...params,
            prompt,
            image: resolvedInputs.image,
            video_url: resolvedInputs.video_url
        });

        const pollIntervalMs = normalizePositiveInteger(params.poll_interval_ms, DEFAULT_POLL_INTERVAL_MS);
        const maxWaitTimeMs = normalizePositiveInteger(params.max_wait_time_ms, DEFAULT_MAX_WAIT_TIME_MS);
        const deadline = Date.now() + maxWaitTimeMs;

        let latestStatus = createdTask.status;
        let latestErrorMessage = "";
        let remoteVideoUrl = "";
        let remoteContentType = "";
        let expiresAt = "";
        let remoteDuration = createdTask.duration;
        let remoteRespectModeration = "";

        while (Date.now() <= deadline) {
            const statusResult = await queryVideoTaskStatus(createdTask.request_id);
            latestStatus = statusResult.status;
            latestErrorMessage = statusResult.error_message;
            remoteContentType = statusResult.content_type;
            expiresAt = statusResult.expires_at;
            remoteDuration = statusResult.duration;
            remoteRespectModeration = statusResult.respect_moderation;

            const normalizedStatus = normalizeVideoTaskStatus(statusResult.status);
            if (normalizedStatus === "completed") {
                remoteVideoUrl = statusResult.video_url;
                if (!remoteVideoUrl) {
                    throw new Error("The video task finished, but the response has no video.url.");
                }
                break;
            }

            if (normalizedStatus === "failed") {
                throw new Error(`Video generation failed or expired: ${latestErrorMessage || latestStatus || "the API did not report a reason"}`);
            }

            await Tools.System.sleep(pollIntervalMs);
        }

        if (!remoteVideoUrl) {
            throw new Error(
                `Video generation timed out, last status ${latestStatus || "unknown"}${latestErrorMessage ? ` - reason: ${latestErrorMessage}` : ""}`
            );
        }

        const extension = guessExtensionFromUrl(remoteVideoUrl, "mp4");
        const baseName = buildFileName(prompt, params.file_name, "spacexai_video");
        const filePath = `${VIDEOS_DIR}/${baseName}.${extension}`;
        const downloadResult = await Tools.Files.download(remoteVideoUrl, filePath);
        if (!downloadResult.successful) {
            throw new Error(`Video download failed: ${downloadResult.details}`);
        }

        const fileUri = `file://${filePath}`;
        const markdownLink = `[Open the generated video](${fileUri})`;
        const htmlVideo = `<video controls src="${fileUri}"></video>`;

        const hintLines: string[] = [];
        hintLines.push(`The video was generated and saved locally in ${VIDEOS_DIR}.`);
        hintLines.push(`Local path: ${filePath}`);
        hintLines.push("");
        hintLines.push("To show the video in a later reply, prefer this local link:");
        hintLines.push(markdownLink);
        hintLines.push("");
        hintLines.push("If the current renderer supports the HTML video tag, this also works:");
        hintLines.push(htmlVideo);

        return {
            prompt,
            model: createdTask.effective_model,
            request_id: createdTask.request_id,
            status: latestStatus,
            input_type: resolvedInputs.input_type,
            aspect_ratio: createdTask.aspect_ratio,
            resolution: createdTask.resolution,
            duration: remoteDuration,
            remote_video_url: remoteVideoUrl,
            remote_content_type: remoteContentType,
            remote_expires_at: expiresAt,
            remote_respect_moderation: remoteRespectModeration,
            file_path: filePath,
            file_uri: fileUri,
            markdown_link: markdownLink,
            html_video: htmlVideo,
            hint: hintLines.join("\n")
        };
    }

    async function draw_image_wrapper(params: ImageParams) {
        try {
            const result = await draw_image(params);
            complete({
                success: true,
                message: "SpaceXAI image generated and saved locally.",
                data: result
            });
        } catch (error) {
            console.error("draw_image failed:", error);
            complete({
                success: false,
                message: `SpaceXAI image generation failed: ${getErrorMessage(error)}`,
                error_stack: getErrorStack(error)
            });
        }
    }

    async function draw_video_wrapper(params: VideoParams) {
        try {
            const result = await draw_video((params || {}) as VideoParams);
            complete({
                success: true,
                message: "SpaceXAI video generated and downloaded locally.",
                data: result
            });
        } catch (error) {
            console.error("draw_video failed:", error);
            complete({
                success: false,
                message: `SpaceXAI video generation failed: ${getErrorMessage(error)}`,
                error_stack: getErrorStack(error)
            });
        }
    }

    return {
        draw_image: draw_image_wrapper,
        draw_video: draw_video_wrapper
    };
})();

exports.draw_image = spacexaiDraw.draw_image;
exports.draw_video = spacexaiDraw.draw_video;
