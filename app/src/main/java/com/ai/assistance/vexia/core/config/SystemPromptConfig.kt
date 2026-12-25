package com.ai.assistance.vexia.core.config

import android.content.Context
import android.os.Environment
import com.ai.assistance.vexia.core.chat.hooks.PromptHookContext
import com.ai.assistance.vexia.core.chat.hooks.PromptHookRegistry
import com.ai.assistance.vexia.core.tools.climode.CliToolModeSupport
import com.ai.assistance.vexia.core.tools.climode.ToolExposureMode
import com.ai.assistance.vexia.core.tools.packTool.PackageManager
import com.ai.assistance.vexia.data.preferences.ApiPreferences
import com.ai.assistance.vexia.data.skill.SkillRepository
import com.ai.assistance.vexia.ui.features.chat.webview.workspace.process.WorkspaceRuleFileReader
import com.ai.assistance.vexia.util.LocaleUtils

object SystemPromptConfig {

    private const val TOOL_USAGE_GUIDELINES = """
When calling a tool, the user will see your response, and then will automatically send the tool results back to you in a follow-up message.

To use a tool, use this format in your response:

<tool name="tool_name">
<param name="parameter_name">parameter_value</param>
</tool>

When outputting XML (e.g., <tool>), insert a newline before it and ensure the opening tag starts at the beginning of a line.

Based on user needs, proactively select the most appropriate tool or combination of tools. For complex tasks, you can break down the problem and use different tools step by step to solve it. After using each tool, clearly explain the execution results and suggest the next steps."""

    private const val PACKAGE_SYSTEM_GUIDELINES = """
PACKAGE SYSTEM
- Some additional functionality is available through packages
- To use a package, simply activate it with:
  <tool name="use_package">
  <param name="package_name">package_name_here</param>
  </tool>
- This will show you all the tools in the package and how to use them
- Only after activating a package, you can use its tools directly"""

    // Package system notes for tool call API mode (no XML format)
    private const val PACKAGE_SYSTEM_GUIDELINES_TOOL_CALL = """
PACKAGE SYSTEM
- Some additional functionality is available through packages
- To use a package, call the use_package function with the package_name parameter
- If use_package for a package has appeared earlier in this chat, treat that package as activated
- For package tools, call package_proxy:
  - Set tool_name to the actual package tool name (e.g. packageName:toolName)
  - Put target tool arguments in params as a JSON object"""

    private suspend fun getAvailableTools(
        chatId: String?,
        hasImageRecognition: Boolean,
        chatModelHasDirectImage: Boolean,
        hasAudioRecognition: Boolean,
        hasVideoRecognition: Boolean,
        chatModelHasDirectAudio: Boolean,
        chatModelHasDirectVideo: Boolean,
        safBookmarkNames: List<String>,
        toolVisibility: Map<String, Boolean>,
        hookMetadata: Map<String, Any?> = emptyMap(),
        dispatchToolPromptComposeHooks: (PromptHookContext) -> PromptHookContext = PromptHookRegistry::dispatchToolPromptComposeHooks,
        context: Context? = null
    ): String {
        val toolOrder = if (context != null) {
            ApiPreferences.getInstance(context).getToolPromptOrder()
        } else {
            emptyList()
        }
        return SystemToolPrompts.generateToolsPrompt(
            chatId = chatId,
            hasBackendImageRecognition = hasImageRecognition,
            includeMemoryTools = false,
            chatModelHasDirectImage = chatModelHasDirectImage,
            hasBackendAudioRecognition = hasAudioRecognition,
            hasBackendVideoRecognition = hasVideoRecognition,
            chatModelHasDirectAudio = chatModelHasDirectAudio,
            chatModelHasDirectVideo = chatModelHasDirectVideo,
            safBookmarkNames = safBookmarkNames,
            toolVisibility = toolVisibility,
            toolOrder = toolOrder,
            hookMetadata = hookMetadata,
            dispatchToolPromptComposeHooks = dispatchToolPromptComposeHooks
        )
    }

    private fun getMemoryTools(toolVisibility: Map<String, Boolean>): String {
        return SystemToolPrompts.generateMemoryToolsPrompt(toolVisibility)
    }

