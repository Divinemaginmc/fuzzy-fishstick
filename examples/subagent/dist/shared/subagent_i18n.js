"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveSubagentI18n = resolveSubagentI18n;
const EN_US = {
    stageAccepted: "Task accepted",
    stagePlanningTargets: "Analyzing target paths",
    stagePlanningTask: "Analyzing the delegated task",
    stageExecuting: "Running the delegated task",
    stageSummarizing: "Summarizing the result",
    toolTriggeredGeneric: "Internal tool invoked",
    toolCalledPrefix: toolName => `Called ${toolName}`,
    toolSucceededPrefix: toolName => `${toolName} succeeded`,
    toolFailedPrefix: toolName => `${toolName} did not succeed; evidence recorded`,
    errorEvidenceWrite: "Could not store the complete evidence for this run",
    errorNoAppContext: "Failed to obtain the application context",
    errorNoSummary: "The subagent did not return a summary",
    errorExecutionFailedPrefix: error => `Execution failed: ${error}`,
    stageLabelAccepted: "Accepted",
    stageLabelPlanning: "Planning",
    stageLabelTool: "Tool running",
    stageLabelExecuting: "Executing",
    stageLabelSummarizing: "Summarizing",
    stageLabelDefault: "In progress",
    titleStarted: "Subagent started",
    titleCompleted: "Subagent completed",
    titleFailed: "Subagent failed",
    titleBlocked: "Subagent blocked",
    badgeSuccess: "Success",
    badgeFailure: "Failed",
    badgeBlocked: "Blocked",
    detailTargetCount: count => `${count} target files`,
    badgeTargetCount: count => `Targets ${count}`,
    detailRun: runId => `Run ${runId}`,
    badgeToolCount: count => `Tools ${count}`,
    detailToolCalls: count => `${count} tool calls`,
};
function resolveSubagentI18n(_useEnglish) {
    // English is the only locale kept for the subagent strings.
    return EN_US;
}
