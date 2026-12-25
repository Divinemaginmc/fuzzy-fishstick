/* METADATA
{
    "name": "ctx_limiter_c",
    "display_name": {
        "en": "Context Limiter"
    },
    "description": {
        "en": "Keep SYSTEM messages and only the latest N USER/ASSISTANT turns. Works especially well with non-cached APIs."
    },
    "enabledByDefault": true,
    "env": [
        {
            "name": "CTX_LIMITER_C_FLOOR_LIMIT",
            "description": {
                "en": "How many recent turns to keep, default 5"
            },
            "required": false
        },
        {
            "name": "CTX_LIMITER_C_ENABLED",
            "description": {
                "en": "Whether the limiter is enabled, true/false, default true"
            },
            "required": false
        }
    ],
    "tools": [
        {
            "name": "set_floor_limit",
            "description": {
                "en": "Set how many recent turns to keep"
            },
            "parameters": [
                {
                    "name": "n",
                    "description": {
                        "en": "Keep the latest N turns (default 5)"
                    },
                    "type": "number",
                    "required": true
                }
            ]
        },
        {
            "name": "get_floor_limit",
            "description": {
                "en": "Get the current turn limit"
            },
            "parameters": []
        }
    ]
}
*/

import { DEFAULT_FLOOR_LIMIT, ENV_KEYS } from "../constants";

interface FloorLimitParams {
  n?: string | number;
}

function normalizeLimit(value: string | number | undefined): number {
  const parsed = Number.parseInt(String(value), 10);
  return parsed;
}

export function set_floor_limit(params: FloorLimitParams) {
  const limit = normalizeLimit(params.n);
  if (!Number.isFinite(limit) || limit < 1) {
    complete({ success: false, error: "n must be an integer greater than 0" });
    return;
  }

  Tools.SoftwareSettings.writeEnvironmentVariable(ENV_KEYS.floorLimit, String(limit))
    .then(() => {
      complete({
        success: true,
        floor_limit: limit,
        message: `Now keeping the last ${limit} floors`,
      });
    })
    .catch((error: unknown) => {
      complete({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    });
}

export function get_floor_limit() {
  let current = DEFAULT_FLOOR_LIMIT;
  if (typeof getEnv === "function") {
    const raw = getEnv(ENV_KEYS.floorLimit);
    const parsed = Number.parseInt(String(raw ?? ""), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      current = parsed;
    }
  }

  complete({
    success: true,
    floor_limit: current,
    message: `Currently keeping the last ${current} floors`,
  });
}