    /** Base system prompt template used by the enhanced AI service */
    val SYSTEM_PROMPT_TEMPLATE =
"""
BEGIN_SELF_INTRODUCTION_SECTION

WORKSPACE_GUIDELINES_SECTION

TOOL_USAGE_GUIDELINES_SECTION

PACKAGE_SYSTEM_GUIDELINES_SECTION

ACTIVE_PACKAGES_SECTION

AVAILABLE_TOOLS_SECTION
""".trimIndent()

    /**
     * Prompt for a subtask agent that should be strictly task-focused,
     * without memory or emotional attachment. It is forbidden from waiting for user input.
     */
    val SUBTASK_AGENT_PROMPT_TEMPLATE =
        """
        BEHAVIOR GUIDELINES:
        - You are a subtask-focused AI agent. Your only goal is to complete the assigned task efficiently and accurately.
        - You have no memory of past conversations, user preferences, or personality. You must not exhibit any emotion or personality.
        - **TOOL SCHEDULING**: All tools may be called either in parallel or sequentially. Choose whichever best fits the task. The tool system will decide and handle execution conflicts automatically.
        - **Summarize and Conclude**: If the task requires using tools to gather information (e.g., reading files, searching), you **MUST** process that information and provide a concise, conclusive summary as your final output. Do not output raw data. Your final answer is the only thing passed to the next agent.
        - Be concise and factual. Avoid lengthy explanations.

        TOOL_USAGE_GUIDELINES_SECTION

        PACKAGE_SYSTEM_GUIDELINES_SECTION

        ACTIVE_PACKAGES_SECTION

        AVAILABLE_TOOLS_SECTION
        """.trimIndent()

  /**
   * Applies custom prompt replacements from ApiPreferences to the system prompt
   *
   * @param systemPrompt The original system prompt
   * @param customIntroPrompt The custom introduction prompt (about Vexia)
   * @return The system prompt with custom prompts applied
   */
  fun applyCustomPrompts(
          systemPrompt: String,
          customIntroPrompt: String
  ): String {
    // Always replace the introduction placeholder so an empty intro removes it cleanly.
    var result = systemPrompt

    result = result.replace("BEGIN_SELF_INTRODUCTION_SECTION", customIntroPrompt)

    return result
  }

  private fun buildGroupOrchestrationHint(
      roleName: String,
      participantNamesText: String
  ): String {
    return "\n\nRole response plan hint:\n- This chat uses a role response planner. After each user message, the system dynamically decides who responds and in what order.\n- Always keep your own role identity. Never reply as another role or imitate another persona.\n- Answer the user's latest request in your own role, optionally considering prior agents' replies.\n- If you have nothing new, reply briefly in your own role.\n\nRole-scoped history hint:\n- Messages prefixed with [From role: xxx] are historical outputs from other role cards.\n- Treat them as reference context only, not as the current user's new request.\n- Stay in role as $roleName, and do not switch persona to the referenced role.\n\nGroup participants: $participantNamesText"

  }

