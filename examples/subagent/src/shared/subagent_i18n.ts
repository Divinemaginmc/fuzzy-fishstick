export type SubagentI18n = {
  stageAccepted: string;
  stagePlanningTargets: string;
  stagePlanningTask: string;
  stageExecuting: string;
  stageSummarizing: string;
  toolTriggeredGeneric: string;
  toolCalledPrefix: (toolName: string) => string;
  toolSucceededPrefix: (toolName: string) => string;
  toolFailedPrefix: (toolName: string) => string;
  errorEvidenceWrite: string;
  errorNoAppContext: string;
  errorNoSummary: string;
  errorExecutionFailedPrefix: (error: string) => string;
  stageLabelAccepted: string;
  stageLabelPlanning: string;
  stageLabelTool: string;
  stageLabelExecuting: string;
  stageLabelSummarizing: string;
  stageLabelDefault: string;
  titleStarted: string;
  titleCompleted: string;
  titleFailed: string;
  titleBlocked: string;
  badgeSuccess: string;
  badgeFailure: string;
  badgeBlocked: string;
  detailTargetCount: (count: number) => string;
  badgeTargetCount: (count: number) => string;
  detailRun: (runId: string) => string;
  badgeToolCount: (count: number) => string;
  detailToolCalls: (count: number) => string;
};

const EN_US: SubagentI18n = {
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

export function resolveSubagentI18n(_useEnglish?: boolean | string): SubagentI18n {
  // English is the only locale kept for the subagent strings.
  return EN_US;
}
