"use strict";
/* METADATA
{
  "name": "opencode_control",
  "display_name": {
    "en": "OpenCode Config"
  },
  "description": {
    "en": "Edit the OpenCode global config file (`~/.config/opencode/opencode.json`). Enabled by default."
  },
  "enabled_by_default": true,
  "category": "System",
  "tools": [
    {
      "name": "usage_advice",
      "description": {
        "en": "OpenCode config editing advice:\\n- This package only edits `~/.config/opencode/opencode.json` and does not expose server start/stop controls.\\n- Write and merge tools accept valid JSON / JSONC object strings, but the saved file is normalized to standard JSON.\\n- Prefer the merge tool for partial updates such as provider, model, or server.port.\\n- OpenCode docs state that the global config is merged with project-level config, with later sources overriding conflicting keys."
      },
      "parameters": [],
      "advice": true
    },
    {
      "name": "read_opencode_global_config",
      "description": {
        "en": "Read the raw OpenCode global config file and its parsed result."
      },
      "parameters": []
    },
    {
      "name": "write_opencode_global_config",
      "description": {
        "en": "Fully overwrite the OpenCode global config file with the provided JSON object."
      },
      "parameters": [
        { "name": "config_json", "description": { "en": "Full config JSON / JSONC string. Must be an object." }, "type": "string", "required": true }
      ]
    },
    {
      "name": "merge_opencode_global_config",
      "description": {
        "en": "Deep-merge the provided JSON object into the current OpenCode global config."
      },
      "parameters": [
        { "name": "patch_json", "description": { "en": "JSON / JSONC string to merge into the current config. Must be an object." }, "type": "string", "required": true }
      ]
    }
  ]
}
*/
Object.defineProperty(exports, "__esModule", { value: true });
const opencode_config_runtime_js_1 = require("../shared/opencode_config_runtime.js");
exports.usage_advice = async function usageAdvice() {
    return {
        success: true,
        message: "This package only edits the global OpenCode config at ~/.config/opencode/opencode.json; it does not start or stop the service.",
    };
};
exports.read_opencode_global_config = opencode_config_runtime_js_1.readOpenCodeGlobalConfig;
exports.write_opencode_global_config = opencode_config_runtime_js_1.writeOpenCodeGlobalConfig;
exports.merge_opencode_global_config = opencode_config_runtime_js_1.mergeOpenCodeGlobalConfig;