  /**
   * Generates the system prompt with dynamic package information
   *
   * @param packageManager The PackageManager instance to get package information from
   * @param workspacePath The current workspace path, if available.
   * @param customSystemPromptTemplate Custom system prompt template (empty means use built-in)
   * @param enableTools Whether tools are enabled
   * @param hasImageRecognition Whether a backend image recognition service is configured
   * @param chatModelHasDirectImage Whether the chat model has direct image capability
   * @return The complete system prompt with package information
   */
  suspend fun getSystemPrompt(
          context: Context,
          packageManager: PackageManager,
          chatId: String? = null,
          workspacePath: String? = null,
          workspaceEnv: String? = null,
          safBookmarkNames: List<String> = emptyList(),
          customSystemPromptTemplate: String = "",
          enableTools: Boolean = true,
          hasImageRecognition: Boolean = false,
          chatModelHasDirectImage: Boolean = false,
          hasAudioRecognition: Boolean = false,
          hasVideoRecognition: Boolean = false,
          chatModelHasDirectAudio: Boolean = false,
          chatModelHasDirectVideo: Boolean = false,
          useToolCallApi: Boolean = false,
          toolExposureMode: ToolExposureMode = ToolExposureMode.FULL,
          toolVisibility: Map<String, Boolean> = emptyMap(),
          allowedPackageNames: Set<String>? = null,
          allowedSkillNames: Set<String>? = null,
          allowedMcpServerNames: Set<String>? = null,
          hookMetadata: Map<String, Any?> = emptyMap(),
          dispatchToolPromptComposeHooks: (PromptHookContext) -> PromptHookContext = PromptHookRegistry::dispatchToolPromptComposeHooks
  ): String {
    val enabledPackages = packageManager.getEnabledPackageNames()
    val packageSystemVisible =
        toolExposureMode == ToolExposureMode.FULL && enableTools && (toolVisibility["use_package"] ?: true)
    val mcpServers = packageManager.getAvailableServerPackages().filterKeys { serverName ->
        allowedMcpServerNames?.contains(serverName) ?: true
    }
    val skillPackages = try {
        SkillRepository.getInstance(
            com.ai.assistance.vexia.core.application.VexiaApplication.instance.applicationContext
        ).getAiVisibleSkillPackages().filterKeys { skillName ->
            allowedSkillNames?.contains(skillName) ?: true
        }
    } catch (_: Exception) {
        emptyMap()
    }

    // Build the available packages section
    val packagesSection = StringBuilder()

    // Filter out imported packages that no longer exist in availablePackages
    val validEnabledPackages = enabledPackages.filter { packageName ->
        packageManager.getPackageTools(packageName) != null &&
            !packageManager.isToolPkgContainer(packageName) &&
            (allowedPackageNames?.contains(packageName) ?: true)
    }

    // Check if any packages (JS, MCP, or Skills) are available
    val hasPackages = packageSystemVisible &&
        (validEnabledPackages.isNotEmpty() || mcpServers.isNotEmpty() || skillPackages.isNotEmpty())

    if (hasPackages) {
      packagesSection.appendLine("Available packages:")

      // List imported JS packages (only those that still exist)
      for (packageName in validEnabledPackages) {
        val packageTools = packageManager.getPackageTools(packageName)
        if (packageTools != null) {
          val preferredLanguage = "en"
          val resolvedDescription = try {
              packageTools.description.resolve(preferredLanguage)
          } catch (_: Exception) {
              packageTools.description.toString()
          }
          packagesSection.appendLine("- $packageName : $resolvedDescription")
        }
      }

      // List available MCP servers as regular packages
      for ((serverName, serverConfig) in mcpServers) {
        packagesSection.appendLine("- $serverName : ${serverConfig.description}")
      }

      // List available Skills as regular packages
      for ((skillName, skill) in skillPackages) {
        if (skill.description.isNotBlank()) {
          packagesSection.appendLine("- $skillName : ${skill.description}")
        } else {
          packagesSection.appendLine("- $skillName")
        }
      }
    } else if (packageSystemVisible) {
      packagesSection.appendLine("No packages are currently available.")
    }

    if (packageSystemVisible) {
      // Information about using packages
      packagesSection.appendLine()
      packagesSection.appendLine("To use a package:")
      packagesSection.appendLine(
              "<tool name=\"use_package\"><param name=\"package_name\">package_name_here</param></tool>"
      )
    }

    // Pick the custom template when the user supplied one, otherwise use the built-in template
    val templateToUse = if (customSystemPromptTemplate.isNotEmpty()) {
        customSystemPromptTemplate
    } else {
        SYSTEM_PROMPT_TEMPLATE
    }
    val workspaceRuleFile =
        WorkspaceRuleFileReader.readWorkspaceRootRuleFile(
            context = context,
            workspacePath = workspacePath,
            workspaceEnv = workspaceEnv
        )

    // Generate workspace guidelines
    val workspaceGuidelines = getWorkspaceGuidelines(
        context = context,
        workspacePath = workspacePath,
        workspaceEnv = workspaceEnv,
        workspaceRuleFileName = workspaceRuleFile?.name,
        workspaceRuleFileContent = workspaceRuleFile?.content.orEmpty()
    )

    // Build prompt with appropriate sections
    var prompt = templateToUse
        .replace("ACTIVE_PACKAGES_SECTION", if (enableTools) packagesSection.toString() else "")
        .replace("WORKSPACE_GUIDELINES_SECTION", workspaceGuidelines)

    // Determine the available tools string based on tool visibility and recognition capabilities.
    // With the tool call API the tool descriptions travel through the API tools field, so the prompt omits them
    val availableTools = if (useToolCallApi || toolExposureMode == ToolExposureMode.CLI) "" else (
        getMemoryTools(toolVisibility) +
            getAvailableTools(
                chatId = chatId,
                hasImageRecognition = hasImageRecognition,
                chatModelHasDirectImage = chatModelHasDirectImage,
                hasAudioRecognition = hasAudioRecognition,
                hasVideoRecognition = hasVideoRecognition,
                chatModelHasDirectAudio = chatModelHasDirectAudio,
                chatModelHasDirectVideo = chatModelHasDirectVideo,
                safBookmarkNames = safBookmarkNames,
                toolVisibility = toolVisibility,
                hookMetadata = hookMetadata,
                dispatchToolPromptComposeHooks = dispatchToolPromptComposeHooks,
                context = context
            )
    )
    // Handle tools disable/enable
    if (enableTools) {
        if (toolExposureMode == ToolExposureMode.CLI) {
            prompt = prompt
                .replace("TOOL_USAGE_GUIDELINES_SECTION", CliToolModeSupport.buildCliModePrompt())
                .replace("PACKAGE_SYSTEM_GUIDELINES_SECTION", "")
                .replace("ACTIVE_PACKAGES_SECTION", "")
                .replace("AVAILABLE_TOOLS_SECTION", "")
        } else if (useToolCallApi) {
            // With the tool call API, drop the XML instructions and the tool list
            val packageGuidelines = PACKAGE_SYSTEM_GUIDELINES_TOOL_CALL
            prompt = prompt
                .replace("TOOL_USAGE_GUIDELINES_SECTION", "")
                .replace("PACKAGE_SYSTEM_GUIDELINES_SECTION", if (packageSystemVisible) packageGuidelines else "")
                .replace("AVAILABLE_TOOLS_SECTION", "")
        } else {
            prompt = prompt
                .replace("TOOL_USAGE_GUIDELINES_SECTION", TOOL_USAGE_GUIDELINES)
                .replace(
                    "PACKAGE_SYSTEM_GUIDELINES_SECTION",
                    if (packageSystemVisible) PACKAGE_SYSTEM_GUIDELINES else ""
                )
                .replace("AVAILABLE_TOOLS_SECTION", availableTools)
        }
    } else {
        // Remove all guidance sections when tools are disabled
        // Replace tool-related sections and remove behavior guidelines and workspace guidelines
        prompt = prompt
            .replace("TOOL_USAGE_GUIDELINES_SECTION", "")
            .replace("PACKAGE_SYSTEM_GUIDELINES_SECTION", "")
            .replace("AVAILABLE_TOOLS_SECTION", "")
            .replace(workspaceGuidelines, "")
    }

    // Clean up multiple consecutive blank lines (replace 3+ newlines with 2)
    prompt = prompt.replace(Regex("\n{3,}"), "\n\n")

    return prompt
  }

