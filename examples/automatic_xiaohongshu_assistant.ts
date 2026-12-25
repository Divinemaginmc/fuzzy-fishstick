/*
METADATA
{
    // Xiaohongshu assistant tool package
    name: "Automatic_xiaohongshu_assistant",

    display_name: {
      en: "Xiaohongshu Automation Assistant"
    }description: { en: "Advanced Xiaohongshu (RED) assistant powered by UI automation. Supports browsing feeds, searching and viewing content, commenting and interactions, and publishing posts, enabling AI-driven social interaction and content creation. Useful for content marketing and social engagement." },
    
    // Tools in this package
    category: "Automatic"
    tools: [
        {
            name: "workflow_guide",
            description: { en: "Workflow guide for the Xiaohongshu assistant:\n1. **Discover**: browse the home feed via `browse_home_feed`, or search via `search_content`.\n2. **View & interact**: after finding a post, open it with `view_post`. On the detail page you can run `like_post`, `collect_post`, `comment_post`, `follow_user`, `unfollow_user`, etc.\n3. **Publish**: `publish_post` is a dedicated publishing flow.\n4. **Navigation**: use tools like `navigate_to_home` and `back_to_feed` to switch between pages." },
            parameters: []
        },
        {
            name: "browse_home_feed",
            description: { en: "Browse the Xiaohongshu home feed and collect recommended content." },
            parameters: [
                {
                    name: "scroll_count",
                    description: { en: "Number of scrolls (controls how much content to browse; default: 3)." },
                    type: "number",
                    required: false
                },
                {
                    name: "collect_posts",
                    description: { en: "Whether to collect post info (default: true)." },
                    type: "boolean",
                    required: false
                }
            ]
        },
        {
            name: "search_content",
            description: { en: "Search content, users, or topics in Xiaohongshu." },
            parameters: [
                {
                    name: "keyword",
                    description: { en: "Search keyword." },
                    type: "string",
                    required: true
                },
                {
                    name: "search_type",
                    description: { en: "Search type: comprehensive, note, user, topic." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "view_post",
            description: { en: "View details of a specific post." },
            parameters: [
                {
                    name: "post_title",
                    description: { en: "Keyword to match the post title (optional)." },
                    type: "string",
                    required: false
                },
                {
                    name: "post_index",
                    description: { en: "Index of the post in the list (1-based, optional)." },
                    type: "number",
                    required: false
                }
            ]
        },
        {
            name: "like_post",
            description: { en: "Like the current post." },
            parameters: []
        },
        {
            name: "collect_post",
            description: { en: "Save (collect) the current post." },
            parameters: [
                {
                    name: "collection_name",
                    description: { en: "Collection name (leave empty to use the default collection)." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "follow_user",
            description: { en: "Follow the author of the current post." },
            parameters: []
        },
        {
            name: "unfollow_user",
            description: { en: "Unfollow the author of the current post." },
            parameters: []
        },
        {
            name: "comment_post",
            description: { en: "Post a comment under the current post." },
            parameters: [
                {
                    name: "comment_text",
                    description: { en: "Comment text to post." },
                    type: "string",
                    required: true
                }
            ]
        },
        {
            name: "get_post_info",
            description: { en: "Get detailed info of the current post: title, author, likes, comments, publish date, hot comments, etc." },
            parameters: []
        },
        {
            name: "publish_post",
            description: { en: "Publish a new post." },
            parameters: [
                {
                    name: "content_text",
                    description: { en: "Post text content." },
                    type: "string",
                    required: true
                },
                {
                    name: "image_paths",
                    description: { en: "Comma-separated list of image file paths (optional)." },
                    type: "string",
                    required: false
                },
                {
                    name: "tags",
                    description: { en: "Comma-separated topic tags (optional)." },
                    type: "string",
                    required: false
                },
                {
                    name: "location",
                    description: { en: "Location information (optional)." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "navigate_to_home",
            description: { en: "Navigate to the Xiaohongshu home page." },
            parameters: []
        },
        {
            name: "navigate_to_profile",
            description: { en: "Navigate to the profile page." },
            parameters: []
        },
        {
            name: "navigate_to_search",
            description: { en: "Navigate to the search page." },
            parameters: []
        },
        {
            name: "navigate_to_publish",
            description: { en: "Navigate to the publish page." },
            parameters: []
        },
        {
            name: "back_to_feed",
            description: { en: "Return from the post detail page back to the feed list." },
            parameters: []
        }
    ]
}*/

/*
  NOTE ON THE CHINESE LITERALS IN THIS FILE
  Xiaohongshu (RED) is a Chinese-language app. Every remaining Chinese string below is a UI
  selector: the exact label, content description or caption separator the app itself renders
  ("关注" = follow, "点赞" = like, "收藏" = save, " 来自" = " from " inside a caption, the "万"
  multiplier on like counts). They are matched against the live UI, so they must stay Chinese;
  translating them would make every tool in this package fail to find its target. All comments,
  log lines, tool descriptions and result messages are English.
*/


interface Array<T> {
    at(index: number): T | undefined;
}

