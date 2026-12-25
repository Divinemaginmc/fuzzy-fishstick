import { WORLDBOOK_I18N_EN_US } from "./en-US";
import type { WorldBookI18n } from "./types";

export function resolveWorldBookI18n(_locale?: string): WorldBookI18n {
  // English is the only locale kept in this package.
  return WORLDBOOK_I18N_EN_US;
}

export type { WorldBookI18n } from "./types";
