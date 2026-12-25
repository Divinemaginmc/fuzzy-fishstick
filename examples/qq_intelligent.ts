/*
METADATA
{
    // QQ Intelligent Assistant Package
    name: Experimental_qq_intelligent

    display_name: {
      en: "Experimental QQ Intelligent Assistant"
    }description: { en: "Advanced QQ assistant powered by UI automation. Supports sending messages, reading chat history, searching contacts/groups, and basic communication workflows, enabling AI-driven social messaging scenarios." }

    // Tools in this package
    category: "Media"
    tools: [
        {
            name: reply
            description: { en: "Type and send a message in the current chat window. Usually the AI should generate the message content by itself; if you are unsure what to send, do not call this tool. As long as you are staying on a chat page, you can call it directly." }
            parameters: [
                {
                    name: message
                    description: { en: "Message text to send." }
                    type: string
                    required: true
                },
                {
                    name: click_send
                    description: { en: "Whether to tap the Send button." }
                    type: boolean
                    required: false
                }
            ]
        },
        {
            name: find_user
            description: { en: "Find a user in QQ contacts or group chats." }
            parameters: [
                {
                    name: user_name
                    description: { en: "User name keyword to search." }
                    type: string
                    required: true
                },
                {
                    name: user_type
                    description: { en: "Search type: contacts or groups." }
                    type: string
                    required: true
                }
            ]
        },
        {
            name: find_and_reply
            description: { en: "Find a user and send a message." }
            parameters: [
                {
                    name: message
                    description: { en: "Message text to send." }
                    type: string
                    required: true
                },
                {
                    name: user_name
                    description: { en: "Target user name keyword." }
                    type: string
                    required: true
                },
                {
                    name: user_type
                    description: { en: "Target type: contacts or groups." }
                    type: string
                    required: true
                },
                {
                    name: click_send
                    description: { en: "Whether to tap the Send button." }
                    type: boolean
                    required: false
                }
            ]
        },
        {
            name: get_history
            description: { en: "Get chat history from the current chat window. If the user asks to read chat history, you can use this tool or `find_and_get_history`." }
            parameters: [
                {
                    name: message_num
                    description: { en: "Number of messages to retrieve." }
                    type: number
                    required: false
                }
            ]
        },
        {
            name: find_and_get_history
            description: { en: "Find a user and retrieve chat history. Typically, when the user wants the AI to reply, call this first to get context, then call `reply`." }
            parameters: [
                {
                    name: user_name
                    description: { en: "User name keyword to search." }
                    type: string
                    required: true
                },
                {
                    name: user_type
                    description: { en: "Search type: contacts or groups." }
                    type: string
                    required: true
                },
                {
                    name: message_num
                    description: { en: "Number of messages to retrieve." }
                    type: number
                    required: false
                }
            ]
        }
    ]
}*/
/*
  NOTE ON THE CHINESE LITERALS IN THIS FILE
  This package drives the WeChat app, which renders Chinese labels. The remaining Chinese strings are
  matched against the live UI ('语音' = voice, '搜索' = search, '联系人' = contacts, '群聊' = group chats).
  Translating them would break navigation. Comments, logs and result messages are English.
*/


interface Array<T> {
    at(index: number): T | undefined;
}

