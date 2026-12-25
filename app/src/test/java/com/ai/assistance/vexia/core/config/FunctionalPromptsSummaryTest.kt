package com.ai.assistance.vexia.core.config

import com.ai.assistance.vexia.data.model.ConversationSummaryConfig
import com.ai.assistance.vexia.data.model.SummarySectionOverride
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FunctionalPromptsSummaryTest {
    @Test
    fun buildSummarySystemPrompt_withoutOverridesKeepsLegacyPrompt() {
        val prompt = FunctionalPrompts.buildSummarySystemPrompt(previousSummary = null)

        assertEquals(FunctionalPrompts.SUMMARY_PROMPT.trimIndent(), prompt)
    }

    @Test
    fun buildSummarySystemPrompt_disablingMiddleSectionDoesNotRemoveLaterSections() {
        val prompt =
            FunctionalPrompts.buildSummarySystemPrompt(
                previousSummary = null,
                summaryConfig =
                    ConversationSummaryConfig(
                        sectionOverrides =
                            listOf(
                                SummarySectionOverride(
                                    id = "core_task",
                                    title = "Engineering status",
                                    instruction = "Only record engineering changes that were verified."
                                ),
                                SummarySectionOverride(id = "interaction", enabled = false)
                            )
                    )
            )

        assertTrue(prompt.contains("[Engineering status]"))
        assertTrue(prompt.contains("Only record engineering changes that were verified."))
        assertFalse(prompt.contains("[Interaction & Scenario]"))
        assertTrue(prompt.contains("[Conversation Progress & Overview]"))
        assertTrue(prompt.contains("[Key Information & Context]"))
    }

    @Test
    fun buildSummarySystemPrompt_unknownOverrideKeepsLegacyTemplate() {
        val prompt =
            FunctionalPrompts.buildSummarySystemPrompt(
                previousSummary = null,
                summaryConfig =
                    ConversationSummaryConfig(
                        sectionOverrides = listOf(SummarySectionOverride(id = "unknown"))
                    )
            )

        assertEquals(FunctionalPrompts.SUMMARY_PROMPT.trimIndent(), prompt)
    }

    @Test
    fun buildSummarySectionOverrides_onlyPersistsChangedFields() {
        val sections =
            FunctionalPrompts.resolveSummarySections(emptyList())
                .map { section ->
                    if (section.id == "core_task") section.copy(title = "Engineering status")
                    else section
                }

        assertEquals(
            listOf(SummarySectionOverride(id = "core_task", title = "Engineering status")),
            FunctionalPrompts.buildSummarySectionOverrides(sections)
        )
    }
}
