/*
METADATA
{
    // Baidu Maps assistant
    name: "Automatic_baiduMap_assistant",
    display_name: {
      en: "Baidu Map Automation Assistant"
    }description: { en: "Advanced Baidu Maps assistant powered by UI automation. Supports place search, navigation/route planning, and nearby discovery, enabling AI-driven location services. Useful for trip planning, information lookup, and Q&A." },
 
    // Tools in this package
    category: "Automatic"
    tools: [
        {
            name: "workflow_guide",
            description: { en: "Workflow guide for the Baidu Maps assistant. For complex tasks, combine tools in this order:\n1. **Search**: use `search_location` to find places/restaurants/companies (starting point for most tasks).\n2. **Select**: if `search_location` returns multiple results, use `select_location_from_list` to pick one from the list.\n3. **Navigate**: after a unique result is found or selected, use `go_to_location` to plan a route.\n4. **Nearby**: use `search_nearby` to find facilities near your current location or a specified place.\n- **Go home anytime**: use `navigate_to_home` to return to the map home screen." }
            parameters: []
            advice: true
        },
        {
            name: "search_location",
            description: { en: "Search places, restaurants, companies, and other POIs in Baidu Maps." },
            parameters: [
                {
                    name: "keyword",
                    description: { en: "Keyword of the place to search for." },
                    type: "string",
                    required: true
                }
            ]
        },
        {
            name: "get_directions",
            description: { en: "Plan a route from a start point to a destination." },
            parameters: [
                {
                    name: "start_point",
                    description: { en: "Route start point (default: 'My location')." },
                    type: "string",
                    required: false
                },
                {
                    name: "end_point",
                    description: { en: "Route destination." },
                    type: "string",
                    required: true
                },
                {
                    name: "transport_mode",
                    description: { en: "Transport mode: driving, transit, walking, cycling." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "select_location_from_list",
            description: { en: "Select a place from the result list returned by `search_location`." },
            parameters: [
                {
                    name: "keyword",
                    description: { en: "Keyword to match the place name to select." },
                    type: "string",
                    required: false
                },
                {
                    name: "index",
                    description: { en: "Index of the item in the list (1-based)." },
                    type: "number",
                    required: false
                }
            ]
        },
        {
            name: "go_to_location",
            description: { en: "On the place detail page, tap \"Go\" (到这去) to start navigation/route planning. You can optionally select a transport mode." },
            parameters: [
                {
                    name: "transport_mode",
                    description: { en: "Transport mode tab label in the app (e.g., 新能源, 驾车, 打车, 公共交通, 代驾, 骑行, 步行, 拼车, 飞机, 火车, 客车, 摩托车)." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "search_nearby",
            description: { en: "Search places around a center point." },
            parameters: [
                {
                    name: "keyword",
                    description: { en: "Nearby keyword (e.g., bank, gas station)." },
                    type: "string",
                    required: true
                },
                {
                    name: "center_point",
                    description: { en: "Center point for the search (default: 'My location')." },
                    type: "string",
                    required: false
                }
            ]
        },
        {
            name: "navigate_to_home",
            description: { en: "Return to the Baidu Maps home screen." },
            parameters: []
        },
        {
            name: "activate_voice_assistant",
            description: { en: "Tap the voice search button on the home screen to launch the Xiaodu voice assistant." },
            parameters: []
        }
    ]
}*/
/*
  NOTE ON THE CHINESE LITERALS IN THIS FILE
  Baidu Maps is a Chinese-language app. The remaining Chinese strings are the exact labels the app
  renders and are matched against the live UI ("到这去" = Go, "驾车" = driving, "公共交通" = public
  transport, "打车" = taxi, "订酒店" = book a hotel, "搜索" = search) or are transport-mode values
  passed straight into that lookup. Translating them would break every tool in this package.
  Comments, logs and result messages are English.
*/


interface Array<T> {
    at(index: number): T | undefined;
}

