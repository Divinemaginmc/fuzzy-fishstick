/*
METADATA
{
    // Bilibili assistant package
    name: Automatic_bilibili_assistant

    display_name: {
      en: "Bilibili Automation Assistant"
    }description: { en: "Advanced Bilibili assistant powered by UI automation. Supports video search/playback, commenting, and following uploaders, enabling AI-driven content consumption and social interaction on Bilibili." }

    // Tools in this package
    category: "Automatic"
    tools: [
        {
            name: workflow_guide
            description: { en: "Workflow guide for the Bilibili assistant:\n1. **Search videos**: use `search_video` as the entry point for most tasks.\n2. **Play a video**: use `play_video` to open a specific result.\n3. **Interact**: while on the video page you can run `get_video_info`, `like_video`, `collect_video`, `follow_uploader`, `send_comment`, `browse_comments`, etc.\n4. **Back to list**: to play another video, call `return_to_video_list` first, then `play_video`.\n- **Navigation**: tools like `navigate_to_home` can often be used at any time." }
            parameters: []
            advice: true
        },
        {
            name: search_video
            description: { en: "Search videos on Bilibili." }
            parameters: [
                {
                    name: keyword
                    description: { en: "Search keyword." }
                    type: string
                    required: true
                },
                {
                    name: filter_type
                    description: { en: "Result filter: comprehensive, new, hot (most played), danmaku (most danmaku)." }
                    type: string
                    required: false
                }
            ]
        },
        {
            name: play_video
            description: { en: "Play a specific video by title keyword or by index." }
            parameters: [
                {
                    name: video_title
                    description: { en: "Keyword to match the video title." }
                    type: string
                    required: false
                },
                {
                    name: video_index
                    description: { en: "Index of the video in the search results (1-based)." }
                    type: number
                    required: false
                }
            ]
        },
        {
            name: return_to_video_list
            description: { en: "Return from the video player page back to the video list." }
            parameters: []
        },
        {
            name: send_comment
            description: { en: "Post a comment under the current video." }
            parameters: [
                {
                    name: comment_text
                    description: { en: "Comment text to send." }
                    type: string
                    required: true
                }
            ]
        },
        {
            name: like_video
            description: { en: "Like the current video." }
            parameters: []
        },
        {
            name: collect_video
            description: { en: "Save (favorite) the current video." }
            parameters: [
                {
                    name: folder_name
                    description: { en: "Favorite folder name (leave empty to use the default folder)." }
                    type: string
                    required: false
                }
            ]
        },
        {
            name: follow_uploader
            description: { en: "Follow the uploader (UP) of the current video." }
            parameters: []
        },
        {
            name: get_video_info
            description: { en: "Get detailed info of the current video (title, uploader, views, comments, etc.)." }
            parameters: []
        },
        {
            name: browse_comments
            description: { en: "Browse comments of the current video and retrieve popular comments." }
            parameters: [
                {
                    name: comment_count
                    description: { en: "Number of comments to fetch (default: 5)." }
                    type: number
                    required: false
                }
            ]
        },
        {
            name: navigate_to_home
            description: { en: "Navigate to the Bilibili home page." }
            parameters: []
        },
        {
            name: navigate_to_following
            description: { en: "Navigate to the Following page to view updates from followed uploaders." }
            parameters: []
        },
        {
            name: navigate_to_history
            description: { en: "Navigate to the watch history page." }
            parameters: []
        },
        {
            name: toggle_fullscreen
            description: { en: "Toggle fullscreen / windowed mode." }
            parameters: []
        },
        {
            name: adjust_playback_speed
            description: { en: "Adjust video playback speed." }
            parameters: [
                {
                    name: speed
                    description: { en: "Playback speed: 0.5x, 0.75x, 1.0x, 1.25x, 1.5x, 2.0x." }
                    type: string
                    required: true
                }
            ]
        }
    ]
}*/
/*
  NOTE ON THE CHINESE LITERALS IN THIS FILE
  Bilibili is a Chinese-language app. The remaining Chinese strings are the labels the app itself
  renders and are matched against the live UI ("综合" = comprehensive, "最新" = newest, "最多播放" = most
  viewed, "最多弹幕" = most danmaku, "直播" = live, "发送" = send, "评论" = comments, "关注" = following,
  "历史"/"观看历史" = history, "全屏" = fullscreen, "倍速" = playback speed). Translating them would
  break every tool in this package. Comments, logs and result messages are English.
*/


