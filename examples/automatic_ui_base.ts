/* METADATA
{
    "name": "Automatic_ui_base",

    "display_name": {
        "en": "Automation Base Tools"
    },
    "description": { "en": "Basic UI automation tools to operate the device screen as requested (tap, swipe, input, etc.)." },
    "category": "Automatic",
    "enabledByDefault": true,
    "tools": [
        {
            "name": "usage_advice",
            "description": { "en": "UI automation advice:\\n- Element targeting options:\\n  • Lists: use the index parameter (e.g., tap list item at index 2).\\n  • Text: use bounds or partialMatch for fuzzy matching (e.g., tap a button containing the text 'Login').\\n- Action chains: combine multiple actions to complete complex tasks (e.g., get page info, then click an element).\\n- Error handling: if an action fails, inspect the page info to find the cause and try alternative methods.\\n- **Combined calls (recommended)**: strongly recommend combining 2~3 real tools in a single response, e.g. tap → get_page_info, or click_element → sleep → get_page_info. The system will execute these tool calls sequentially." },
            "parameters": [],
            "advice": true
        },
        {
            "name": "app_launch",
            "description": { "en": "Launch an app by package name. If not found, returns the installed app list for you to choose from." },
            "parameters": [
                { "name": "package_name", "description": { "en": "App package name, e.g. 'com.tencent.mm'." }, "type": "string", "required": true }
            ]
        },
        {
            "name": "get_page_info",
            "description": { "en": "Get information about the current UI screen, including the full UI hierarchy." },
            "parameters": [
                { "name": "format", "description": { "en": "Format: 'xml' or 'json' (default: 'xml')." }, "type": "string", "required": false },
                { "name": "detail", "description": { "en": "Detail level: 'minimal', 'summary', or 'full' (default: 'summary')." }, "type": "string", "required": false }
            ]
        },
        {
            "name": "get_page_screenshot_image",
            "description": { "en": "Capture the current screen as an image (screenshot) and return the saved file path." },
            "parameters": []
        },
        {
            "name": "tap",
            "description": { "en": "Simulate a tap at the specified coordinates." },
            "parameters": [
                { "name": "x", "description": { "en": "X coordinate." }, "type": "number", "required": true },
                { "name": "y", "description": { "en": "Y coordinate." }, "type": "number", "required": true }
            ]
        },
        {
            "name": "double_tap",
            "description": { "en": "Simulate a double tap at the specified coordinates (two quick taps)." },
            "parameters": [
                { "name": "x", "description": { "en": "X coordinate." }, "type": "number", "required": true },
                { "name": "y", "description": { "en": "Y coordinate." }, "type": "number", "required": true }
            ]
        },
        {
            "name": "long_press",
            "description": { "en": "Simulate a long press at the specified coordinates. Useful for context menus or starting a drag." },
            "parameters": [
                { "name": "x", "description": { "en": "X coordinate." }, "type": "number", "required": true },
                { "name": "y", "description": { "en": "Y coordinate." }, "type": "number", "required": true }
            ]
        },
        {
            "name": "click_element",
            "description": { "en": "Click an element identified by resourceId or className. You must provide at least one identifier." },
            "parameters": [
                { "name": "resourceId", "description": { "en": "Element resourceId." }, "type": "string", "required": false },
                { "name": "className", "description": { "en": "Element class name." }, "type": "string", "required": false },
                { "name": "index", "description": { "en": "Index of the matched element to click (0-based, default: 0)." }, "type": "number", "required": false },
                { "name": "partialMatch", "description": { "en": "Enable partial match (default: false)." }, "type": "boolean", "required": false },
                { "name": "bounds", "description": { "en": "Element bounds in format '[left,top][right,bottom]'." }, "type": "string", "required": false }
            ]
        },
        {
            "name": "set_input_text",
            "description": { "en": "Set text in the current input field." },
            "parameters": [
                { "name": "text", "description": { "en": "Text to input." }, "type": "string", "required": true }
            ]
        },
        {
            "name": "press_key",
            "description": { "en": "Simulate a key press." },
            "parameters": [
                { "name": "key_code", "description": { "en": "Key code, e.g. 'KEYCODE_BACK', 'KEYCODE_HOME'." }, "type": "string", "required": true }
            ]
        },
        {
            "name": "swipe",
            "description": { "en": "Simulate a swipe gesture." },
            "parameters": [
                { "name": "start_x", "description": { "en": "Start X coordinate." }, "type": "number", "required": true },
                { "name": "start_y", "description": { "en": "Start Y coordinate." }, "type": "number", "required": true },
                { "name": "end_x", "description": { "en": "End X coordinate." }, "type": "number", "required": true },
                { "name": "end_y", "description": { "en": "End Y coordinate." }, "type": "number", "required": true },
                { "name": "duration", "description": { "en": "Duration in milliseconds (default: 300)." }, "type": "number", "required": false }
            ]
        }
    ]
}*/