const BaiduMapAssistant = (function () {

    // Add Array.prototype.at support
    if (!Array.prototype.at) {
        Object.defineProperty(Array.prototype, 'at', {
            value: function (index: number) {
                if (index < 0) {
                    index += this.length;
                }
                return this[index];
            },
            enumerable: false,
            configurable: true,
            writable: true
        });
    }

    // Baidu Maps package name
    const BAIDU_MAP_PACKAGE = "com.baidu.BaiduMap";
    const MAIN_ACTIVITY = "com.baidu.baidumaps.MapsActivity";

    // Helper to create response objects
    function createResponse(success: boolean, message: string, data: object | string = {}) {
        if (typeof data === 'string') {
            return { success, message, data };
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

    async function isOnMainPage(): Promise<boolean> {
        const page = await UINode.getCurrentPage();
        // Check for the presence of key elements that indicate the main map screen.
        const drivingButton = page.findByText("驾车");
        const transitButton = page.findByText("公共交通");
        const taxiButton = page.findByText("打车");
        const hotelButton = page.findByText("订酒店");

        if (drivingButton && transitButton && taxiButton && hotelButton) {
            console.log("Detected Baidu Map main page by key elements.");
            return true;
        }
        console.log("Not on main page, key elements not found.");
        return false;
    }

    async function ensureMain(packageName: string = BAIDU_MAP_PACKAGE): Promise<boolean> {
        let pageInfo = await Tools.UI.getPageInfo();

        // 1. If not in the correct app, start it.
        if (pageInfo.packageName !== packageName) {
            console.log(`Not in the correct app. Current: ${pageInfo.packageName}. Starting ${packageName}.`);
            await Tools.System.startApp(packageName);
            await Tools.System.sleep(5000); // Wait for app to load
            pageInfo = await Tools.UI.getPageInfo(); // Re-check page info
            if (pageInfo.packageName !== packageName) {
                console.error(`Failed to start ${packageName}.`);
                return false;
            }
        }

        // 2. Check if we are already on the main page.
        if (await isOnMainPage()) {
            console.log("Already on the main page.");
            return true;
        }

        // 3. If not on the main page, try pressing back up to 4 times.
        console.log("Not on the main page. Attempting to go back.");
        for (let i = 0; i < 4; i++) {
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(1000); // Wait for UI to settle

            pageInfo = await Tools.UI.getPageInfo();
            // If we have exited the app, stop trying.
            if (pageInfo.packageName !== packageName) {
                console.log("Exited the app while trying to go back.");
                break; // Exit the loop, will proceed to restart
            }

            if (await isOnMainPage()) {
                console.log(`Successfully returned to main page on attempt ${i + 1}.`);
                return true;
            }
        }

        // 4. If pressing back failed, perform a full app restart.
        console.log("Pressing back failed or exited app. Performing a full app restart.");
        await Tools.System.stopApp(packageName);
        await Tools.System.sleep(1000);
        await Tools.System.startApp(packageName);
        await Tools.System.sleep(5000); // Longer wait for cold start

        pageInfo = await Tools.UI.getPageInfo();
        if (pageInfo.packageName !== packageName) {
            console.error(`Failed to restart ${packageName}.`);
            return false;
        }

        if (await isOnMainPage()) {
            console.log("Successfully reached main page after restart.");
            return true;
        }

        console.error(`Failed to navigate to the main page of ${packageName} even after restart.`);
        return false;
    }

    async function search_location(params: { keyword: string }): Promise<any> {
        const { keyword } = params;
        console.log(`Searching for location: ${keyword}`);

        // Make sure Baidu Maps is in the foreground
        if (!await ensureMain()) {
            return createResponse(false, "Could not launch or switch to Baidu Maps");
        }

        await Tools.System.sleep(2000); // wait for the home page to finish loading

        // Find and tap the search box
        const page = await UINode.getCurrentPage();
        const searchBox = page.findById('serachbox_container');
        if (!searchBox) {
            return createResponse(false, "Could not find the search box on the map home page (ID: serachbox_container)");
        }
        await searchBox.click();
        await Tools.System.sleep(300);
        await Tools.UI.setText(keyword);
        await Tools.System.sleep(300);


        // Tap the search button
        const searchButton = (await UINode.getCurrentPage()).findByText("搜索");
        if (searchButton) {
            await searchButton.click();
        }

        await Tools.System.sleep(5000); // wait for the results to load

        // Swipe up so the full result list is visible; this is needed in some cases
        console.log("Swiping up so the result list is fully visible...");
        await Tools.UI.swipe(540, 1800, 540, 900); // swipe up from the bottom of the screen
        await Tools.System.sleep(1500); // wait for the animation to finish

        // Check whether the page shows a single result or a list
        const pageAfterSearch = await UINode.getCurrentPage();
        const listContainer = pageAfterSearch.findById("com.baidu.BaiduMap:id/talosListContainer");

        if (listContainer) {
            // Case 2: result list
            console.log("List container detected, parsing the result list...");
            const results = await get_map_search_results();

            return createResponse(true, `Found ${results.length} matching places. Use 'select_location_from_list' to pick one.`, {
                keyword: keyword,
                results: results.map(({ element, ...rest }) => rest), // drop the element property
                result_count: results.length
            });
        }

        const goToButton = pageAfterSearch.findByText("到这去");
        if (goToButton) {
            // Case 1: single result
            return createResponse(true, `Found a single result "${keyword}". You can now navigate with 'go_to_location'.`, { keyword });
        } else {
            return createResponse(false, `Searching for "${keyword}" produced neither a result list nor a single result.`);
        }
    }

    async function get_map_search_results(desiredCount: number = 20): Promise<any[]> {
        const results: any[] = [];
        const seenTitles = new Set<string>();
        const maxScrolls = 1;
        let lastResultCount = -1;

        for (let i = 0; i < maxScrolls; i++) {
            let page = await UINode.getCurrentPage();
            const resultsContainer = page.findById('com.baidu.BaiduMap:id/talosListContainer');
            if (!resultsContainer) {
                console.log("Search result container not found (ID: com.baidu.BaiduMap:id/talosListContainer)");
                break;
            }

            const recyclerView = resultsContainer.findByClass("RecyclerView");
            if (!recyclerView) {
                console.log("No RecyclerView inside the result container.");
                break;
            }

            // Locate each list item by its "Go" button
            const goToButtons = recyclerView.findAllByText("到这去");

            for (const button of goToButtons) {
                // Walk up to the parent that is a direct child of the RecyclerView
                const item = button.closest((node) =>
                    node.parent !== undefined && node.parent.equals(recyclerView)
                );
                if (!item) continue;

                const textViews = item.findAllByClass('TextView');
                const relevantTextViews = textViews.filter(tv => tv.text && tv.text.trim() !== '到这去' && tv.text.trim() !== '');

                if (relevantTextViews.length === 0) continue;

                // Sort by vertical position; the topmost text is usually the title
                relevantTextViews.sort((a, b) => {
                    try {
                        const [, y1a] = a.bounds!.match(/\[\d+,(\d+)\]/)!;
                        const [, y1b] = b.bounds!.match(/\[\d+,(\d+)\]/)!;
                        return parseInt(y1a) - parseInt(y1b);
                    } catch (e) {
                        return 0;
                    }
                });

                const title = relevantTextViews[0].text;
                if (!title || seenTitles.has(title)) {
                    continue;
                }
                seenTitles.add(title);

                // Use the text that looks like an address as the address
                const addressNode = relevantTextViews.find(tv =>
                    tv.text && (tv.text.includes('省') || tv.text.includes('市') || tv.text.includes('区') || tv.text.includes('路') || tv.text.includes('号'))
                );
                const address = addressNode ? addressNode.text : "N/A";

                results.push({
                    index: results.length + 1, // provisional index
                    title: title,
                    address: address,
                    element: item
                });
            }

            // De-duplicate before scrolling and check whether to stop
            const uniqueResults = Array.from(new Map(results.map(r => [r.title, r])).values());

            if (uniqueResults.length >= desiredCount) {
                console.log(`Found ${uniqueResults.length} unique results, enough to stop.`);
                break;
            }
            if (uniqueResults.length === lastResultCount) {
                console.log("Scrolling produced no new results, stopping.");
                break;
            }
            lastResultCount = uniqueResults.length;

            // Scroll down to load more
            await Tools.UI.swipe(540, 1800, 540, 600);
            await Tools.System.sleep(2000); // wait a little longer for the results to load
        }

        // De-duplicate one last time and renumber the indexes
        const finalResults = Array.from(new Map(results.map(item => [item.title, item])).values())
            .map((item, index) => ({ ...item, index: index + 1 }));

        return finalResults.slice(0, desiredCount);
    }

    // --- Placeholder functions for other tools ---
    async function select_location_from_list(params: { keyword?: string, index?: number }): Promise<any> {
        const { keyword, index } = params;

        if (!keyword && !index) {
            return createResponse(false, "Provide a place keyword or an index.");
        }
        console.log(`Trying to select from the list - keyword: "${keyword}", index: ${index}`);

        const seenTitles = new Set<string>();
        let currentItemCount = 0;
        const maxScrolls = 10;
        let lastSeenCount = -1;

        for (let i = 0; i < maxScrolls; i++) {
            const page = await UINode.getCurrentPage();
            // In Baidu Maps, the results are often inside a RecyclerView
            const recyclerView = page.findByClass("RecyclerView");
            if (!recyclerView) {
                console.log("RecyclerView not found, cannot select an item.");
                return createResponse(false, "Result list container (RecyclerView) not found.");
            }

            const goToButtons = recyclerView.findAllByText("到这去");

            for (const button of goToButtons) {
                const item = button.closest((node) =>
                    node.parent !== undefined && node.parent.equals(recyclerView)
                );
                if (!item) continue;

                const textViews = item.findAllByClass('TextView');
                const relevantTextViews = textViews.filter(tv => tv.text && tv.text.trim() !== '到这去' && tv.text.trim() !== '');
                if (relevantTextViews.length === 0) continue;

                relevantTextViews.sort((a, b) => {
                    try {
                        const [, y1a] = a.bounds!.match(/\[\d+,(\d+)\]/)!;
                        const [, y1b] = b.bounds!.match(/\[\d+,(\d+)\]/)!;
                        return parseInt(y1a) - parseInt(y1b);
                    } catch (e) { return 0; }
                });

                const title = relevantTextViews[0].text;
                if (!title || seenTitles.has(title)) {
                    continue;
                }

                seenTitles.add(title);
                currentItemCount++;

                let shouldClick = false;
                if (index) {
                    if (currentItemCount === index) {
                        shouldClick = true;
                    }
                } else if (keyword) {
                    if (title.includes(keyword)) {
                        shouldClick = true;
                    }
                }

                if (shouldClick) {
                    await item.click();
                    await Tools.System.sleep(2000);
                    return createResponse(true, `Selected the place: "${title}"`);
                }
            }

            if (seenTitles.size === lastSeenCount) {
                console.log("Scrolling produced no new results, stopping.");
                break;
            }
            lastSeenCount = seenTitles.size;

            if (index && currentItemCount >= index) {
                // If we're looking for an index and have passed it, no need to scroll more.
                break;
            }

            await Tools.UI.swipe(540, 1800, 540, 600); // Swipe up
            await Tools.System.sleep(2000);
        }

        return createResponse(false, "The requested place was not found in the list or could not be selected.", { keyword, index });
    }

    async function go_to_location(params: { transport_mode?: string }): Promise<any> {
        const transportMode = params.transport_mode || "驾车"; // driving by default
        console.log("Tapping the 'Go' button...");
        const page = await UINode.getCurrentPage();
        const goToButton = page.findByText("到这去");
        if (goToButton) {
            await goToButton.click();
            await Tools.System.sleep(3000); // wait for the route page to load

            if (transportMode) {
                console.log(`Trying to select the transport mode: ${transportMode}`);
                let pageAfterClick = await UINode.getCurrentPage();

                // Try tapping a visible transport mode button first
                try {
                    let modeButton = pageAfterClick.findByText(transportMode);
                    if (modeButton) {
                        await modeButton.click();
                        await Tools.System.sleep(1000);
                        return createResponse(true, `Tapped "Go" and switched to the "${transportMode}" mode.`);
                    }
                } catch (e) {
                    console.log(`The direct tap failed, the button may be off screen. Looking for it by scrolling.`);
                }

                // If it was not found, expand the extra options
                console.log(`Did not find "${transportMode}" directly, expanding the extra options...`);
                const moreModesButton = pageAfterClick.findById('route_tab_group');
                if (moreModesButton) {
                    await moreModesButton.click();
                    await Tools.System.sleep(1500); // wait for the expand animation
                    pageAfterClick = await UINode.getCurrentPage(); // refresh the page nodes
                    let modeButton = pageAfterClick.findByText(transportMode);
                    if (modeButton) {
                        await modeButton.click();
                        await Tools.System.sleep(1500);
                        return createResponse(true, `Tapped "Go" and switched to the "${transportMode}" mode.`);
                    }
                }

                return createResponse(false, `Tapped "Go" but could not find the transport mode "${transportMode}".`);
            }

            return createResponse(true, "Tapped 'Go', the route planning page is open.");
        } else {
            return createResponse(false, "The 'Go' button was not found on this page.");
        }
    }

    async function get_directions(params: { start_point?: string, end_point: string, transport_mode?: string }): Promise<any> {
        return createResponse(false, "The 'get_directions' tool is not implemented yet.");
    }

    async function search_nearby(params: { keyword: string, center_point?: string }): Promise<any> {
        return createResponse(false, "The 'search_nearby' tool is not implemented yet.");
    }

    async function navigate_to_home(params: {}): Promise<any> {
        console.log("Navigating to home screen.");
        if (await ensureMain()) {
            // In a map app the back key usually returns to the main map
            // Extra back-press logic can be added here if the app needs it
            await Tools.UI.pressKey("KEYCODE_BACK");
            await Tools.System.sleep(500);
            await Tools.UI.pressKey("KEYCODE_BACK");
            return createResponse(true, "Tried to return to the main screen.");
        } else {
            return createResponse(false, "Cannot return to the main screen because Baidu Maps could not be started.");
        }
    }

    async function activate_voice_assistant(params: {}): Promise<any> {
        console.log("Activating the 'Xiaodu' voice assistant...");
        if (!await ensureMain()) {
            return createResponse(false, "Baidu Maps could not be started or brought to the front, so the voice assistant cannot be activated.");
        }
        await Tools.System.sleep(1000); // wait for the UI to settle

        const page = await UINode.getCurrentPage();
        const voiceButton = page.findById('voice_search');

        if (voiceButton) {
            await voiceButton.click();
            await Tools.System.sleep(2000); // wait for the voice assistant to appear
            return createResponse(true, "The 'Xiaodu' voice assistant is active.");
        } else {
            return createResponse(false, "Voice search button not found on the main screen (ID: voice_search).");
        }
    }

    async function wrapToolExecution(func: (params: any) => Promise<any>, params: any) {
        try {
            const result = await func(params);
            complete({
                ...result,
            });
        } catch (error) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    async function main(params: {}) {
        console.log("Running main for testing...");
        // Test helper that searches for a default place
        // console.log("--- Test Case 1: Searching for 'Shanghai' ---");
        // await search_location({ keyword: "Shanghai" });
        // await Tools.System.sleep(2000); // Wait for page to load

        // // console.log("--- Test Case 1: Clicking 'go_to_location' ---");
        // await go_to_location({ "transport_mode": "飞机" });
        // await Tools.System.sleep(2000); // Wait for action

        // // Navigate back to home for the next test
        await navigate_to_home({});
        await Tools.System.sleep(3000);

        console.log("--- Test Case 2: Searching for 'Chang'an University' to test multiple results ---");
        await search_location({ keyword: "Chang'an University" });
        await Tools.System.sleep(2000);
        await select_location_from_list({ index: 1 });
        await Tools.System.sleep(2000);
        await go_to_location({ transport_mode: "飞机" });
        await Tools.System.sleep(2000);
    }

    // Export every tool
    return {
        search_location: async (params) => await wrapToolExecution(search_location, params),
        select_location_from_list: async (params) => await wrapToolExecution(select_location_from_list, params),
        go_to_location: async (params) => await wrapToolExecution(go_to_location, params),
        get_directions: async (params) => await wrapToolExecution(get_directions, params),
        search_nearby: async (params) => await wrapToolExecution(search_nearby, params),
        navigate_to_home: async (params) => await wrapToolExecution(navigate_to_home, params),
        activate_voice_assistant: async (params) => await wrapToolExecution(activate_voice_assistant, params),
        main: async (params) => await wrapToolExecution(main, params),
    };
})();

// Exported one by one so they can be called from outside
exports.search_location = BaiduMapAssistant.search_location;
exports.select_location_from_list = BaiduMapAssistant.select_location_from_list;
exports.go_to_location = BaiduMapAssistant.go_to_location;
exports.get_directions = BaiduMapAssistant.get_directions;
exports.search_nearby = BaiduMapAssistant.search_nearby;
exports.navigate_to_home = BaiduMapAssistant.navigate_to_home;
exports.activate_voice_assistant = BaiduMapAssistant.activate_voice_assistant;
exports.main = BaiduMapAssistant.main;