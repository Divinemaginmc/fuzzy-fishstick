import { WINDOWS_SETUP_EN_US } from "./en-US";
import type { WindowsSetupI18n } from "./types";

export function resolveWindowsSetupI18n(_locale?: string): WindowsSetupI18n {
  // English is the only locale kept in this package.
  return WINDOWS_SETUP_EN_US;
}

export type { WindowsSetupI18n } from "./types";