const UIAutomationTools = (function () {

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: any;
    }

    async function get_page_info(params: { format?: 'xml' | 'json', detail?: 'minimal' | 'summary' | 'full' }): Promise<ToolResponse> {
        const result = (await UINode.getCurrentPage()).toFormattedString!();
        return { success: true, message: 'Page information retrieved', data: result };
    }

    async function get_page_screenshot_image(params: {}): Promise<ToolResponse> {
        try {
            const screenshotDir = VEXIA_CLEAN_ON_EXIT_DIR;

            // Ensure the directory exists
            await Tools.Files.mkdir(screenshotDir, true);

            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filePath = `${screenshotDir}/ui_screenshot_${timestamp}.png`;

            console.log(`Capturing the current screen to: ${filePath}`);

            const result = await Tools.System.shell(`screencap -p ${filePath}`);

            const imageLink = NativeInterface.registerImageFromPath(filePath);

            return {
                success: true,
                message: `Screenshot saved to ${filePath}`,
                data: {
                    file_path: filePath,
                    image_link: imageLink,
                    raw_result: result,
                },
            };
        } catch (error: any) {
            console.error(`Failed to capture the screen: ${error.message}`);
            return {
                success: false,
                message: `Failed to capture the screen: ${error.message}`,
            };
        }
    }

    async function tap(params: { x: number, y: number }): Promise<ToolResponse> {
        const result = await Tools.UI.tap(params.x, params.y);
        return { success: true, message: 'Tap succeeded', data: result };
    }

    async function double_tap(params: { x: number, y: number }): Promise<ToolResponse> {
        const first = await Tools.UI.tap(params.x, params.y);
        await Tools.System.sleep(120);
        const second = await Tools.UI.tap(params.x, params.y);
        return {
            success: true,
            message: 'Double tap succeeded',
            data: { first, second },
        };
    }

    async function long_press(params: { x: number, y: number }): Promise<ToolResponse> {
        const result = await Tools.UI.longPress(params.x, params.y);
        return { success: true, message: 'Long press succeeded', data: result };
    }

    async function click_element(params: { resourceId?: string, className?: string, index?: number, partialMatch?: boolean, bounds?: string }): Promise<ToolResponse> {
        const result = await Tools.UI.clickElement(params);
        return { success: true, message: 'Element tap succeeded', data: result };
    }

    async function set_input_text(params: { text: string }): Promise<ToolResponse> {
        const result = await Tools.UI.setText(params.text);
        return { success: true, message: 'Text set', data: result };
    }

    async function press_key(params: { key_code: string }): Promise<ToolResponse> {
        const result = await Tools.UI.pressKey(params.key_code);
        return { success: true, message: 'Key press succeeded', data: result };
    }

    async function swipe(params: { start_x: number, start_y: number, end_x: number, end_y: number, duration?: number }): Promise<ToolResponse> {
        const result = await Tools.UI.swipe(params.start_x, params.start_y, params.end_x, params.end_y);
        return { success: true, message: 'Swipe succeeded', data: result };
    }

    async function app_launch(params: { package_name: string }): Promise<ToolResponse> {
        if (!params.package_name) {
            return { success: false, message: 'package_name is required' };
        }

        try {
            const startResult = await Tools.System.startApp(params.package_name);

            if (startResult && startResult.success) {
                return {
                    success: true,
                    message: 'App launched',
                    data: {
                        operation: startResult,
                    },
                };
            }

            const appList = await Tools.System.listApps(false);
            return {
                success: false,
                message: 'Could not launch the app; it may not be installed or has no launch activity. The installed app list is returned instead.',
                data: {
                    operation: startResult,
                    installed_apps: appList,
                },
            };
        } catch (error: any) {
            console.error(`app_launch failed: ${error.message}`);
            try {
                const appList = await Tools.System.listApps(false);
                return {
                    success: false,
                    message: `Error while launching the app: ${error.message}. The installed app list is returned instead.`,
                    data: {
                        installed_apps: appList,
                    },
                };
            } catch (listError: any) {
                console.error(`Failed to get the app list: ${listError.message}`);
                return {
                    success: false,
                    message: `Could not launch the app and could not get the app list either: ${listError.message}`,
                };
            }
        }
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
        console.log("=== UI Automation Tools test start ===\n");
        const results: any[] = [];

        try {
            // 1. get_page_info
            console.log("1. Testing get_page_info...");
            const pageInfoResult = await get_page_info({});
            results.push({ tool: 'get_page_info', result: pageInfoResult });
            console.log("✓ get_page_info test finished\n");

            // 2. tap, at the centre of the screen
            console.log("2. Testing tap...");
            const tapResult = await tap({ x: 500, y: 1000 });
            results.push({ tool: 'tap', result: tapResult });
            console.log("✓ tap test finished\n");
            await Tools.System.sleep(500);

            // 3. press_key, the volume up key
            console.log("3. Testing press_key...");
            const pressKeyResult = await press_key({ key_code: 'KEYCODE_VOLUME_UP' });
            results.push({ tool: 'press_key', result: pressKeyResult });
            console.log("✓ press_key test finished\n");
            await Tools.System.sleep(500);

            // 4. set_input_text
            console.log("4. Testing set_input_text...");
            const setTextResult = await set_input_text({ text: 'UI automation test text' });
            results.push({ tool: 'set_input_text', result: setTextResult });
            console.log("✓ set_input_text test finished\n");
            await Tools.System.sleep(500);

            // 5. swipe upwards
            console.log("5. Testing swipe...");
            const swipeResult = await swipe({
                start_x: 500,
                start_y: 1500,
                end_x: 500,
                end_y: 500,
                duration: 300
            });
            results.push({ tool: 'swipe', result: swipeResult });
            console.log("✓ swipe test finished\n");
            await Tools.System.sleep(500);

            // 6. click_element, trying a common element
            console.log("6. Testing click_element...");
            try {
                const clickResult = await click_element({
                    className: 'android.widget.Button',
                    index: 0
                });
                results.push({ tool: 'click_element', result: clickResult });
                console.log("✓ click_element test finished\n");
            } catch (error: any) {
                console.log("⚠ click_element test failed, which can be normal when the page has no buttons:", error.message, "\n");
                results.push({ tool: 'click_element', result: { success: false, message: error.message } });
            }

            console.log("=== UI Automation Tools test finished ===\n");
            console.log("Test summary:");
            results.forEach((r, i) => {
                const status = r.result.success ? '✓' : '✗';
                console.log(`${i + 1}. ${status} ${r.tool}: ${r.result.message}`);
            });

            complete({
                success: true,
                message: "All UI tools tested",
                data: results
            });
        } catch (error: any) {
            console.error("Error during the test:", error);
            complete({
                success: false,
                message: `Test failed: ${error.message}`,
                data: results
            });
        }
    }

    return {
        get_page_info: (params: { format?: 'xml' | 'json', detail?: 'minimal' | 'summary' | 'full' }) => wrapToolExecution(get_page_info, params),
        app_launch: (params: { package_name: string }) => wrapToolExecution(app_launch, params),
        get_page_screenshot_image: () => wrapToolExecution(get_page_screenshot_image, {}),
        tap: (params: { x: number, y: number }) => wrapToolExecution(tap, params),
        double_tap: (params: { x: number, y: number }) => wrapToolExecution(double_tap, params),
        long_press: (params: { x: number, y: number }) => wrapToolExecution(long_press, params),
        click_element: (params: { resourceId?: string, className?: string, index?: number, partialMatch?: boolean, bounds?: string }) => wrapToolExecution(click_element, params),
        set_input_text: (params: { text: string }) => wrapToolExecution(set_input_text, params),
        press_key: (params: { key_code: string }) => wrapToolExecution(press_key, params),
        swipe: (params: { start_x: number, start_y: number, end_x: number, end_y: number, duration?: number }) => wrapToolExecution(swipe, params),

        main,
    };
})();

exports.get_page_info = UIAutomationTools.get_page_info;
exports.app_launch = UIAutomationTools.app_launch;
exports.get_page_screenshot_image = UIAutomationTools.get_page_screenshot_image;
exports.tap = UIAutomationTools.tap;
exports.double_tap = UIAutomationTools.double_tap;
exports.long_press = UIAutomationTools.long_press;
exports.click_element = UIAutomationTools.click_element;
exports.set_input_text = UIAutomationTools.set_input_text;
exports.press_key = UIAutomationTools.press_key;
exports.swipe = UIAutomationTools.swipe;
exports.main = UIAutomationTools.main;
