/* METADATA
{
  name: "vflow_trigger"
  display_name: {
    en: "VFlow Trigger"
  }
  description: {
    en: "Trigger VFlow app workflows."
  }
  enabledByDefault: false
  category: "Workflow"
  tools: [
    {
      name: "trigger_vflow_workflow"
      description: {
        en: "Trigger a VFlow workflow by workflow_id (requires com.chaomixian.vflow installed)."
      }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const VFlowTrigger = (function () {
  const DEFAULT_ACTION = "com.chaomixian.vflow.EXECUTE_WORKFLOW_SHORTCUT";
  const DEFAULT_COMPONENT = "com.chaomixian.vflow/.ui.common.ShortcutExecutorActivity";

  interface TriggerParams {
    workflow_id: string;
  }

  async function trigger_vflow_workflow(params: TriggerParams): Promise<any> {
    if (!params || !params.workflow_id) {
      return { success: false, message: "workflow_id must not be empty" };
    }

    const result = await Tools.System.intent({
      type: "activity",
      action: DEFAULT_ACTION,
      component: DEFAULT_COMPONENT,
      extras: {
        workflow_id: params.workflow_id
      }
    });

    return {
      success: true,
      message: "VFlow workflow triggered",
      data: result
    };
  }

  async function wrapToolExecution<P>(func: (params: P) => Promise<any>, params: P): Promise<void> {
    try {
      const result = await func(params);
      complete(result);
    } catch (error: any) {
      console.error(`Tool ${func.name} failed unexpectedly`, error);
      complete({ success: false, message: String(error && error.message ? error.message : error) });
    }
  }

  return {
    trigger_vflow_workflow: (params: TriggerParams) => wrapToolExecution(trigger_vflow_workflow, params)
  };
})();

exports.trigger_vflow_workflow = VFlowTrigger.trigger_vflow_workflow;
