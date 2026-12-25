import { REMOTE_VEXIA_SETUP_EN_US } from "./en-US";
import type { RemoteVexiaSetupI18n } from "./types";

export function resolveRemoteVexiaSetupI18n(_locale?: string): RemoteVexiaSetupI18n {
  // English is the only locale kept in this package.
  return REMOTE_VEXIA_SETUP_EN_US;
}

export type { RemoteVexiaSetupI18n } from "./types";
