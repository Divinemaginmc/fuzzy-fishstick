/* METADATA
{
  name: "workflow"

  display_name: {
    en: "Workflow Management"
  }
  description: {
    en: '''Workflow management tools for creating/querying/updating/enabling/disabling/deleting workflows, triggering execution, and branching via on_success/on_error. Supports speech trigger (speech).'''
  }  
  "category": "Workflow",
  enabledByDefault: true

  tools: [
    {
      name: "usage_advice"
      description: {
        en: '''
Workflow tool usage advice (for the AI):

- Core concepts (align your reasoning with these semantics):
  - Node types: trigger/execute/condition/logic/extract
  - Trigger node types: manual/schedule/tasker/intent/speech
  - Parameter references (ParameterValue): static values vs references to another node output
  - Connection "condition" meaning: on_success/on_error/true/false/regex

- Important: in create_workflow/update_workflow, nodes/connections are strings (JSON array strings) at the API layer.
  - This example wrapper lets you pass object arrays directly; it will JSON.stringify automatically.

- Recommended flow:
  1) Call get_all_workflows to find the candidate workflow_id.
  2) Call get_workflow to retrieve the full nodes/connections structure.
-  3) If you want to replace nodes/connections entirely: build the full new arrays and use update_workflow once to overwrite.
-  4) If you only want incremental changes: prefer patch_workflow (node_patches/connection_patches).

- Node and connection IDs:
  - Node id can be omitted (server will generate it), but if you need to create connections, strongly recommend explicitly setting node ids in nodes.
  - In connections, source/target can be provided as:
    - sourceNodeId/targetNodeId (recommended)
    - or source/target/from/to
    - or sourceIndex/targetIndex (index within nodes array)
    - or sourceNodeName/targetNodeName (not recommended: duplicates are ambiguous)

- Connection condition (core):
  - Global keywords (works for any node type):
    - condition = "on_success" | "success" | "ok": trigger when the source node succeeds
    - condition = "on_error" | "error" | "failed": trigger when the source node fails (error branch / recovery)
  - For ConditionNode / LogicNode:
    - empty condition: defaults to true branch (equivalent to "true")
    - condition = "false": false branch
    - other string: treated as a Regex to match the source node output string
  - For non-Condition/Logic nodes:
    - empty condition: equivalent to on_success (proceed if the source node succeeded)
    - condition = on_error: proceed if the source node failed (error branch)

- Parameter references (ParameterValue):
  - Static value: write a string/number/boolean directly (treated as StaticValue)
  - Reference another node output: write an object { nodeId: "<node-id>" }
    - compatible fields: nodeId / ref / refNodeId

- Trigger node types (TriggerNode.triggerType):
  - manual: manual trigger (tap "trigger workflow" in UI)
  - schedule: scheduled trigger (WorkManager)
  - tasker: triggered by Tasker events
  - intent: triggered by Android broadcast intents
  - speech: triggered by speech recognition events (fires when recognized text matches a regex; multiple workflows can match)

  Trigger configuration TriggerNode.triggerConfig (note: all values are strings):
  - schedule:
    - schedule_type: interval | specific_time | cron
    - interval_ms: "900000" (15 minutes)
    - specific_time: "2026-01-04 10:30" (format depends on implementation)
    - cron_expression: "15 * * * *" (simplified cron)
    - repeat: "true"/"false"
    - enabled: "true"/"false"
  - tasker:
    - command: "start_meeting" (triggered when Tasker params contains this string)
  - intent:
    - action: "com.example.MY_ACTION" (triggered when receiving this action)
  - speech:
    - pattern: ".*(open|start).*(chat|floating).*" (regex; matches recognized text)
    - ignore_case: "true"/"false" (optional, default true)
    - require_final: "true"/"false" (optional, default true; if true, only final results trigger)
    - cooldown_ms: "3000" (optional, default 3000; per-node cooldown)
'''
      }
      parameters: []
    }

    {
      name: "get_all_workflows"
      description: { en: "List all workflows (summary only: id/name/enabled/stats, etc.)." }
      parameters: []
    }

    {
      name: "get_workflow"
      description: { en: "Get full details of a specific workflow (nodes + connections)." }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }

    {
      name: "create_workflow"
      description: {
        en: '''
Create a workflow.

Parameter notes:
- nodes: JSON array string (recommended: pass object arrays and let the wrapper stringify)
- connections: JSON array string (same as above)

Node types (node.type):
- trigger / execute / condition / logic / extract

Execute node:
- actionType: tool name (e.g. "visit_web" / "list_files" / "get_system_setting" ...)
- actionConfig: tool parameter object, supports ParameterValue (static value / node reference)

Condition node:
- left/right: ParameterValue
- operator: EQ/NE/GT/GTE/LT/LTE/CONTAINS/NOT_CONTAINS/IN/NOT_IN

Logic node:
- operator: AND/OR

Extract (operator) node:
- Note: node.type is still "extract" for backward compatibility, but it behaves like an "operator" node.
- source: ParameterValue (not required for some modes like RANDOM_INT)
- mode:
  - REGEX: regex extraction
    - expression: regex pattern
    - group/defaultValue are optional
  - JSON: JSON path extraction
    - expression: JSON path (simplified)
    - defaultValue optional
  - SUB: substring
    - startIndex
    - length (-1 means to end)
    - defaultValue optional
  - CONCAT: string concatenation
    - others: ParameterValue[]
  - RANDOM_INT: random integer
    - randomMin/randomMax
    - useFixed: whether to use a fixed value (optional)
    - fixedValue: fixed integer (optional, only effective when useFixed=true; output is still a numeric string)
  - RANDOM_STRING: random string
    - randomStringLength
    - randomStringCharset (optional, default: alphanumeric)
    - useFixed: whether to use a fixed value (optional)
    - fixedValue: fixed string (optional, only effective when useFixed=true)
'''
      }
      parameters: [
        { name: "name", description: { en: "Workflow name" }, type: "string", required: true }
        { name: "description", description: { en: "Workflow description (optional)" }, type: "string", required: false }
        { name: "nodes", description: { en: "Optional. Nodes JSON array string (or pass an array and the wrapper will stringify)." }, type: "string", required: false }
        { name: "connections", description: { en: "Optional. Connections JSON array string (or pass an array and the wrapper will stringify)." }, type: "string", required: false }
        { name: "enabled", description: { en: "Optional. Whether to enable (default: true)." }, type: "boolean", required: false }
      ]
    }

    {
      name: "update_workflow"
      description: {
        en: '''
Update a workflow.

Note: nodes/connections in update_workflow are full overwrites.
- If you only change part of them, prefer patch_workflow.
- Or: call get_workflow to fetch the old structure -> build new arrays locally (keeping unchanged parts) -> call update_workflow once.
'''
      }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
        { name: "name", description: { en: "Optional. New name." }, type: "string", required: false }
        { name: "description", description: { en: "Optional. New description." }, type: "string", required: false }
        { name: "nodes", description: { en: "Optional. Nodes JSON array string (full overwrite)." }, type: "string", required: false }
        { name: "connections", description: { en: "Optional. Connections JSON array string (full overwrite)." }, type: "string", required: false }
        { name: "enabled", description: { en: "Optional. Whether to enable." }, type: "boolean", required: false }
      ]
    }

    {
      name: "patch_workflow"
      description: {
        en: '''
Patch a workflow (incremental update).

Use node_patches / connection_patches as JSON array strings:
- op: add | update | remove
- id: optional
- node / connection: object

Notes:
- add: must provide node/connection
- update: must provide id OR node.id/connection.id
- remove: must provide id
'''
      }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
        { name: "name", description: { en: "Optional. New name." }, type: "string", required: false }
        { name: "description", description: { en: "Optional. New description." }, type: "string", required: false }
        { name: "enabled", description: { en: "Optional. Whether to enable." }, type: "boolean", required: false }
        { name: "node_patches", description: { en: "Optional. Node patch JSON array string." }, type: "string", required: false }
        { name: "connection_patches", description: { en: "Optional. Connection patch JSON array string." }, type: "string", required: false }
      ]
    }

    {
      name: "enable_workflow"
      description: { en: "Enable a specific workflow." }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }

    {
      name: "disable_workflow"
      description: { en: "Disable a specific workflow." }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }

    {
      name: "delete_workflow"
      description: { en: "Delete a specific workflow." }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }

    {
      name: "trigger_workflow"
      description: { en: "Trigger execution of a workflow (equivalent to manual trigger in UI)." }
      parameters: [
        { name: "workflow_id", description: { en: "Workflow ID" }, type: "string", required: true }
      ]
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const WorkflowIntegration = (function () {
  async function usage_advice(_params: {}): Promise<any> {
    return {
      success: true,
      message: "Read the usage_advice entry in the workflow tool METADATA: it documents the node and connection schema, the branch condition rules, and the trigger types with configuration examples. In scripts, use the wrappers Tools.Workflow.getAll/get/create/update/patch/setEnabled/enable/disable/delete/trigger directly."
    };
  }

  /**
   * List every workflow
   * @returns the workflow list
   */
  async function get_all_workflows(): Promise<any> {
    const data = await Tools.Workflow.getAll();
    return {
      success: true,
      message: "Workflow list retrieved",
      data
    };
  }

  /**
   * Create a workflow
   * @param params the workflow parameters
   * @returns the creation result
   */
  async function create_workflow(params: Workflow.CreateParams): Promise<any> {
    const data = await Tools.Workflow.create(
      params.name,
      params.description || "",
      params.nodes || null,
      params.connections || null,
      params.enabled
    );
    return {
      success: true,
      message: "Workflow created",
      data
    };
  }

  /**
   * Read the workflow details
   * @param params the lookup parameters
   * @returns the workflow details
   */
  async function get_workflow(params: Workflow.GetParams): Promise<any> {
    const data = await Tools.Workflow.get(params.workflow_id);
    return {
      success: true,
      message: "Workflow details retrieved",
      data
    };
  }

  /**
   * Update a workflow
   * @param params the update parameters
   * @returns the update result
   */
  async function update_workflow(params: Workflow.UpdateParams): Promise<any> {
    const { workflow_id, ...updates } = params;
    const data = await Tools.Workflow.update(workflow_id, updates);
    return {
      success: true,
      message: "Workflow updated",
      data
    };
  }

  /**
   * Update a workflow with an incremental patch
   * @param params the patch parameters
   * @returns the update result
   */
  async function patch_workflow(params: Workflow.PatchParams): Promise<any> {
    const { workflow_id, ...patch } = params;
    const data = await Tools.Workflow.patch(workflow_id, patch);
    return {
      success: true,
      message: "Workflow patched",
      data
    };
  }

  /**
   * Enable a workflow
   * @param params the enable parameters
   * @returns the update result
   */
  async function enable_workflow(params: Workflow.EnableParams): Promise<any> {
    const data = await Tools.Workflow.enable(params.workflow_id);
    return {
      success: true,
      message: "Workflow enabled",
      data
    };
  }

  /**
   * Disable a workflow
   * @param params the disable parameters
   * @returns the update result
   */
  async function disable_workflow(params: Workflow.DisableParams): Promise<any> {
    const data = await Tools.Workflow.disable(params.workflow_id);
    return {
      success: true,
      message: "Workflow disabled",
      data
    };
  }

  /**
   * Delete a workflow
   * @param params the delete parameters
   * @returns the deletion result
   */
  async function delete_workflow(params: Workflow.DeleteParams): Promise<any> {
    const data = await Tools.Workflow['delete'](params.workflow_id);
    return {
      success: true,
      message: "Workflow deleted",
      data
    };
  }

  /**
   * Trigger a workflow run
   * @param params the trigger parameters
   * @returns the run result
   */
  async function trigger_workflow(params: Workflow.TriggerParams): Promise<any> {
    const data = await Tools.Workflow.trigger(params.workflow_id);
    return {
      success: true,
      message: "Workflow triggered",
      data
    };
  }

  /**
   * Wrapper around tool execution that handles errors and results
   * @param func the function to run
   * @param params the function arguments
   */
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
    usage_advice: (params: {}) => wrapToolExecution(usage_advice, params),
    get_all_workflows: () => wrapToolExecution(get_all_workflows, {} as any),
    create_workflow: (params: Workflow.CreateParams) => wrapToolExecution(create_workflow, params),
    get_workflow: (params: Workflow.GetParams) => wrapToolExecution(get_workflow, params),
    update_workflow: (params: Workflow.UpdateParams) => wrapToolExecution(update_workflow, params),
    patch_workflow: (params: Workflow.PatchParams) => wrapToolExecution(patch_workflow, params),
    enable_workflow: (params: Workflow.EnableParams) => wrapToolExecution(enable_workflow, params),
    disable_workflow: (params: Workflow.DisableParams) => wrapToolExecution(disable_workflow, params),
    delete_workflow: (params: Workflow.DeleteParams) => wrapToolExecution(delete_workflow, params),
    trigger_workflow: (params: Workflow.TriggerParams) => wrapToolExecution(trigger_workflow, params)
  };
})();

exports.usage_advice = WorkflowIntegration.usage_advice;
exports.get_all_workflows = WorkflowIntegration.get_all_workflows;
exports.create_workflow = WorkflowIntegration.create_workflow;
exports.get_workflow = WorkflowIntegration.get_workflow;
exports.update_workflow = WorkflowIntegration.update_workflow;
exports.patch_workflow = WorkflowIntegration.patch_workflow;
exports.enable_workflow = WorkflowIntegration.enable_workflow;
exports.disable_workflow = WorkflowIntegration.disable_workflow;
exports.delete_workflow = WorkflowIntegration.delete_workflow;
exports.trigger_workflow = WorkflowIntegration.trigger_workflow;