interface Array<T> {
    at(index: number): T | undefined;
}

const BilibiliAssistant = (function () {

    // Add Array.prototype.at support
    Array.prototype.at = function (index: number) {
        if (index < 0) {
            index = this.length + index;
        }
        return this[index];
    }

    // Bilibili package name and main Activity
    const BILIBILI_PACKAGE = "tv.danmaku.bili";
    const MAIN_ACTIVITY = "tv.danmaku.bili.MainActivityV2";
    const VIDEO_ACTIVITY = "com.bilibili.ship.theseus.detail.UnitedBizDetailsActivity";

    // Helper to create response objects
    function createResponse(success: boolean, message: string, data: object | string = {}) {
        if (typeof data === 'string') {
            return { success: true, message: message, data: data };
        }
        return { success, message, ...data };
    }

    // Helper to find a UI element and click it
    async function findAndClick(finder: () => Promise<any>): Promise<boolean> {
        const element = await finder();
        if (element) {
            await element.click();
            await Tools.System.sleep(1000);
            return true;
        }
        return false;
    }

    // Helper to find a UI element by text and click it
    async function findAndClickByText(text: string): Promise<boolean> {
        return findAndClick(async () => (await UINode.getCurrentPage()).findByText(text));
    }

    async function ensureMain(packageName: string = BILIBILI_PACKAGE): Promise<boolean> {
        let pageInfo = await Tools.UI.getPageInfo();

        // 1. Check if we are already on the main activity.
        if (pageInfo.packageName === packageName && pageInfo.activityName?.includes(MAIN_ACTIVITY)) {
            console.log("Already on the main activity.");
            return true;
        }

        // 2. If not in the correct app, start it.
        if (pageInfo.packageName !== packageName) {
            console.log(`Not in the correct app. Current: ${pageInfo.packageName}. Starting ${packageName}.`);
            await Tools.System.startApp(packageName);
            await Tools.System.sleep(200); // Wait for app to load
        }

        // 3. Try pressing back up to 4 times to return to main.
        console.log("Attempting to go back to main activity.");
        for (let i = 0; i < 4; i++) {
            pageInfo = await Tools.UI.getPageInfo();
            if (pageInfo.packageName === packageName && pageInfo.activityName?.includes(MAIN_ACTIVITY)) {
                console.log(`Successfully returned to main activity on attempt ${i + 1}.`);
                return true;
            }
            // If we are not in the app anymore, stop trying to go back.
            if (pageInfo.packageName !== packageName) {
                console.log("Exited the app while trying to go back.");
                break;
            }
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(500);
        }

        // 4. If pressing back failed, perform a full restart.
        console.log("Pressing back failed or exited app. Performing a full app restart.");
        await Tools.System.stopApp(packageName);
        await Tools.System.sleep(1000);
        await Tools.System.startApp(packageName);
        await Tools.System.sleep(4000);

        pageInfo = await Tools.UI.getPageInfo();
        if (pageInfo.packageName === packageName && pageInfo.activityName?.includes(MAIN_ACTIVITY)) {
            console.log("Successfully reached main activity after restart.");
            return true;
        }

        console.error(`Failed to navigate to the main activity of ${packageName}.`);
        return false;
    }

    async function navigateToSearch(): Promise<boolean> {
        console.log("Navigating to the search page");
        // Make sure we start on the home page
        if (!await ensureMain()) {
            return false;
        }

        // Tap the search box container (the real search area)
        const page = await UINode.getCurrentPage();
        const searchContainer = page.findById('expand_search');
        if (searchContainer) {
            await searchContainer.click();
            await Tools.System.sleep(1000);
            return true;
        }

        return false;
    }


    // --- Bilibili Automation Logic ---
    let lastSearchResults: any[] = [];

    /**
     * Searches for videos on Bilibili.
     * @param params - The search parameters.
     * @param {string} params.keyword - The keyword to search for.
     * @param {string} [params.filter_type] - The filter to apply (e.g., 'new', 'hot', 'danmaku').
     * @param {number} [params.count=20] - The desired number of video results to return.
     * @returns {Promise<any>} A promise that resolves with the search results.
     */
    async function search_video(params: { keyword: string; filter_type?: string; count?: number }): Promise<any> {
        const { keyword, filter_type, count = 20 } = params; // Default count to 20

        console.log(`Searching videos: ${keyword}, filter: ${filter_type}`);

        // Navigate to the search page
        if (!await navigateToSearch()) {
            return createResponse(false, "Could not open the search page", { keyword: keyword });
        }

        await Tools.System.sleep(1000);

        // Type the search keyword
        const searchInput = (await UINode.getCurrentPage()).findById('search_plate');
        if (searchInput) {
            await Tools.UI.setText(keyword);
            await Tools.System.sleep(500);
        } else {
            // Type the text directly when the input box is not found
            await Tools.UI.setText(keyword);
            await Tools.System.sleep(500);
        }

        // Tap the search button
        const searchButton = (await UINode.getCurrentPage()).findById('action_search');
        if (searchButton) {
            await searchButton.click();
        } else {
            // Try the enter key instead
            await Tools.UI.pressKey("KEYCODE_ENTER");
        }

        await Tools.System.sleep(4000); // wait for the results to load

        // Apply filter if specified
        if (filter_type) {
            await applySearchFilter(filter_type);
        }

        // Collect the search results
        const results = await getSearchResults(count);
        lastSearchResults = results; // Cache the results

        return createResponse(true, `Found ${results.length} usable video results`, {
            keyword: keyword,
            filter_type: filter_type,
            results: results.map(({ element, ...rest }) => rest), // Exclude element from response
            result_count: results.length
        });
    }

    async function applySearchFilter(filterType: string): Promise<void> {
        const page = await UINode.getCurrentPage();
        const filterButton = page.findByText("综合"); // Default to comprehensive
        if (filterButton) {
            await filterButton.click();
            await Tools.System.sleep(1000);
        }

        if (filterType === "new") {
            await findAndClickByText("最新");
            await Tools.System.sleep(1000);
        } else if (filterType === "hot") {
            await findAndClickByText("最多播放");
            await Tools.System.sleep(1000);
        } else if (filterType === "danmaku") {
            await findAndClickByText("最多弹幕");
            await Tools.System.sleep(1000);
        }
    }

    async function getSearchResults(desiredCount: number = 20): Promise<any[]> {
        let page = await UINode.getCurrentPage();
        const results: any[] = [];
        const seenTitles = new Set<string>();

        const resultsContainer = page.findById('tv.danmaku.bili:id/recycler_view');
        if (!resultsContainer) {
            console.log("Could not find search results container.");
            return results;
        }

        // Do not scroll back to the top: start from here to avoid triggering pull-to-refresh
        let lastResultCount = -1;
        const maxScrolls = 10; // Safety break to prevent infinite loops
        let scrollCount = 0;

        for (let i = 0; i < maxScrolls; i++) {
            page = await UINode.getCurrentPage();
            const currentContainer = page.findById('tv.danmaku.bili:id/recycler_view');
            if (!currentContainer) break;

            for (const item of currentContainer.children) {
                const titleNode = item.findById('tv.danmaku.bili:id/title');
                const title = titleNode ? titleNode.text : null;

                if (!title || seenTitles.has(title)) {
                    continue; // Skip if no title or already seen
                }

                // Filtering logic
                const isAd = item.findById('tv.danmaku.bili:id/ad_tint_frame') || item.findById('tv.danmaku.bili:id/ad_tag');
                const isUser = item.findById('tv.danmaku.bili:id/user_info');
                const isGame = item.findById('tv.danmaku.bili:id/iv_background');
                const isLive = item.findByText("直播");

                if (isAd || isUser || isGame || isLive) {
                    continue;
                }

                seenTitles.add(title);

                const uploaderNode = item.findById('tv.danmaku.bili:id/upper') || item.findById('tv.danmaku.bili:id/upuser');
                const playCountNode = item.findById('tv.danmaku.bili:id/play_num');
                const durationNode = item.findById('tv.danmaku.bili:id/duration');
                const postTimeNode = item.findById('tv.danmaku.bili:id/post_time') || item.findById('tv.danmaku.bili:id/danmakus_num');

                results.push({
                    index: results.length + 1,
                    title: title,
                    uploader: uploaderNode ? uploaderNode.text : "N/A",
                    play_count: playCountNode ? playCountNode.text : "N/A",
                    duration: durationNode ? durationNode.text : "N/A",
                    post_time: postTimeNode ? postTimeNode.text : "N/A",
                    element: item
                });

                if (results.length >= desiredCount) {
                    break;
                }
            }

            if (results.length >= desiredCount) {
                console.log(`Reached desired count of ${desiredCount}.`);
                break;
            }

            // Check if scrolling is producing new results
            if (results.length === lastResultCount) {
                console.log("Scrolling is not yielding new results. Stopping.");
                break;
            }
            lastResultCount = results.length;

            // Scroll down to load more
            await Tools.UI.swipe(540, 1500, 540, 800); // Swipe up to scroll down
            await Tools.System.sleep(1500); // Wait for new items to load
            scrollCount++;
        }

        console.log(`Scrolling back up ${scrollCount} times.`);
        for (let i = 0; i < scrollCount; i++) {
            await Tools.UI.swipe(540, 800, 540, 1550);
            await Tools.System.sleep(1000);
        }

        return results.slice(0, desiredCount);
    }

    async function play_video(params: { video_title?: string, video_index?: number }): Promise<any> {
        const { video_title, video_index } = params;

        if (!video_title && !video_index) {
            return createResponse(false, "Provide a video title or an index.");
        }

        console.log(`Trying to play the video - title: "${video_title}", index: ${video_index}`);

        let page = await UINode.getCurrentPage();
        const seenTitles = new Set<string>();
        let currentVideoCount = 0;
        const maxScrolls = 10;
        let videoFoundAndClicked = false;
        let foundVideoTitle: string | undefined = undefined;

        // Ensure we are on search results page by checking for the recycler view
        const initialContainer = page.findById('tv.danmaku.bili:id/recycler_view');
        if (!initialContainer) {
            return createResponse(false, "This does not look like the search results page, cannot play a video.");
        }

        // Do not scroll to the top: search from here to avoid triggering pull-to-refresh
        let lastSeenCount = -1;
        let scrollCount = 0; // how many times we scrolled down

        for (let i = 0; i < maxScrolls; i++) {
            page = await UINode.getCurrentPage();
            const currentContainer = page.findById('tv.danmaku.bili:id/recycler_view');
            if (!currentContainer) {
                console.log("Could not find search results container during scroll.");
                break;
            }

            const visibleItems = currentContainer.children;

            for (const item of visibleItems) {
                const titleNode = item.findById('tv.danmaku.bili:id/title');
                const title = titleNode ? titleNode.text : null;

                if (!title || seenTitles.has(title)) {
                    continue;
                }

                // Filtering logic
                const isAd = item.findById('tv.danmaku.bili:id/ad_tint_frame') || item.findById('tv.danmaku.bili:id/ad_tag');
                const isUser = item.findById('tv.danmaku.bili:id/user_info');
                const isGame = item.findById('tv.danmaku.bili:id/iv_background');
                const isLive = item.findByText("直播");

                if (isAd || isUser || isGame || isLive) {
                    continue;
                }

                // This is a valid video, add to seen and increment count
                seenTitles.add(title);
                currentVideoCount++;

                let shouldClick = false;
                if (video_index) {
                    if (currentVideoCount === video_index) {
                        shouldClick = true;
                    }
                } else if (video_title) {
                    if (title.includes(video_title)) {
                        shouldClick = true;
                    }
                }

                if (shouldClick) {
                    // Try clicking the cover image first, as it's a more reliable target
                    const coverImage = item.findById('tv.danmaku.bili:id/cover');
                    if (coverImage) {
                        console.log("Clicking on video cover image.");
                        await coverImage.click();
                    } else {
                        console.log("Cover image not found, clicking on the whole item.");
                        await item.click();
                    }
                    await Tools.System.sleep(4000); // Increased wait time for video to load
                    videoFoundAndClicked = true;
                    foundVideoTitle = title;
                    break;
                }
            }

            if (videoFoundAndClicked) {
                break;
            }

            // Check if we should stop scrolling
            if (seenTitles.size === lastSeenCount) {
                console.log("Scrolling is not yielding new results. Stopping.");
                break;
            }
            lastSeenCount = seenTitles.size;

            // If we are looking for an index and have already passed it, stop.
            if (video_index && currentVideoCount >= video_index) {
                break;
            }

            // Scroll down to load more
            await Tools.UI.swipe(540, 1500, 540, 800);
            await Tools.System.sleep(1500);
            scrollCount++; // one more scroll
        }

        // Scroll back when the video was not found
        if (!videoFoundAndClicked && scrollCount > 0) {
            console.log(`Video not found, scrolling back ${scrollCount} times`);
            for (let i = 0; i < scrollCount; i++) {
                await Tools.UI.swipe(540, 800, 540, 1550);
                await Tools.System.sleep(1000);
            }
        }

        if (videoFoundAndClicked) {
            return createResponse(true, `Started playing the video: "${foundVideoTitle}"`, { video_title, video_index });
        } else {
            return createResponse(false, "The requested video was not found", { video_title, video_index });
        }
    }

    async function send_comment(params: { comment_text: string }): Promise<any> {
        const commentText = params.comment_text || "";

        if (!await switch_to_comment_activity()) {
            return createResponse(false, "Not on a video page");
        }

        console.log(`Posting a comment: ${commentText}`);

        const page = await UINode.getCurrentPage();
        // Find the comment area
        let commentArea = page.findById("input");
        if (commentArea) {
            await commentArea.click();
            await Tools.System.sleep(1000);

            // Type the comment
            await Tools.UI.setText(commentText);
            await Tools.System.sleep(500);

            // Find the send button
            const sendButton = page.findByText("发送");
            if (sendButton) {
                await sendButton.click();
                await Tools.System.sleep(1000);

                return createResponse(true, "Comment posted", { comment_text: commentText });
            }
        } else {
            return createResponse(false, "Comment input box not found", { comment_text: commentText });
        }
    }
    async function is_in_video_activity(): Promise<boolean> {
        const pageInfo = await Tools.UI.getPageInfo();
        return pageInfo.activityName?.includes(VIDEO_ACTIVITY);
    }

    async function is_on_search_results_page(): Promise<boolean> {
        // A reliable indicator of the search results page is the presence of filter buttons.
        const page = await UINode.getCurrentPage();
        const filterButton = page.findByText("综合") && page.findByText("搜索"); // "Comprehensive" filter
        return !!filterButton;
    }

    async function return_to_video_list(params: {}): Promise<any> {
        console.log("Attempting to return to video list...");
        if (await is_in_video_activity()) {
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(2000); // Wait for transition
            // Verify we are back on the search results page
            if (await is_on_search_results_page()) {
                return createResponse(true, "Successfully returned to video list.");
            } else {
                return createResponse(false, "Failed to return to video list, did not land on search results page.");
            }
        } else {
            // If we are already on the search results page, consider it a success.
            if (await is_on_search_results_page()) {
                return createResponse(true, "Already on the video list page.");
            }
            return createResponse(false, "Not in a video activity, no action taken.");
        }
    }

    async function switch_to_comment_activity() {
        if (!await is_in_video_activity()) {
            return false;
        }
        console.log("Switching to the comments");
        await findAndClickByText("评论");
        await Tools.System.sleep(1000);
        return true;
    }

    async function like_video(params: {}): Promise<any> {
        if (!await is_in_video_activity()) {
            return createResponse(false, "Not on a video page");
        }
        console.log("Liking the video");

        if (await findAndClick(async () => (await UINode.getCurrentPage()).findById("frame_like"))) {
            return createResponse(true, "Video liked");
        } else {
            return createResponse(false, "Like button not found");
        }
    }

    async function collect_video(params: { folder_name?: string }): Promise<any> {
        if (!await is_in_video_activity()) {
            return createResponse(false, "Not on a video page");
        }
        const { folder_name: folderName } = params;
        console.log(`Saving the video to the folder: ${folderName}`);

        if (await findAndClick(async () => (await UINode.getCurrentPage()).findById("frame_fav"))) {
            return createResponse(true, "Video saved", { folder_name: folderName });
        } else {
            return createResponse(false, "Save button not found", { folder_name: folderName });
        }
    }

    async function follow_uploader(params: {}): Promise<any> {
        if (!await is_in_video_activity()) {
            return createResponse(false, "Not on a video page");
        }
        console.log("Following the uploader");

        if (await findAndClick(async () => (await UINode.getCurrentPage()).findAllById("follow"))) {
            return createResponse(true, "Uploader followed");
        } else {
            return createResponse(false, "Follow button not found or already following");
        }
    }

    async function get_video_info(params: {}): Promise<any> {
        if (!await is_in_video_activity()) {
            return createResponse(false, "Not on a video page");
        }

        console.log("Reading the video information");

        const page = await UINode.getCurrentPage();
        const videoInfo = {
            title: "",
            uploader: "",
            play_count: "",
            comment_count: "",
            like_count: "",
            coin_count: "",
            collect_count: "",
            forward_count: ""
        };

        // Video title
        const titleElement = page.findById('title');
        if (titleElement && titleElement.text) {
            videoInfo.title = titleElement.text;
        }
        // Like count
        const likeElement = page.findById('frame_like');
        if (likeElement && likeElement.contentDesc) {
            videoInfo.like_count = likeElement.contentDesc;
        }
        // Save count
        const collectElement = page.findById('frame_fav');
        if (collectElement && collectElement.contentDesc) {
            videoInfo.collect_count = collectElement.contentDesc;
        }
        // Coin count
        const coinElement = page.findById('frame_coin');
        if (coinElement && coinElement.contentDesc) {
            videoInfo.coin_count = coinElement.contentDesc;
        }

        // Share count
        const forwardElement = page.findById('frame_share');
        if (forwardElement && forwardElement.contentDesc) {
            videoInfo.forward_count = forwardElement.contentDesc;
        }

        // Uploader name
        const uploaderElements = page.findAllById("author_name");
        if (uploaderElements.length > 0) {
            videoInfo.uploader = uploaderElements.map(u => u.text).join("/");
        }


        return createResponse(true, "Video information read", { video_info: videoInfo });
    }

    async function browse_comments(params: { comment_count?: number }): Promise<any> {
        const commentCount = params.comment_count || 5;
        if (!await switch_to_comment_activity()) {
            return createResponse(false, "Not on a video page");
        }

        console.log(`Reading up to ${commentCount} comments`);

        const page = await UINode.getCurrentPage();

        // Scroll to the comment area
        await Tools.UI.swipe(540, 1500, 540, 800);
        await Tools.System.sleep(2000);

        // Find the comment list
        const commentList = page.allTexts();

        return createResponse(true, "Comments read", { "all_texts": commentList });
    }

    async function navigate_to_home(params: {}): Promise<any> {
        console.log("Navigating to the home page");

        if (await ensureMain()) {
            return createResponse(true, "Navigated to the home page");
        } else {
            return createResponse(false, "Could not navigate to the home page");
        }
    }

    async function navigate_to_following(params: {}): Promise<any> {
        console.log("Navigating to the following page");

        const page = await UINode.getCurrentPage();

        const followingTab = page.findByText("关注");
        if (followingTab) {
            await followingTab.click();
            await Tools.System.sleep(2000);

            return createResponse(true, "Navigated to the following page");
        } else {
            return createResponse(false, "Following tab not found");
        }
    }

    async function navigate_to_history(params: {}): Promise<any> {
        console.log("Navigating to the history page");

        const page = await UINode.getCurrentPage();

        // Find the history entry, usually in the profile or the side bar
        let historyButton = page.findByText("历史");
        if (!historyButton) {
            historyButton = page.findByText("观看历史");
        }

        if (historyButton) {
            await historyButton.click();
            await Tools.System.sleep(2000);

            return createResponse(true, "Navigated to the history page");
        } else {
            return createResponse(false, "History entry not found");
        }
    }

    async function toggle_fullscreen(params: {}): Promise<any> {
        console.log("Toggling fullscreen");

        // Tap the centre of the video to show the controls
        await Tools.UI.tap(540, 960);
        await Tools.System.sleep(1000);

        const page = await UINode.getCurrentPage();

        // Find the fullscreen button
        let fullscreenButton = page.findByContentDesc("全屏");
        if (!fullscreenButton) {
            fullscreenButton = page.findByText("全屏");
        }
        if (!fullscreenButton) {
            fullscreenButton = page.findById('fullscreen_button');
        }

        if (fullscreenButton) {
            await fullscreenButton.click();
            await Tools.System.sleep(1000);

            return createResponse(true, "Fullscreen toggled");
        } else {
            return createResponse(false, "Fullscreen button not found");
        }
    }

    async function adjust_playback_speed(params: { speed: string }): Promise<any> {
        const speed = params.speed || "1.0x";

        console.log(`Setting the playback speed to ${speed}`);

        // Tap the centre of the video to show the controls
        await Tools.UI.tap(540, 960);
        await Tools.System.sleep(1000);

        const page = await UINode.getCurrentPage();

        // Find the speed button
        let speedButton = page.findByText("倍速");
        if (!speedButton) {
            speedButton = page.findByText("1.0x");
        }
        if (!speedButton) {
            speedButton = page.findById('speed_button');
        }

        if (speedButton) {
            await speedButton.click();
            await Tools.System.sleep(1000);

            // Pick the target speed
            const targetSpeedButton = page.findByText(speed);
            if (targetSpeedButton) {
                await targetSpeedButton.click();
                await Tools.System.sleep(1000);

                return createResponse(true, `Playback speed set to ${speed}`, { speed: speed });
            } else {
                return createResponse(false, `The ${speed} speed option was not found`, { speed: speed });
            }
        } else {
            return createResponse(false, "Speed button not found", { speed: speed });
        }
    }

    async function main() {
        console.log("=== Bilibili assistant self-test ===");
        console.log(await search_video({ "keyword": "Genshin" }));
        await play_video({ "video_index": 4 });
        console.log(await get_video_info({}));
        console.log(await browse_comments({}));

    }

    async function wrapToolExecution(func: (params: any) => Promise<any>, params: any) {
        try {
            const result = await func(params);
            complete({
                ...result, // contains success, message, and other data
            });
        } catch (error) {
            // This catch is for unexpected errors in tool logic, not for "soft" failures.
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    return {
        main: main,
        search_video: async (params) => await wrapToolExecution(search_video, params),
        play_video: async (params) => await wrapToolExecution(play_video, params),
        return_to_video_list: async (params) => await wrapToolExecution(return_to_video_list, params),
        send_comment: async (params) => await wrapToolExecution(send_comment, params),
        like_video: async (params) => await wrapToolExecution(like_video, params),
        collect_video: async (params) => await wrapToolExecution(collect_video, params),
        follow_uploader: async (params) => await wrapToolExecution(follow_uploader, params),
        get_video_info: async (params) => await wrapToolExecution(get_video_info, params),
        browse_comments: async (params) => await wrapToolExecution(browse_comments, params),
        navigate_to_home: async (params) => await wrapToolExecution(navigate_to_home, params),
        navigate_to_following: async (params) => await wrapToolExecution(navigate_to_following, params),
        navigate_to_history: async (params) => await wrapToolExecution(navigate_to_history, params),
        toggle_fullscreen: async (params) => await wrapToolExecution(toggle_fullscreen, params),
        adjust_playback_speed: async (params) => await wrapToolExecution(adjust_playback_speed, params)
    };
})();

// Exported one by one
exports.search_video = BilibiliAssistant.search_video;
exports.play_video = BilibiliAssistant.play_video;
exports.return_to_video_list = BilibiliAssistant.return_to_video_list;
exports.send_comment = BilibiliAssistant.send_comment;
exports.like_video = BilibiliAssistant.like_video;
exports.collect_video = BilibiliAssistant.collect_video;
exports.follow_uploader = BilibiliAssistant.follow_uploader;
exports.get_video_info = BilibiliAssistant.get_video_info;
exports.browse_comments = BilibiliAssistant.browse_comments;
exports.navigate_to_home = BilibiliAssistant.navigate_to_home;
exports.navigate_to_following = BilibiliAssistant.navigate_to_following;
exports.navigate_to_history = BilibiliAssistant.navigate_to_history;
exports.toggle_fullscreen = BilibiliAssistant.toggle_fullscreen;
exports.adjust_playback_speed = BilibiliAssistant.adjust_playback_speed;
exports.main = BilibiliAssistant.main;