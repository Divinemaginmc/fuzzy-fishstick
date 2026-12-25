/*
METADATA
{
    "name": "douyin_download",

    "display_name": {
        "en": "Douyin Download Tool"
    },
    "description": { "en": "Douyin toolkit for extracting and downloading watermark-free videos from share links or share codes." },
    "enabledByDefault": true,
    "category": "Media",
    "tools": [
        {
            "name": "get_douyin_download_link",
            "description": { "en": "Parse a Douyin share link/code and download a watermark-free video to local storage." },
            "parameters": [
                {
                    "name": "input",
                    "description": { "en": "Douyin share link, or share-code text that contains a link." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "get_douyin_video_info",
            "description": { "en": "Parse a Douyin share link/code and return video info + watermark-free download URL (without downloading)." },
            "parameters": [
                {
                    "name": "input",
                    "description": { "en": "Douyin share link, or share-code text that contains a link." },
                    "type": "string",
                    "required": true
                }
            ]
        }
    ]
}*/
const douyin = (function () {
    /**
     * Wrapper that provides standardised success and error handling
     */
    async function douyin_wrap<T, U>(
        func: (params: T) => Promise<U>,
        params: T,
        successMessage: string,
        failMessage: string
    ): Promise<void> {
        try {
            console.log(`Running function: ${func.name || 'anonymous'}`);
            const result = await func(params);
            complete({ success: true, message: successMessage, data: result });
        } catch (error: unknown) {
            console.error(`Function ${func.name || 'anonymous'} failed! Error: ${error instanceof Error ? error.message : String(error)}`);
            complete({ success: false, message: `${failMessage}: ${error instanceof Error ? error.message : String(error)}`, error_stack: error instanceof Error ? error.stack : undefined });
        }
    }

    const client = OkHttp.newClient();

    // Douyin URL patterns
    const DOUYIN_URL_PATTERNS = [
        /https?:\/\/v\.douyin\.com\/[^\s]+/,
        /https?:\/\/www\.douyin\.com\/video\/[0-9]+/,
        /https?:\/\/www\.douyin\.com\/share\/video\/[0-9]+/
    ];

    /**
     * Extract a Douyin link from the text
     */
    function extractDouyinUrl(text: string): string | null {
        for (const pattern of DOUYIN_URL_PATTERNS) {
            const match = text.match(pattern);
            if (match) {
                return match[0];
            }
        }
        return null;
    }

    /**
     * Resolve a Douyin share link and read the video information
     */
    async function resolveDouyinUrl(shareUrl: string): Promise<{ videoId: string, downloadUrl: string, videoTitle: string }> {
        try {
            console.log(`Resolving the Douyin link: ${shareUrl}`);

            const request = client.newRequest()
                .url(shareUrl)
                .method('GET')
                .headers({
                    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/121.0.2277.107 Version/17.0 Mobile/15E148 Safari/604.1",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
                    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                    "Connection": "keep-alive"
                });

            const response = await request.build().execute();

            if (!response.isSuccessful()) {
                throw new Error(`Failed to resolve the link (${response.statusCode})`);
            }

            const html = response.content;

            // Try to read the video information out of ROUTER_DATA
            const routerDataMatch = html.match(/window\._ROUTER_DATA\s*=\s*({[\s\S]*?})<\/script>/);
            if (routerDataMatch && routerDataMatch[1]) {
                try {
                    const routerData = JSON.parse(routerDataMatch[1]);
                    // The actual key might vary, let's find it dynamically
                    const pageDataKey = Object.keys(routerData.loaderData).find(k => k.includes('/page'));
                    if (!pageDataKey) {
                        throw new Error("Could not find the page data inside _ROUTER_DATA");
                    }
                    const videoData = routerData.loaderData[pageDataKey]?.videoInfoRes?.item_list?.[0];

                    if (videoData) {
                        const videoId = videoData.aweme_id;
                        const videoTitle = videoData.desc;
                        const watermarkedUrl = videoData.video?.play_addr?.url_list?.[0];

                        if (videoId && videoTitle && watermarkedUrl) {
                            console.log(`Found the video information in _ROUTER_DATA: id=${videoId}`);
                            const downloadUrl = watermarkedUrl.replace("playwm", "play");
                            return { videoId, downloadUrl, videoTitle };
                        }
                    }
                } catch (e: unknown) {
                    console.error(`Failed to parse the _ROUTER_DATA JSON: ${e instanceof Error ? e.message : String(e)}`);
                }
            }

            throw new Error("Could not parse _ROUTER_DATA out of the HTML");

        } catch (error) {
            console.error(`Error while resolving the Douyin link: ${error instanceof Error ? error.message : String(error)}`);
            throw error;
        }
    }

    /**
     * Get the watermark-free download link for a Douyin video and download it
     */
    async function get_douyin_download_link(params: { input: string }): Promise<string> {
        const { input } = params;

        if (!input) {
            throw new Error("The input must not be empty");
        }

        console.log("Fetching and downloading the watermark-free Douyin video...");

        try {
            // 1. Extract and resolve the URL
            const douyinUrl = extractDouyinUrl(input);
            if (!douyinUrl) {
                throw new Error("No valid Douyin link found");
            }
            console.log(`Douyin link found: ${douyinUrl}`);

            // 2. Resolve the link and collect every piece of video information needed
            console.log("Resolving the share link...");
            const { videoId, downloadUrl, videoTitle: rawVideoTitle } = await resolveDouyinUrl(douyinUrl);
            console.log(`Resolved the video id: ${videoId}`);
            console.log(`Watermark-free download link: ${downloadUrl}`);

            // Read the video title, used for the file name
            let videoTitle = (rawVideoTitle || `douyin_${videoId}`).trim();
            // Replace characters that are not legal in a file name
            videoTitle = videoTitle.replace(/[\\/:*?"<>|]/g, '_');

            // Create the directory level by level, then download the video
            const baseDir = getPluginConfigDir("douyin_download");
            const destinationDir = `${baseDir}/downloads`;
            const destinationPath = `${destinationDir}/${videoTitle}_${videoId}.mp4`;

            console.log(`Ensuring the directory exists: ${destinationDir}`);
            // Create each level so the whole path exists
            const dirsToCreate = [baseDir, destinationDir];
            for (const dir of dirsToCreate) {
                const mkdirResult = await Tools.Files.mkdir(dir);
                if (!mkdirResult.successful) {
                    // Ignore the "directory already exists" error, log anything else
                    console.warn(`Failed to create the directory '${dir}' (it may already exist): ${mkdirResult.details}`);
                }
            }

            console.log(`Downloading the video to: ${destinationPath}`);
            const downloadResult = await Tools.Files.download(downloadUrl, destinationPath);

            if (!downloadResult.successful) {
                throw new Error(`Video download failed: ${downloadResult.details}`);
            }

            const successMessage = `Video "${videoTitle}" downloaded to: ${destinationPath}`;
            console.log(successMessage);
            return successMessage;

        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`Processing failed: ${message}`);
            // Re-throw so the wrapper can catch it
            throw new Error(message);
        }
    }

    /**
     * Read the Douyin video information and the watermark-free link without downloading
     */
    async function get_douyin_video_info(params: { input: string }): Promise<{ videoId: string; videoTitle: string; downloadUrl: string; originalUrl: string }> {
        const { input } = params;

        if (!input) {
            throw new Error("The input must not be empty");
        }

        console.log("Resolving the Douyin video information...");

        try {
            // 1. Extract the URL
            const douyinUrl = extractDouyinUrl(input);
            if (!douyinUrl) {
                throw new Error("No valid Douyin link found");
            }
            console.log(`Douyin link found: ${douyinUrl}`);

            // 2. Resolve the link and read the video information
            console.log("Resolving the share link...");
            const { videoId, downloadUrl, videoTitle } = await resolveDouyinUrl(douyinUrl);
            console.log(`Resolved the video id: ${videoId}`);
            console.log(`Watermark-free download link: ${downloadUrl}`);
            console.log(`Video title: ${videoTitle}`);

            const result = {
                videoId,
                videoTitle,
                downloadUrl,
                originalUrl: douyinUrl
            };

            console.log("Video information resolved");
            return result;

        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`Resolving failed: ${message}`);
            throw new Error(message);
        }
    }

    //region test helpers
    /**
     * Main entry of the Douyin tool self-test
     */
    async function main() {
        console.log("🚀 Starting the Douyin tool self-test...");
        await test_download_link();
        const summary = `Douyin download tool self-test finished!\n` +
            `✅ download path exercised`;
        console.log(`\n${summary}`);
        return summary;
    }

    /**
     * Exercise the download path
     */
    async function test_download_link() {
    const testUrl = "3.00 05/24 Z@M.JI TLW:/ a few melodic dubstep tracks, see how many you know # electronicmusic # musicsharing # topmelodies # popular https://v.douyin.com/AT8AfEbuP_k/ copy this link,";
        console.log(`1. Testing the video download with real share text`);
        // This call is expected to extract the URL and attempt a download
        try {
            const result = await get_douyin_download_link({ input: testUrl });
            console.log(`✅ download test passed, result: ${result}`);
            return result;
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            console.error(`❌ download test failed: ${errorMessage}`);
            // Even an expected failure in a self-test deserves a look
            throw e;
        }
    }
    //endregion

    return {
        get_douyin_download_link: (params: { input: string; }) => douyin_wrap(get_douyin_download_link, params, 'Douyin video downloaded', 'Douyin video download failed'),
        get_douyin_video_info: (params: { input: string; }) => douyin_wrap(get_douyin_video_info, params, 'Douyin video information read', 'Failed to read the Douyin video information'),
        main: (params: Record<string, never>) => douyin_wrap(main, params, 'Douyin tool self-test finished', 'Douyin tool self-test failed'),
        test_download_link: (params: Record<string, never>) => douyin_wrap(test_download_link, params, 'Download link test passed', 'Download link test failed'),
    };
})();

// Export every function
exports.get_douyin_download_link = douyin.get_douyin_download_link;
exports.get_douyin_video_info = douyin.get_douyin_video_info;
exports.main = douyin.main;
exports.test_download_link = douyin.test_download_link;
