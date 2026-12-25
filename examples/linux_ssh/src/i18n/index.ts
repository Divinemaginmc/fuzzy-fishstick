import { LINUX_SSH_SETUP_EN_US } from "./en-US";
import type { LinuxSshSetupI18n } from "./types";

export function resolveLinuxSshSetupI18n(_locale?: string): LinuxSshSetupI18n {
  // English is the only locale kept in this package.
  return LINUX_SSH_SETUP_EN_US;
}

export type { LinuxSshSetupI18n } from "./types";