const XiaohongshuAssistant = (function () {

    // Add Array.prototype.at support
    Array.prototype.at = function (index: number) {
        if (index < 0) {
            index = this.length + index;
        }
        return this[index];
    }

    interface Post {
        title: string;
        author: string;
        likes: string;
    }

    interface PostInfo {
        index: number;
        title: string;
        author: string;
        likes: string;
        element: UINode;
    }

    interface Comment {
        author: string;
        content: string;
        likes: string;
        date: string;
    }

    interface ToolResponse {
        success: boolean;
        message: string;
        [key: string]: unknown;
    }

    // Xiaohongshu package name and main Activity
    const XIAOHONGSHU_PACKAGE = "com.xingin.xhs";
    const MAIN_ACTIVITY = "com.xingin.xhs.activity.SplashActivity";
    const HOME_ACTIVITY = "com.xingin.xhs.index.v2.IndexActivityV2";

    // Helper to create response objects
    function createResponse(success: boolean, message: string, data: object | string = {}) {
        if (typeof data === 'string') {
            return { success: true, message: message, data: data };
        }
        return { success, message, ...data };
    }

    // Helper to find a UI element and click it
    async function findAndClick(finder: () => Promise<UINode | null | undefined>): Promise<boolean> {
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

    async function ensureMain(packageName: string = XIAOHONGSHU_PACKAGE): Promise<boolean> {
        let pageInfo = await Tools.UI.getPageInfo();

        // 1. Launch the app when it is not in the foreground
        if (pageInfo.packageName !== packageName) {
            await Tools.System.startApp(packageName);
            await Tools.System.sleep(3000);
            pageInfo = await Tools.UI.getPageInfo();
        }

        // 2. Check whether we are on the home page
        const isAlreadyOnHome = async () => {
            const page = await UINode.getCurrentPage();
            const followButton = page.findByContentDesc("关注");
            const discoverButton = page.findByContentDesc("发现");
            const searchButton = page.findByContentDesc("搜索");
            return followButton && discoverButton && searchButton;
        };

        if (await isAlreadyOnHome()) {
            console.log("Already on the home page.");
            return true;
        }

        // 3. Try to get back to the home page with the back button
        console.log("Trying to return to the home page.");
        for (let i = 0; i < 4; i++) {
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(1000);
            if (await isAlreadyOnHome()) {
                console.log("Returned to the home page.");
                return true;
            }
            pageInfo = await Tools.UI.getPageInfo();
            if (pageInfo.packageName !== packageName) {
                console.log("Going back left the app.");
                break; // Exit loop if we've exited the app
            }
        }

        // 4. Restart the app when going back failed
        console.log("Going back failed, restarting the app.");
        await Tools.System.stopApp(packageName);
        await Tools.System.sleep(1000);
        await Tools.System.startApp(packageName);
        await Tools.System.sleep(5000);

        pageInfo = await Tools.UI.getPageInfo();
        if (pageInfo.packageName === packageName) {
            console.log("App restarted successfully.");
            return true;
        }

        console.error(`Could not navigate to the home page of ${packageName}.`);
        return false;
    }

    // --- Xiaohongshu automation ---
    let lastBrowseResults: Post[] = [];

    async function browse_home_feed(params: { scroll_count?: number, collect_posts?: boolean }) {
        const { scroll_count = 5, collect_posts = false } = params;
        const posts: Post[] = [];
        console.log(`Starting the browse, scrolls: ${scroll_count}, collect posts: ${collect_posts}`);

        for (let i = 0; i < scroll_count; i++) {
            console.log(`Scroll ${i + 1}...`);

            if (collect_posts) {
                const currentPage = await UINode.getCurrentPage();

                const searchScopeNode = currentPage;
                console.log("Looking for posts across the whole page.");

                // For debugging, collect every FrameLayout first and print its contentDesc
                const allFrameLayouts = searchScopeNode.findAll(n => n.className === 'FrameLayout');
                console.log(`[debug] Found ${allFrameLayouts.length} FrameLayout nodes in the search range.`);
                for (const frame of allFrameLayouts) {
                    if (frame.contentDesc) {
                        console.log(`[debug] FrameLayout contentDesc: "${frame.contentDesc}"`);
                    }
                }

                // Now filter the real post nodes
                const postNodes = allFrameLayouts.filter(n =>
                    n.contentDesc && n.contentDesc.includes(' 来自')
                );

                console.log(`Found ${postNodes.length} posts in this pass.`);

                for (const postNode of postNodes) {
                    const desc = postNode.contentDesc;
                    if (desc) {
                        try {
                            const parts = desc.split(' 来自');
                            if (parts.length > 1) {
                                const authorAndLikesStr = parts.pop()!.trim();
                                let title = parts.join(' 来自').trim();

                                // Strip the "note" or "video" prefix, including spaces or newlines in between
                                title = title.replace(/^(?:笔\s*记|视\s*频)\s*/, '');

                                const words = authorAndLikesStr.split(/\s+/);
                                if (words.length > 0) {
                                    const likesWithSuffix = words.pop();
                                    const author = words.join(' ');

                                    if (title && likesWithSuffix && likesWithSuffix.endsWith('赞')) {
                                        const post = {
                                            title,
                                            author: author || "unknown author",
                                            likes: likesWithSuffix.replace('赞', '').trim()
                                        };

                                        if (!posts.some(p => p.title === post.title && p.author === post.author)) {
                                            console.log(` -> collected new post: ${post.title} | author: ${post.author} | likes: ${post.likes}`);
                                            posts.push(post);
                                        }
                                    }
                                }
                            }
                        } catch (e) {
                            console.log(`Exception while parsing: "${desc}"`, e);
                        }
                    }
                }
            }

            await Tools.UI.swipe(500, 1800, 500, 500); // swipe from bottom to top
            await Tools.System.sleep(2500); // wait for new content to load
        }

        console.log(`Browse finished, collected ${posts.length} unique posts.`);
        return createResponse(true, "Browsed the home feed", { posts: posts });
    }

    async function search_content(params: { keyword: string; search_type?: string }): Promise<ToolResponse> {
        const { keyword, search_type = "comprehensive" } = params;
        console.log(`Search: ${keyword}, type: ${search_type}`);

        // Make sure Xiaohongshu is in the foreground
        if (!await ensureMain()) {
            return createResponse(false, "Could not launch or switch to Xiaohongshu");
        }

        // 1. Tap the search icon in the top right corner of the home page
        let page = await UINode.getCurrentPage();
        const searchIcon = page.findByContentDesc("搜索");

        if (!searchIcon) {
            return createResponse(false, "Could not find an icon with the '搜索' contentDesc on the home page");
        }
        await searchIcon.click();
        await Tools.System.sleep(2000); // wait for the search page to load

        // 2. On the search page, find the input field and type the text
        page = await UINode.getCurrentPage();
        const searchInput = page.findByClass("EditText");

        if (!searchInput) {
            return createResponse(false, "Could not find the input field on the search page");
        }

        await searchInput.click();
        await Tools.System.sleep(1000);
        await Tools.UI.setText(keyword);
        await Tools.System.sleep(500);

        // 3. Tap the search button
        page = await UINode.getCurrentPage();
        const searchButtons = page.findAllByText("搜索");
        const searchButton = searchButtons.at(-1); // the real search button is usually the last one

        if (!searchButton) {
            console.log("No button with the text '搜索', trying the enter key");
            await Tools.UI.pressKey("KEYCODE_ENTER");
        } else {
            await searchButton.click();
        }
        await Tools.System.sleep(3000); // wait for the results to load

        // Apply the search type filter
        if (search_type !== "comprehensive") {
            await applySearchFilter(search_type);
        }

        // Collect the search results
        const results = await getSearchResults();

        return createResponse(true, `Found ${results.length} related results`, {
            keyword: keyword,
            search_type: search_type,
            results: results.map(({ element, ...rest }) => rest), // drop the element property
            result_count: results.length
        });
    }

    async function applySearchFilter(filterType: string): Promise<void> {
        console.log(`Applying the search filter: ${filterType}`);

        const page = await UINode.getCurrentPage();
        let filterButton;

        switch (filterType) {
            case "note":
                filterButton = page.findByText("笔记");
                break;
            case "user":
                filterButton = page.findByText("用户");
                break;
            case "topic":
                filterButton = page.findByText("话题");
                break;
        }

        if (filterButton) {
            await filterButton.click();
            await Tools.System.sleep(2000);
        }
    }

    function extractPostInfoFromNode(node: UINode, index: number): PostInfo | null {
        // Improved video post filtering
        const relativeLayout = node.findByClass("RelativeLayout");
        if (relativeLayout) {
            const directImageViews = relativeLayout.children.filter(child => child.className === "ImageView");
            if (directImageViews.length > 1) {
                // console.log("Video post detected (several direct ImageView children), skipped.");
                return null;
            }
        }

        const allTextViews = node.findAllByClass("TextView");

        // Filter out ads
        if (allTextViews.some(tv => tv.text === "广告")) {
            // console.log("Ad detected, skipped.")

            return null;
        }

        if (allTextViews.length < 2) return null; // a title and other information are required

        // 1. Find the title: usually the longest text
        const sortedByLength = [...allTextViews].sort((a, b) => (b.text?.length || 0) - (a.text?.length || 0));
        const titleNode = sortedByLength[0];
        if (!titleNode || !titleNode.text || titleNode.text.length < 5) return null;
        const title = titleNode.text;

        const otherTextViews = allTextViews.filter(tv => tv !== titleNode);

        // 2. Find the like count: digits, optionally with the "万" multiplier
        const likesRegex = /^\s*\d+(\.\d+)?\s*万?\s*$/;
        const likesNode = otherTextViews.find(tv => tv.text && likesRegex.test(tv.text.trim()));
        const likes = likesNode?.text?.trim() || "unknown";

        // 3. Find the author: neither the like count nor the date
        const dateRegex = /^\d{2,4}-\d{2}(-\d{2})?$/;
        const authorNode = otherTextViews.find(tv =>
            tv.text &&
            tv !== likesNode &&
            !dateRegex.test(tv.text.trim())
        );
        const author = authorNode?.text?.trim() || "unknown author";

        if (title === author) {
            return null;
        }

        return {
            index,
            title,
            author,
            likes,
            element: node,
        };
    }


    async function getSearchResults(desiredCount: number = 15): Promise<PostInfo[]> {
        const results: PostInfo[] = [];
        const seenTitles = new Set<string>();

        const maxScrolls = 5;
        let lastResultCount = -1;
        let scrollCount = 0;

        for (let i = 0; i < maxScrolls && results.length < desiredCount; i++) {
            const page = await UINode.getCurrentPage();
            const resultsContainer = page.findByClass("RecyclerView");

            if (!resultsContainer) {
                console.log("Search result container (RecyclerView) not found");
                if (i === 0) return [];
                else break;
            }

            for (const item of resultsContainer.children) {
                const postInfo = extractPostInfoFromNode(item, results.length + 1);
                if (postInfo && !seenTitles.has(postInfo.title)) {
                    seenTitles.add(postInfo.title);
                    results.push(postInfo);
                    if (results.length >= desiredCount) break;
                }
            }

            if (results.length >= desiredCount) break;

            if (results.length === lastResultCount) {
                console.log("Scrolling produced no new results, stopping");
                break;
            }
            lastResultCount = results.length;

            await Tools.UI.swipe(540, 1500, 540, 800);
            await Tools.System.sleep(2000);
            scrollCount++;
        }

        console.log(`Scrolling back up ${scrollCount} times.`);
        for (let i = 0; i < scrollCount; i++) {
            await Tools.UI.swipe(540, 800, 540, 1550);
            await Tools.System.sleep(1000);
        }
        return results;
    }

    async function view_post(params: { post_title?: string; post_index?: number }): Promise<ToolResponse> {
        const { post_title, post_index } = params;

        if (!post_title && !post_index) {
            return createResponse(false, "Provide a post title or index");
        }

        console.log(`Trying to open the post - title: "${post_title}", index: ${post_index}`);

        let targetPost: { title: string; item: UINode } | null = null;
        let currentIndex = 0;
        const seenTitles = new Set<string>();
        const maxScrolls = 5;

        for (let i = 0; i < maxScrolls; i++) {
            const page = await UINode.getCurrentPage();
            const resultsContainer = page.findByClass("RecyclerView");

            if (!resultsContainer) {
                if (i === 0) return createResponse(false, "Post list container (RecyclerView) not found");
                else break;
            }

            for (const item of resultsContainer.children) {
                const postInfo = extractPostInfoFromNode(item, 0); // index doesn't matter here
                if (postInfo && !seenTitles.has(postInfo.title)) {
                    seenTitles.add(postInfo.title);
                    currentIndex++;

                    let shouldClick = false;
                    if (post_index && currentIndex === post_index) {
                        shouldClick = true;
                    } else if (post_title && postInfo.title.includes(post_title)) {
                        shouldClick = true;
                    }

                    if (shouldClick) {
                        targetPost = { title: postInfo.title, item: postInfo.element };
                        break;
                    }
                }
            }

            if (targetPost) break;

            await Tools.UI.swipe(540, 1500, 540, 800);
            await Tools.System.sleep(2000);
        }


        if (targetPost) {
            await targetPost.item.click();
            await Tools.System.sleep(3000); // wait for the post detail page to load
            let res = await get_post_info({});

            return createResponse(true, `Opened the post and loaded its content: "${targetPost.title}"`, res);
        } else {
            return createResponse(false, "The requested post was not found", { post_title, post_index });
        }
    }

    async function isInPostDetail(): Promise<boolean> {
        const page = await UINode.getCurrentPage();
        // Elements that only exist on the post detail page
        const likeButton = page.findByContentDesc("点赞") ||
            page.findByText("赞") ||
            page.find(n => n.contentDesc && n.contentDesc.includes("点赞"));
        const commentButton = page.findByContentDesc("评论") ||
            page.findByText("评论") ||
            page.find(n => n.contentDesc && n.contentDesc.includes("评论"));

        return !!(likeButton || commentButton);
    }

    async function findLikeButton(): Promise<UINode | null> {
        const page = await UINode.getCurrentPage();
        const button = page.findByContentDesc("点赞") ||
            page.findByText("赞") ||
            page.find(n => n.contentDesc && n.contentDesc.includes("点赞"));
        return button || null;
    }

    async function findCollectButton(): Promise<UINode | null> {
        const page = await UINode.getCurrentPage();
        const button = page.findByContentDesc("收藏") ||
            page.findByText("收藏") ||
            page.find(n => n.contentDesc && n.contentDesc.includes("收藏"));
        return button || null;
    }

    async function findCommentButton(): Promise<UINode | null> {
        const page = await UINode.getCurrentPage();
        const button = page.findByContentDesc("评论") ||
            page.findByText("评论") ||
            page.find(n => n.contentDesc && n.contentDesc.includes("评论"));
        return button || null;
    }

    async function like_post(params: {}): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }

        console.log("Liking the post");

        const likeButton = await findLikeButton();

        if (likeButton) {
            await likeButton.click();
            await Tools.System.sleep(1000);
            return createResponse(true, "Post liked");
        } else {
            return createResponse(false, "Like button not found");
        }
    }

    async function collect_post(params: { collection_name?: string }): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }

        const { collection_name } = params;
        console.log(`Saving the post to: ${collection_name || "default collection"}`);

        const collectButton = await findCollectButton();

        if (collectButton) {
            await collectButton.click();
            await Tools.System.sleep(2000);

            // If a collection name was given, try to select it
            if (collection_name) {
                const collectionPage = await UINode.getCurrentPage();
                const targetCollection = collectionPage.findByText(collection_name);
                if (targetCollection) {
                    await targetCollection.click();
                    await Tools.System.sleep(1000);
                }
            }

            return createResponse(true, "Post saved", { collection_name });
        } else {
            return createResponse(false, "Save button not found", { collection_name });
        }
    }

    async function follow_user(params: {}): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }

        console.log("Following the user");

        const page = await UINode.getCurrentPage();
        const followButton = page.findByText("关注");

        if (followButton) {
            await followButton.click();
            await Tools.System.sleep(1000);
            return createResponse(true, "User followed");
        } else {
            return createResponse(false, "Follow button not found or already following");
        }
    }
    async function unfollow_user(params: {}): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }

        console.log("Unfollowing the user");

        const page = await UINode.getCurrentPage();
        const followButton = page.findByText("已关注");

        if (followButton) {
            await followButton.click();
            await Tools.System.sleep(1000);
            (await UINode.getCurrentPage()).findByText("不再关注")?.click();

            return createResponse(true, "User unfollowed");
        } else {
            return createResponse(false, "Unfollow entry not found or already not following");
        }
    }

    async function comment_post(params: { comment_text: string }): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }

        const { comment_text } = params;
        console.log(`Posting a comment: ${comment_text}`);

        const page = await UINode.getCurrentPage();
        const commentBox = page.findByContentDesc("评论框")

        if (commentBox) {
            await commentBox.click();
            await Tools.System.sleep(1000);

            // Type the comment
            await Tools.UI.setText(comment_text);
            await Tools.System.sleep(500);

            // Find the send button
            const sendButton = (await UINode.getCurrentPage()).findByText("发送")

            if (sendButton) {
                await sendButton.click();
                await Tools.System.sleep(2000);
                return createResponse(true, "Comment posted", { comment_text });
            } else {
                return createResponse(false, "Send button not found", { comment_text });
            }
        } else {
            return createResponse(false, "Comment input box not found", { comment_text });
        }
    }

    async function get_post_info(params: GetPostInfoParams): Promise<ToolResponse> {
        if (!await isInPostDetail()) {
            return createResponse(false, "Not on a post detail page");
        }
        console.log("Reading the post information...");

        // Initial scroll to load content below the media
        await Tools.UI.swipe(540, 1600, 540, 1000);
        await Tools.System.sleep(1500);

        const page = await UINode.getCurrentPage();

        const postInfo: {
            title: string;
            author: string;
            content: string;
            like_count: string;
            comment_count: string;
            collect_count: string;
            publish_date: string;
            comments: Comment[];
        } = {
            title: "unknown",
            author: "unknown",
            content: "",
            like_count: "unknown",
            comment_count: "unknown",
            collect_count: "unknown",
            publish_date: "unknown",
            comments: [],
        };

        // 1. Parse static information first
        const authorButton = page.find(n => n.contentDesc && n.contentDesc.startsWith("作者,"));
        let authorTextView: UINode | undefined;
        if (authorButton) {
            authorTextView = authorButton.findByClass("TextView") ?? undefined;
            if (authorTextView && authorTextView.text) {
                postInfo.author = authorTextView.text;
            } else if (authorButton.contentDesc) {
                const parts = authorButton.contentDesc.split(',');
                if (parts.length > 1) {
                    postInfo.author = parts[1].trim();
                }
            }
        }

        const allNodesWithDesc = page.findAll(n => !!n.contentDesc);
        const dateNode = allNodesWithDesc.find(n => n.contentDesc && /^\d{2}-\d{2}$/.test(n.contentDesc.trim()));
        if (dateNode && dateNode.contentDesc) {
            postInfo.publish_date = dateNode.contentDesc.trim();
        }

        const findCountFromButton = (button: UINode | null): string => {
            if (!button) return "unknown";
            if (button.contentDesc) {
                const match = button.contentDesc.match(/(\d+(\.\d+)?[万wW]?)/);
                if (match && match[1]) return match[1];
            }
            const countNode = button.findByClass("TextView");
            if (countNode && countNode.text && /^\d+(\.\d+)?[万wW]?$/.test(countNode.text.trim())) {
                return countNode.text.trim();
            }
            return "unknown";
        };

        postInfo.like_count = findCountFromButton(await findLikeButton());
        postInfo.comment_count = findCountFromButton(await findCommentButton());
        postInfo.collect_count = findCountFromButton(await findCollectButton());

        // 2. Identify comment section to isolate title/content
        const allRecyclerViews = page.findAllByClass("RecyclerView");
        const commentListInitial = allRecyclerViews.find(rv => {
            const parent = rv.parent;
            return !(parent && parent.className === 'FrameLayout' && parent.contentDesc && (parent.contentDesc.includes("图片") || parent.contentDesc.includes("视频")));
        });

        // 3. Extract title and content
        const commentTextViews = new Set(commentListInitial ? commentListInitial.findAllByClass("TextView") : []);
        const allTextViews = page.findAllByClass("TextView");

        const mainTextViews = allTextViews.filter(tv => {
            return tv && !commentTextViews.has(tv);
        });

        const ignoredTexts = new Set(['关注', '赞', '评论', '收藏', '翻译', '说点什么...', postInfo.author]);
        if (postInfo.author === 'unknown') {
            ignoredTexts.delete('unknown');
        }

        const contentTextNodes = mainTextViews.filter(tv => {
            if (!tv.text) return false;
            const text = tv.text.trim();
            return text.length > 0 && !ignoredTexts.has(text) && !/^\d+(\.\d+)?[万wW]?$/.test(text) && tv !== authorTextView;
        });

        if (contentTextNodes.length > 0) {
            postInfo.title = contentTextNodes[0].text!.trim();
            if (contentTextNodes.length > 1) {
                postInfo.content = contentTextNodes.slice(1).map(tv => tv.text!.trim()).join('\n');
            }
        }

        // 4. Scroll and parse comments iteratively
        console.log("Scrolling and parsing the comments...");
        const seenComments = new Set<string>();
        let stableScrolls = 0;
        const maxScrolls = 10;

        for (let i = 0; i < maxScrolls; i++) {
            const currentCommentCount = postInfo.comments.length;
            const currentPage = await UINode.getCurrentPage();

            const commentList = currentPage.findAllByClass("RecyclerView").find(rv => {
                const parent = rv.parent;
                return !(parent && parent.className === 'FrameLayout' && parent.contentDesc && (parent.contentDesc.includes("图片") || parent.contentDesc.includes("视频")));
            });

            if (commentList) {
                for (const item of commentList.children) {
                    if (postInfo.comments.length >= 20) break;

                    const textViews = item.findAllByClass("TextView");
                    if (textViews.length < 2) continue;

                    const comment: Comment = { author: "unknown", content: "unknown", likes: "0", date: "unknown" };

                    const likesRegex = /^\d+(\.\d+)?[万wW]?$/;
                    const likesNode = item.find(n => n.className === 'TextView' && n.text && likesRegex.test(n.text));
                    comment.likes = likesNode?.text ?? "0";

                    const contentCandidates = textViews.filter(tv => tv.text && tv !== likesNode);
                    if (contentCandidates.length === 0) continue;

                    contentCandidates.sort((a, b) => (b.text?.length ?? 0) - (a.text?.length ?? 0));

                    let contentText = contentCandidates[0].text ?? "";
                    const authorNode = contentCandidates.length > 1 ? contentCandidates[1] : undefined;

                    comment.author = authorNode?.text?.replace("作者", "").trim() || "unknown";

                    const dateRegex = /(\d{2}-\d{2}( \d{2}:\d{2})?|\d+天前|昨天 \d{2}:\d{2})/;
                    let dateMatch = contentText.match(dateRegex);
                    if (dateMatch) {
                        comment.date = dateMatch[0];
                        comment.content = contentText.replace(dateRegex, ' ').replace(/回复$/, '').trim();
                    } else {
                        comment.content = contentText.replace(/回复$/, '').trim();
                    }

                    if (comment.content.startsWith(comment.author)) {
                        comment.content = comment.content.substring(comment.author.length).trim();
                    }

                    if (comment.content === comment.author || !comment.content) continue;

                    const uniqueKey = `${comment.author}:${comment.content}`;
                    if (comment.content && comment.content !== "unknown" && !seenComments.has(uniqueKey)) {
                        seenComments.add(uniqueKey);
                        postInfo.comments.push(comment);
                    }
                }
            }

            if (postInfo.comments.length >= 20) {
                console.log("Collected 20 comments, stopping the scroll.");
                break;
            }

            if (postInfo.comments.length === currentCommentCount) {
                stableScrolls++;
                if (stableScrolls >= 2) {
                    console.log("Two scrolls produced no new comments, stopping.");
                    break;
                }
            } else {
                stableScrolls = 0;
            }

            console.log(`Scroll ${i + 1}/${maxScrolls}... comments so far: ${postInfo.comments.length}`);
            await Tools.UI.swipe(540, 1600, 540, 800);
            await Tools.System.sleep(2000);
        }

        return createResponse(true, "Post information read", { post_info: postInfo });
    }

    async function publish_post(params: { content_text: string; image_paths?: string; tags?: string; location?: string }): Promise<ToolResponse> {
        const { content_text, image_paths, tags, location } = params;

        console.log(`Publishing the post: ${content_text.substring(0, 20)}...`);

        // Make sure Xiaohongshu is in the foreground
        if (!await ensureMain()) {
            return createResponse(false, "Could not launch or switch to Xiaohongshu");
        }

        // Tap the publish button, usually in the middle of the bottom navigation bar
        const page = await UINode.getCurrentPage();
        const publishButton = page.findByText("发布") ||
            page.findByText("+") ||
            page.findByContentDesc("发布");

        if (!publishButton) {
            return createResponse(false, "Publish button not found");
        }

        await publishButton.click();
        await Tools.System.sleep(3000);

        // Choose the publish type when needed
        const noteOption = (await UINode.getCurrentPage()).findByText("笔记") ||
            (await UINode.getCurrentPage()).findByText("图文");
        if (noteOption) {
            await noteOption.click();
            await Tools.System.sleep(2000);
        }

        // Add the images when paths were provided
        if (image_paths) {
            const imagePaths = image_paths.split(',');
            for (const imagePath of imagePaths) {
                // This has to follow the real image picker flow
                console.log(`Adding image: ${imagePath.trim()}`);
                // The real flow opens the gallery and picks the images
            }
        }

        // Type the text content
        const pageForInput = await UINode.getCurrentPage();
        const textInput = pageForInput.findByClass("EditText") ||
            pageForInput.findByText("分享你的生活...");

        if (textInput) {
            await textInput.click();
            await Tools.System.sleep(1000);
            await Tools.UI.setText(content_text);
            await Tools.System.sleep(1000);
        }

        // Add the topic tags
        if (tags) {
            const tagList = tags.split(',');
            for (const tag of tagList) {
                const tagText = tag.trim();
                if (tagText) {
                    // Append the topic tags at the end of the text
                    await Tools.UI.setText(` #${tagText}`);
                    await Tools.System.sleep(500);
                }
            }
        }

        // Add the location
        if (location) {
            const locationButton = (await UINode.getCurrentPage()).findByText("添加地点");
            if (locationButton) {
                await locationButton.click();
                await Tools.System.sleep(2000);
                // Search for the location and pick it
                await Tools.UI.setText(location);
                await Tools.System.sleep(1000);
                const firstLocation = (await UINode.getCurrentPage()).findByClass("TextView");
                if (firstLocation && firstLocation.text && firstLocation.text.includes(location)) {
                    await firstLocation.click();
                    await Tools.System.sleep(1000);
                }
            }
        }

        // Publish the post
        const finalPublishButton = (await UINode.getCurrentPage()).findByText("发布");

        if (finalPublishButton) {
            await finalPublishButton.click();
            await Tools.System.sleep(5000); // wait for publishing to finish

            return createResponse(true, "Post published", {
                content_text: content_text,
                image_paths: image_paths,
                tags: tags,
                location: location
            });
        } else {
            return createResponse(false, "Final publish button not found", {
                content_text: content_text
            });
        }
    }

    async function navigate_to_home(params: {}): Promise<ToolResponse> {
        console.log("Navigating to the home page");

        if (await ensureMain()) {
            const page = await UINode.getCurrentPage();
            const homeTab = page.findByText("首页");
            if (homeTab) {
                await homeTab.click();
                await Tools.System.sleep(1000);
            }
            return createResponse(true, "Navigated to the home page");
        } else {
            return createResponse(false, "Could not navigate to the home page");
        }
    }

    async function navigate_to_profile(params: {}): Promise<ToolResponse> {
        console.log("Navigating to the profile page");

        if (await ensureMain()) {
            const page = await UINode.getCurrentPage();
            const profileTab = page.findByText("我") ||
                page.findByText("个人主页");
            if (profileTab) {
                await profileTab.click();
                await Tools.System.sleep(2000);
                return createResponse(true, "Navigated to the profile page");
            } else {
                return createResponse(false, "Profile tab not found");
            }
        } else {
            return createResponse(false, "Could not navigate to the profile page");
        }
    }

    async function navigate_to_search(params: {}): Promise<ToolResponse> {
        console.log("Navigating to the search page");

        if (await ensureMain()) {
            const page = await UINode.getCurrentPage();
            const searchTab = page.findByText("搜索") ||
                page.findByContentDesc("搜索");

            if (searchTab) {
                await searchTab.click();
                await Tools.System.sleep(1500);
                return createResponse(true, "Navigated to the search page");
            } else {
                // Try tapping the search area at the top
                await Tools.UI.tap(540, 200);
                await Tools.System.sleep(1500);
                return createResponse(true, "Search page opened");
            }
        } else {
            return createResponse(false, "Could not navigate to the search page");
        }
    }

    async function navigate_to_publish(params: {}): Promise<ToolResponse> {
        console.log("Navigating to the publish page");

        if (await ensureMain()) {
            const page = await UINode.getCurrentPage();
            const publishTab = page.findByText("发布") ||
                page.findByText("+");

            if (publishTab) {
                await publishTab.click();
                await Tools.System.sleep(2000);
                return createResponse(true, "Navigated to the publish page");
            } else {
                return createResponse(false, "Publish button not found");
            }
        } else {
            return createResponse(false, "Could not navigate to the publish page");
        }
    }

    async function back_to_feed(params: {}): Promise<ToolResponse> {
        console.log("Returning from the post detail page to the feed");

        if (await isInPostDetail()) {
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(2000);
            return createResponse(true, "Back on the feed list");
        } else {
            return createResponse(true, "Not on a post detail page, nothing to go back from");
        }
    }

    async function wrapToolExecution<P>(func: (params: P) => Promise<ToolResponse | void>, params: P) {
        try {
            const result = await func(params);
            if (result) {
                complete(result);
            } else {
                complete({ success: true, message: "The operation completed without returning data." });
            }
        } catch (error) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error instanceof Error ? error.message : String(error)}`,
            });
        }
    }

    async function main(params: {}): Promise<void> {
        console.log("=== Xiaohongshu assistant self-test ===");
        console.log("Testing the search...");
        // let res = await search_content({ keyword: "food" });
        // console.log(JSON.stringify(res, null, 2));

        // if (res.success && (res.result_count as number) > 0) {
        //     console.log("Testing the post viewer...");
        //     let view_res = await view_post({ post_index: 10 });
        //     console.log(JSON.stringify(view_res, null, 2));
        // } else {
        //     console.log("The search returned nothing, skipping the post viewer test.");
        // }
        console.log(JSON.stringify(await get_post_info({}), null, 2));
    }

    // Tool parameter interfaces
    interface BrowseHomeFeedParams { scroll_count?: number; collect_posts?: boolean; }
    interface SearchContentParams { keyword: string; search_type?: string; }
    interface ViewPostParams { post_title?: string; post_index?: number; }
    interface LikePostParams { }
    interface CollectPostParams { collection_name?: string; }
    interface FollowUserParams { }
    interface UnfollowUserParams { }
    interface CommentPostParams { comment_text: string; }
    interface GetPostInfoParams { }
    interface PublishPostParams { content_text: string; image_paths?: string; tags?: string; location?: string; }
    interface NavigateToHomeParams { }
    interface NavigateToProfileParams { }
    interface NavigateToSearchParams { }
    interface NavigateToPublishParams { }
    interface BackToFeedParams { }
    interface MainParams { }

    // Export every tool
    return {
        browse_home_feed: async (params: BrowseHomeFeedParams) => await wrapToolExecution(browse_home_feed, params),
        search_content: async (params: SearchContentParams) => await wrapToolExecution(search_content, params),
        view_post: async (params: ViewPostParams) => await wrapToolExecution(view_post, params),
        like_post: async (params: LikePostParams) => await wrapToolExecution(like_post, params),
        collect_post: async (params: CollectPostParams) => await wrapToolExecution(collect_post, params),
        follow_user: async (params: FollowUserParams) => await wrapToolExecution(follow_user, params),
        unfollow_user: async (params: UnfollowUserParams) => await wrapToolExecution(unfollow_user, params),
        comment_post: async (params: CommentPostParams) => await wrapToolExecution(comment_post, params),
        get_post_info: async (params: GetPostInfoParams) => await wrapToolExecution(get_post_info, params),
        publish_post: async (params: PublishPostParams) => await wrapToolExecution(publish_post, params),
        navigate_to_home: async (params: NavigateToHomeParams) => await wrapToolExecution(navigate_to_home, params),
        navigate_to_profile: async (params: NavigateToProfileParams) => await wrapToolExecution(navigate_to_profile, params),
        navigate_to_search: async (params: NavigateToSearchParams) => await wrapToolExecution(navigate_to_search, params),
        navigate_to_publish: async (params: NavigateToPublishParams) => await wrapToolExecution(navigate_to_publish, params),
        back_to_feed: async (params: BackToFeedParams) => await wrapToolExecution(back_to_feed, params),
        main: async (params: MainParams) => await wrapToolExecution(main, params),
    };
})();

// Exported one by one so they can be called from outside
exports.browse_home_feed = XiaohongshuAssistant.browse_home_feed;
exports.search_content = XiaohongshuAssistant.search_content;
exports.view_post = XiaohongshuAssistant.view_post;
exports.like_post = XiaohongshuAssistant.like_post;
exports.collect_post = XiaohongshuAssistant.collect_post;
exports.follow_user = XiaohongshuAssistant.follow_user;
exports.unfollow_user = XiaohongshuAssistant.unfollow_user;
exports.comment_post = XiaohongshuAssistant.comment_post;
exports.get_post_info = XiaohongshuAssistant.get_post_info;
exports.publish_post = XiaohongshuAssistant.publish_post;
exports.navigate_to_home = XiaohongshuAssistant.navigate_to_home;
exports.navigate_to_profile = XiaohongshuAssistant.navigate_to_profile;
exports.navigate_to_search = XiaohongshuAssistant.navigate_to_search;
exports.navigate_to_publish = XiaohongshuAssistant.navigate_to_publish;
exports.back_to_feed = XiaohongshuAssistant.back_to_feed;
exports.main = XiaohongshuAssistant.main; 