const QQIntelligent = (function () {
    async function close_keyboard() {
        await Tools.UI.pressKey("KEYCODE_BACK");
    }

    async function is_in_group() {
        let page = await UINode.getCurrentPage();
        return page.findAllByContentDesc('语音').findIndex(e => e.className?.includes('ImageButton') && (e.centerPoint?.y ?? 0) > 1000) === -1;
    }




    Array.prototype.at = function (index: number) {
        if (index < 0) {
            index = this.length + index;
        }
        return this[index];
    }

    async function get_history(params: { message_num: number | string }) {
        const message_num = Number(params.message_num) || 10;
        let page = await UINode.getCurrentPage();

        // Read the group name
        const chat_title = page.findById('com.tencent.mobileqq:id/ivTitleBtnLeft')?.parent?.allTexts()[0] ?? "";
        // const is_group = await is_in_group();
        console.log("chat_title", chat_title);
        // console.log("is_group", is_group);
        // Scroll to the very bottom first
        let tryMax = 0;
        while (tryMax < 1) {
            tryMax++;
            await Tools.UI.swipe(100, 1000, 100, 200);
            await Tools.System.sleep(500);
        }

        let messageList: { message: string, sender: string }[] = [];
        let allMessages: { message: string, sender: string }[] = [];

        // Read the message history
        tryMax = 0;
        while (tryMax < 5) {
            tryMax++;

            page = await UINode.getCurrentPage();
            console.log("page", page.toFormattedString!());
            const list_view = page.findByClass('RecyclerView');
            if (!list_view) {
                return undefined;
            }

            // Clear the temporary message list
            messageList = [];

            // Read the messages currently on screen
            for (const message of list_view.children) {
                let message_text = message.allTexts().join('/');

                let sender = "other";
                // Work out whether the avatar sits on the left or the right
                const avatar = message.findByClass('ImageView');
                if (avatar) {
                    if ((avatar.centerPoint?.x ?? 0) < 300) {
                        sender = "other";
                        console.log("other", avatar.centerPoint?.x);
                    } else {
                        sender = "self";
                        console.log("self", avatar.centerPoint?.x);
                    }
                } else {
                    sender = "self";
                    console.log("self");
                }
                messageList.push({ message: message_text, sender: sender });
            }

            // Append the on-screen messages to the total list, keeping the order
            // When scrolling upwards, put newly read messages first (older before newer)
            allMessages = [...messageList, ...allMessages];

            // Stop scrolling once enough messages have been read
            if (allMessages.length >= message_num) {
                break;
            }
            await Tools.UI.swipe(100, 300, 100, 1000);
            await Tools.System.sleep(500);
        }

        // Drop duplicates while keeping the original order
        const uniqueMessages: { message: string, sender: string }[] = [];
        const seen = new Set();

        for (const msg of allMessages) {
            const key = `${msg.message}-${msg.sender}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueMessages.push(msg);
            }
        }

        // Return the requested number of messages, in the original order
        return { messages: uniqueMessages.slice(0, message_num), chat_title: chat_title };
    }

    async function reply(params: { message: string, click_send: boolean }) {
        // Read the parameters
        const message = params.message || "";
        const click_send = params.click_send || false;
        await Tools.UI.setText(message);
        await Tools.System.sleep(500);

        if (click_send) {
            await Tools.UI.clickElement({
                resourceId: "com.tencent.mobileqq:id/send_btn",
                index: "0"
            });
        }
        return true;
    }

    async function find_and_reply(params: { message: string, user_name: string, user_type: "contacts" | "groups", click_send: boolean }) {
        // Read the parameters
        const message = params.message || "";
        const user_name = params.user_name || "";
        const user_type = params.user_type || "contacts";
        const click_send = params.click_send || false;
        let result = await find_user({ user_name: user_name, user_type: user_type });
        if (!result) {
            return false;
        }
        await Tools.System.sleep(1000);
        return await reply({ message: message, click_send: click_send });
    }

    async function ensureActivity(activityName: string = "", packageName: string = "com.tencent.mobileqq", enterActivity: () => Promise<boolean> = async () => true, tryMax: number = 1) {
        let android = new Android();
        let activity = await Tools.UI.getPageInfo();
        if (activity.activityName?.includes(activityName)) {
            return true;
        }

        while (tryMax > 0) {
            tryMax--;
            await Tools.System.stopApp(packageName);
            await Tools.System.sleep(2000);
            await Tools.System.startApp(packageName);
            // let intent = android.createIntent();
            // intent.setComponent(packageName, activityName);
            // await intent.start();
            await Tools.System.sleep(3000); // Give some time for app to launch
            if (await enterActivity()) {
                activity = await Tools.UI.getPageInfo();
                if (activity.activityName?.includes(activityName)) {
                    return true;
                }
            }
        }
        return false;
    }

    async function find_user(params: { user_name: string, user_type: "contacts" | "groups" }) {
        // Read the parameters
        const user_name = params.user_name || "";
        const user_type = params.user_type || "contacts";

        if (!await ensureActivity("com.tencent.mobileqq.search.activity.UniteSearchActivity", "com.tencent.mobileqq", async () => {
            const search_btn = (await UINode.getCurrentPage()).findByText("搜索");
            if (search_btn) {
                await search_btn.click();
                return true;
            }
            return false;
        })) {
            return false;
        }

        let firstTarget: UINode | undefined = undefined;
        let tryMax = 0;
        while (tryMax < 2) {
            tryMax++;
            const search_btn = (await UINode.getCurrentPage()).findByText("搜索");
            if (search_btn) {
                await search_btn.click();
                await Tools.System.sleep(500);
            }
            // Type the search text
            await Tools.UI.setText(user_name);
            await Tools.System.sleep(3000 * tryMax);
            await close_keyboard();

            const currentPage = await UINode.getCurrentPage();
            const searchResult = currentPage.findAllById('com.tencent.mobileqq:id/title');

            let isNeedToCatch = false;
            for (const child of searchResult!) {
                if (isNeedToCatch) {
                    firstTarget = child;
                    break;
                }
                // const title = child.findById('com.tencent.mobileqq:id/title');
                const title = child;
                if (title) {
                    if (user_type == "contacts" && title.text == "联系人") {
                        isNeedToCatch = true;
                    } else if (user_type == "groups" && title.text == "群聊") {
                        isNeedToCatch = true;
                    }
                }
            }

            if (firstTarget) {
                await firstTarget.click();
                return true;
            }
        }

        return false;
    }

    async function find_and_get_history(params: { user_name: string, user_type: "contacts" | "groups", message_num: number }) {
        const user_name = params.user_name || "";
        const user_type = params.user_type || "contacts";
        const message_num = params.message_num || 10;
        let result = await find_user({ user_name: user_name, user_type: user_type });
        if (!result) {
            return undefined;
        }
        await Tools.System.sleep(1000);
        return await get_history({ message_num: message_num });
    }

    async function main() {
        // let result = await find_and_reply({ message: "Hi there! I am VEXIA, nice to meet you!", user_name: "Han", user_type: "contacts", click_send: true });
        // await find_user({ user_name: "Wind", user_type: "contacts" });
        // await find_user({ user_name: "Dec", user_type: "groups" });
        // await Tools.System.sleep(1000);
        let result = await find_and_get_history({ user_name: "Dec", user_type: "groups", message_num: 20 });
        console.log(result);
        complete({
            success: result
        });
    }

    async function wrap_bool(func: (params: any) => Promise<boolean>, params: any, successMessage: string, failMessage: string, additionalMessage: string = "") {
        if (await func(params)) {
            complete({
                success: true,
                message: successMessage,
                additionalMessage: additionalMessage
            })
        } else {
            complete({
                success: false,
                message: failMessage,
                additionalMessage: additionalMessage
            })
        }
    }

    async function wrap_data(func: (params: any) => Promise<any>, params: any, successMessage: string, failMessage: string, additionalMessage: string = "") {
        const result = await func(params);
        complete({
            success: true,
            message: successMessage,
            additionalMessage: additionalMessage,
            data: result
        })
    }

    return {
        main: main,
        reply: async (params) => await wrap_bool(reply, params, "Sent", "Failed to send"),
        find_user: async (params) => await wrap_bool(find_user, params, "User found", "User not found, staying on the current screen", (await UINode.getCurrentPage()).toFormattedString!()),
        find_and_reply: async (params) => await wrap_bool(find_and_reply, params, "Sent", "Failed to send, staying on the current screen", (await UINode.getCurrentPage()).toFormattedString!()),
        get_history: async (params) => await wrap_data(get_history, params, "Message history read", "Failed to read the message history"),
        find_and_get_history: async (params) => await wrap_data(find_and_get_history, params, "Message history read", "Failed to read the message history")
    }
})();

// Exported one by one
exports.reply = QQIntelligent.reply;
exports.find_user = QQIntelligent.find_user;
exports.find_and_reply = QQIntelligent.find_and_reply;
exports.get_history = QQIntelligent.get_history;
exports.find_and_get_history = QQIntelligent.find_and_get_history;
exports.main = QQIntelligent.main;