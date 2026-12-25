/* METADATA
{
    "name": "beeimg_image_uploader_v2",

    "display_name": {
        "en": "Beeimg Image Uploader V2"
    },
    "description": {
        "en": "Upload a local image to BeeIMG (https://beeimg.com/) and return a public image URL. Useful for image-to-image workflows (make sure img2img is enabled)."
    },
    "env": [
        "BEEIMG_API_KEY"
    ],
    "category": "Media",
    "tools": [
        {
            "name": "upload_image",
            "description": {
                "en": "Upload a local image to BeeIMG via multipart upload and return the image URL."
            },
            "parameters": [
                { "name": "file_path", "description": { "en": "Absolute path of the image file to upload (recommended: full path starting with /sdcard/)." }, "type": "string", "required": true },
                { "name": "album_id", "description": { "en": "Album ID (optional)." }, "type": "string", "required": false },
                { "name": "privacy", "description": { "en": "Privacy setting: 'public' or 'private' (optional)." }, "type": "string", "required": false }
            ]
        }
    ]
}*/

const beeimgUploader = (function () {
    // API configuration
    const API_ENDPOINT = "https://beeimg.com/api/upload/file/json/";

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

    function getApiKey(): string {
        return getEnv("BEEIMG_API_KEY") || "";
    }

    function guessMimeTypeFromPath(filePath: string): string {
        const lower = filePath.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        return "application/octet-stream";
    }

    function safeJsonParseLoose(text: string): unknown {
        const trimmed = (text || "").trim();
        if (!trimmed) return null;
        try {
            return JSON.parse(trimmed) as unknown;
        } catch (e) {
            const start = trimmed.indexOf("{");
            const end = trimmed.lastIndexOf("}");
            if (start !== -1 && end !== -1 && end > start) {
                return JSON.parse(trimmed.substring(start, end + 1)) as unknown;
            }
            throw e;
        }
    }

    interface UploadImageParams {
        file_path: string;
        album_id?: string;
        privacy?: string;
    }

    interface UploadImageResult {
        url: string;
        thumbnail_url?: string;
        page_url?: string;
        details: string;
    }

    async function upload_image(params: UploadImageParams): Promise<UploadImageResult> {
        const file_path = params?.file_path;
        const album_id = params?.album_id;
        const privacy = params?.privacy;

        if (!file_path || String(file_path).trim().length === 0) {
            throw new Error("file_path must not be empty.");
        }

        // 1. Check that the file exists
        const fileExists = await Tools.Files.exists(file_path);
        if (!fileExists.exists) {
            throw new Error(`File not found: ${file_path} (try an absolute path starting with /sdcard/)`);
        }

        // 2. Build the arguments
        const apiKey = getApiKey();
        if (!apiKey) {
            throw new Error("BEEIMG_API_KEY is not set; configure the BeeIMG API key in the environment.");
        }

        const form_data: Record<string, string> = {
            apikey: apiKey
        };
        if (album_id) form_data.albumid = String(album_id);
        if (privacy) form_data.privacy = String(privacy);

        // 3. Start the multipart upload
        console.log("Uploading...");

        const resp = await Tools.Net.uploadFile({
            url: API_ENDPOINT,
            method: "POST",
            headers: {
                // Mimic a browser UA as closely as possible to reduce the chance of being filtered
                "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Mobile Safari/537.36"
            },
            form_data,
            files: [
                {
                    field_name: "file",
                    file_path: file_path,
                    content_type: guessMimeTypeFromPath(file_path)
                }
            ]
        });

        if (resp.statusCode < 200 || resp.statusCode >= 300) {
            throw new Error(`Upload request failed (HTTP ${resp.statusCode}). This can be a network problem or a blocked IP.\nResponse: ${resp.content}`);
        }

        const responseText = (resp.content || "").trim();
        if (!responseText) {
            throw new Error("Upload failed: the server returned an empty body. Check the connection or try without a VPN.");
        }

        let jsonResponse: unknown;
        try {
            jsonResponse = safeJsonParseLoose(responseText);
        } catch (e: unknown) {
            throw new Error(`Failed to parse the API response: the server did not return JSON.\n${responseText.substring(0, 200)}...`);
        }

        const files = isRecord(jsonResponse) && isRecord(jsonResponse["files"]) ? (jsonResponse["files"] as Record<string, unknown>) : null;
        const ok = !!files && (files["status"] === "Success" || files["code"] === "200" || files["code"] === 200);
        const url = files ? files["url"] : undefined;

        if (ok && (typeof url === "string" || typeof url === "number") && String(url).trim().length > 0) {
            return {
                url: String(url),
                thumbnail_url: files && files["thumbnail_url"] ? String(files["thumbnail_url"]) : undefined,
                page_url: files && files["view_url"] ? String(files["view_url"]) : undefined,
                details: `Uploaded! URL: ${String(url)}`
            };
        } else {
            const errMsg = files
                ? (files["status"] || files["message"] || JSON.stringify(files))
                : "unknown error";
            throw new Error(`BeeIMG API error: ${errMsg}`);
        }
    }

    async function wrap<TParams, TResult>(func: (params: TParams) => Promise<TResult>, params: TParams) {
        try {
            const result = await func(params);
            complete({ success: true, message: "Image uploaded", data: result });
        }
        catch (error: unknown) {
            console.error(`Error: ${getErrorMessage(error)}`);
            complete({ success: false, message: getErrorMessage(error), error_stack: getErrorStack(error) });
        }
    }

    return {
        upload_image: (p: UploadImageParams) => wrap(upload_image, p)
    };
})();

exports.upload_image = beeimgUploader.upload_image;
