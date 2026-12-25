import { DEEPSEARCH_EN_US } from "./en-US";
import type { DeepSearchI18n } from "./types";

export function resolveDeepSearchI18n(_locale?: string): DeepSearchI18n {
  // English is the only locale kept in this package.
  return DEEPSEARCH_EN_US;
}

export type { DeepSearchI18n } from "./types";