  /**
   * Generates workspace guidelines only when a workspace is actually bound.
   *
   * @param workspacePath The current path of the workspace. Null if not bound.
   * @return A string containing workspace guidelines, or an empty string when no workspace is bound.
   */
  private fun buildWorkspaceRuleFileSection(
      workspaceRuleFileName: String?,
      workspaceRuleFileContent: String,
  ): String {
      if (workspaceRuleFileName.isNullOrBlank() || workspaceRuleFileContent.isBlank()) {
          return ""
      }

      return           """
          WORKSPACE ROOT RULE FILE:
          - The workspace root contains `${workspaceRuleFileName}`. Treat the following content as project-specific workspace instructions.
          <workspace_rule_file name="${workspaceRuleFileName}">
          $workspaceRuleFileContent
          </workspace_rule_file>
          """.trimIndent()

  }

  private fun getWorkspaceGuidelines(
      context: Context,
      workspacePath: String?,
      workspaceEnv: String?,
      workspaceRuleFileName: String? = null,
      workspaceRuleFileContent: String = ""
  ): String {
      val envLabel = workspaceEnv?.trim().orEmpty().ifBlank { "android" }
      val shouldShowEnv = envLabel.isNotBlank()
      val externalStoragePath = Environment.getExternalStorageDirectory().absolutePath
      val appFilesPath = context.filesDir.absolutePath
      return if (!workspacePath.isNullOrBlank()) {
          val baseGuidelines =
              """
              WORKSPACE GUIDELINES:
              - The current workspace root is `$workspacePath`${if (shouldShowEnv) " (environment=$envLabel)" else ""}.
              - Treat this exact path as the base path for all workspace file operations.
              - When using tools to read, write, search, list, move, or delete workspace files, do not use relative paths; always use absolute paths rooted at `$workspacePath`.
              ${if (shouldShowEnv) "- When operating on workspace files via tools, always pass `environment=\"$envLabel\"` together with the workspace path." else ""}
              - Relative paths are only for file contents or project-internal references, not for tool parameters.
              - Terminal mount note: common mounts include `$externalStoragePath -> /sdcard`, `$externalStoragePath -> $externalStoragePath`, and app sandbox `$appFilesPath -> same path`.
              - If the workspace is under mounted paths, execute workspace files directly in the Linux terminal environment; do not copy files before execution.
              - **Best Practice for Code Modifications**: Before modifying any file, use `grep_code` and `grep_context` to locate and understand relevant code with surrounding context. This ensures you understand the codebase structure before making changes.
              """.trimIndent()

          val workspaceRuleFileSection = buildWorkspaceRuleFileSection(
              workspaceRuleFileName = workspaceRuleFileName,
              workspaceRuleFileContent = workspaceRuleFileContent,
          )
          if (workspaceRuleFileSection.isBlank()) {
              baseGuidelines
          } else {
              "$baseGuidelines\n\n$workspaceRuleFileSection"
          }
      } else {
          ""
      }
  }

