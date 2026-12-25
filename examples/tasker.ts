/* METADATA
{
  "name": "tasker",

  "display_name": {
      "en": "Tasker Trigger"
  },
  "description": {
    "en": "Integration for triggering Tasker plugin events. This package lets you send events to Tasker."
  },
  "enabledByDefault": false,
  "category": "Workflow",
  "tools": [
    {
      "name": "trigger_tasker_event",
      "description": {
        "en": "Trigger a Tasker event. Use task_type to specify the event type. You can pass arg1..arg5 or args_json."
      },
      "parameters": [
        { "name": "task_type", "description": { "en": "Event type identifier" }, "type": "string", "required": true },
        { "name": "arg1", "description": { "en": "Optional argument 1" }, "type": "string", "required": false },
        { "name": "arg2", "description": { "en": "Optional argument 2" }, "type": "string", "required": false },
        { "name": "arg3", "description": { "en": "Optional argument 3" }, "type": "string", "required": false },
        { "name": "arg4", "description": { "en": "Optional argument 4" }, "type": "string", "required": false },
        { "name": "arg5", "description": { "en": "Optional argument 5" }, "type": "string", "required": false },
        { "name": "args_json", "description": { "en": "Pass arbitrary parameters as a JSON string" }, "type": "string", "required": false }
      ]
    }
  ]
}*/
/// <reference path="./types/index.d.ts" />
const TaskerIntegration = (function () {
  async function trigger_tasker_event(params: Tasker.TriggerTaskerEventParams) {
    const data: string = await Tools.Tasker.triggerEvent(params);
    return {
      success: true,
      message: "Tasker event fired",
      data
    };
  }

  async function wrapToolExecution<T>(func: (params: any) => Promise<T>, params?: any) {
    try {
      const result = await func(params || {});
      complete(result);
    } catch (error: any) {
      console.error(`Tool ${func.name} failed unexpectedly`, error);
      complete({ success: false, message: String(error && error.message ? error.message : error) });
    }
  }

  return {
    trigger_tasker_event: (params?: Tasker.TriggerTaskerEventParams) => wrapToolExecution(trigger_tasker_event, params)
  };
})();

exports.trigger_tasker_event = TaskerIntegration.trigger_tasker_event;