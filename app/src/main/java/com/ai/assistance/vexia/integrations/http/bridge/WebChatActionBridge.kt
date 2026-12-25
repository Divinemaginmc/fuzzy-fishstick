package com.ai.assistance.vexia.integrations.http.bridge

import com.ai.assistance.vexia.services.ChatServiceCore

internal class WebChatActionBridge(
    private val core: ChatServiceCore
) {
    fun manuallyUpdateMemory() {
        core.getMessageCoordinationDelegate().manuallyUpdateMemory()
    }

    fun manuallySummarizeConversation() {
        core.getMessageCoordinationDelegate().manuallySummarizeConversation()
    }
}