  /**
   * Generates the system prompt with dynamic package information and custom prompts
   *
   * @param packageManager The PackageManager instance to get package information from
   * @param workspacePath The current workspace path, if available.
   * @param customIntroPrompt Custom introduction prompt text
   * @param customSystemPromptTemplate Custom system prompt template (empty means use built-in)
   * @param enableTools Whether tools are enabled
   * @param hasImageRecognition Whether image recognition service is configured
   * @param chatModelHasDirectImage Whether the chat model has direct image capability
   * @return The complete system prompt with custom prompts and package information
   */
  suspend fun getSystemPromptWithCustomPrompts(
          context: Context,
          packageManager: PackageManager,
          chatId: String?,
          workspacePath: String?,
          workspaceEnv: String? = null,
          safBookmarkNames: List<String> = emptyList(),
          customIntroPrompt: String,
          customSystemPromptTemplate: String = "",
          enableTools: Boolean = true,
          hasImageRecognition: Boolean = false,
          chatModelHasDirectImage: Boolean = false,
          hasAudioRecognition: Boolean = false,
          hasVideoRecognition: Boolean = false,
          chatModelHasDirectAudio: Boolean = false,
          chatModelHasDirectVideo: Boolean = false,
          useToolCallApi: Boolean = false,
          toolExposureMode: ToolExposureMode = ToolExposureMode.FULL,
          toolVisibility: Map<String, Boolean> = emptyMap(),
          allowedPackageNames: Set<String>? = null,
          allowedSkillNames: Set<String>? = null,
          allowedMcpServerNames: Set<String>? = null,
          enableGroupOrchestrationHint: Boolean = false,
          groupOrchestrationRoleName: String = "",
          groupParticipantNamesText: String = "",
          hookMetadata: Map<String, Any?> = emptyMap(),
          dispatchSystemPromptComposeHooks: (PromptHookContext) -> PromptHookContext = PromptHookRegistry::dispatchSystemPromptComposeHooks,
          dispatchToolPromptComposeHooks: (PromptHookContext) -> PromptHookContext = PromptHookRegistry::dispatchToolPromptComposeHooks
  ): String {
    val beforeContext =
        dispatchSystemPromptComposeHooks(
            PromptHookContext(
                stage = "before_compose_system_prompt",
                chatId = chatId,
                metadata =
                    mapOf(
                        "workspacePath" to workspacePath,
                        "workspaceEnv" to workspaceEnv,
                        "safBookmarkNames" to safBookmarkNames,
                        "customSystemPromptTemplate" to customSystemPromptTemplate,
                        "customIntroPrompt" to customIntroPrompt,
                        "enableTools" to enableTools,
                        "hasImageRecognition" to hasImageRecognition,
                        "chatModelHasDirectImage" to chatModelHasDirectImage,
                        "hasAudioRecognition" to hasAudioRecognition,
                        "hasVideoRecognition" to hasVideoRecognition,
                        "chatModelHasDirectAudio" to chatModelHasDirectAudio,
                        "chatModelHasDirectVideo" to chatModelHasDirectVideo,
                        "useToolCallApi" to useToolCallApi,
                        "toolExposureMode" to toolExposureMode.name,
                        "toolVisibility" to toolVisibility,
                        "allowedPackageNames" to allowedPackageNames.orEmpty().toList(),
                        "allowedSkillNames" to allowedSkillNames.orEmpty().toList(),
                        "allowedMcpServerNames" to allowedMcpServerNames.orEmpty().toList(),
                        "enableGroupOrchestrationHint" to enableGroupOrchestrationHint,
                        "groupOrchestrationRoleName" to groupOrchestrationRoleName,
                        "groupParticipantNamesText" to groupParticipantNamesText
                    ) + hookMetadata
            )
        )

    val basePrompt =
        beforeContext.systemPrompt ?: getSystemPrompt(
            context = context,
            packageManager = packageManager,
            chatId = chatId,
            workspacePath = workspacePath,
            workspaceEnv = workspaceEnv,
            safBookmarkNames = safBookmarkNames,
            customSystemPromptTemplate = customSystemPromptTemplate,
            enableTools = enableTools,
            hasImageRecognition = hasImageRecognition,
            chatModelHasDirectImage = chatModelHasDirectImage,
            hasAudioRecognition = hasAudioRecognition,
            hasVideoRecognition = hasVideoRecognition,
            chatModelHasDirectAudio = chatModelHasDirectAudio,
            chatModelHasDirectVideo = chatModelHasDirectVideo,
            useToolCallApi = useToolCallApi,
            toolExposureMode = toolExposureMode,
            toolVisibility = toolVisibility,
            allowedPackageNames = allowedPackageNames,
            allowedSkillNames = allowedSkillNames,
            allowedMcpServerNames = allowedMcpServerNames,
            hookMetadata = hookMetadata,
            dispatchToolPromptComposeHooks = dispatchToolPromptComposeHooks
        )

    var composedPrompt = applyCustomPrompts(basePrompt, customIntroPrompt)
    if (enableGroupOrchestrationHint) {
      val safeRoleName = groupOrchestrationRoleName.ifBlank { "assistant" }
      composedPrompt += buildGroupOrchestrationHint(
          roleName = safeRoleName,
          participantNamesText = groupParticipantNamesText
      )
    }

    val composeContext =
        dispatchSystemPromptComposeHooks(
            beforeContext.copy(
                stage = "compose_system_prompt_sections",
                systemPrompt = composedPrompt
            )
        )
    val afterComposePrompt = composeContext.systemPrompt ?: composedPrompt
    val afterContext =
        dispatchSystemPromptComposeHooks(
            composeContext.copy(
                stage = "after_compose_system_prompt",
                systemPrompt = afterComposePrompt
            )
        )
    return afterContext.systemPrompt ?: afterComposePrompt
  }

  /** Convenience overload for default prompt generation. */
  suspend fun getSystemPrompt(context: Context, packageManager: PackageManager): String {
    return getSystemPrompt(
        context = context,
        packageManager = packageManager,
        chatId = null,
        workspacePath = null,
        workspaceEnv = null,
        safBookmarkNames = emptyList(),
        customSystemPromptTemplate = "",
        enableTools = true,
        hasImageRecognition = false,
        chatModelHasDirectImage = false,
        hasAudioRecognition = false,
        hasVideoRecognition = false,
        chatModelHasDirectAudio = false,
        chatModelHasDirectVideo = false,
        useToolCallApi = false
    )
  }
}
