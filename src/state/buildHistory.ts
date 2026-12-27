import type { Allocation } from './allocation';
import type { AttributeChoices } from './attributes';

export interface BuildEdit {
  readonly allocation: Allocation;
  readonly attributeChoices: AttributeChoices;
}
const UNDO_LIMIT = 50;

/** Keep immutable build edits only, never the entire Zustand state. */
export function pushHistory(past: readonly BuildEdit[], current: BuildEdit): readonly BuildEdit[] {
  const next = [...past, { allocation: current.allocation, attributeChoices: current.attributeChoices }];
  if (next.length > UNDO_LIMIT) next.shift();
  return next;
}
