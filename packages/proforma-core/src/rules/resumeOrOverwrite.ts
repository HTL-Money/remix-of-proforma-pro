// What happens when an NMLS number arrives — through the gate, the deep link
// or the pull button — while a draft may already be on screen.
//
//   resume  the draft belongs to the same LO and already has production:
//           keep every edit, only refresh the BPS entered at the gate
//   apply   RETR (live or stored) returned a report: start from a clean state
//           with that production, locked read-only (retrSourced)
//   blank   nothing on file: a clean, EDITABLE calculator for that NMLS so
//           the recruit can type their own production instead of dead-ending

import { defaultState, type ModelState } from "../engine/proforma";
import { applyRetrResult } from "../retr/apply";
import { normalizeNmls, type StoredRetrReport } from "../retr/lookup";

export interface NmlsEntry {
  /** Already normalized (digits only). */
  nmls: string;
  report: StoredRetrReport | null;
  /** Current-platform comp as a percent (BPS / 100), or null when not given. */
  currentSplit: number | null;
}

export type EntryAction = "resume" | "apply" | "blank";

export interface EntryOutcome {
  action: EntryAction;
  state: ModelState;
}

export const resumeOrOverwrite = (draft: ModelState | null, entry: NmlsEntry): EntryOutcome => {
  const { nmls, report, currentSplit } = entry;
  if (draft && normalizeNmls(draft.nmls) === nmls && draft.annualVolume > 0) {
    // Same LO as the in-progress draft — resume it rather than clobbering
    // edits. A BPS entered at the gate still applies: it's fresher than
    // whatever the draft held.
    return { action: "resume", state: currentSplit != null ? { ...draft, currentSplit } : draft };
  }
  if (report) {
    const applied = applyRetrResult({ ...defaultState(), nmls }, report.parsed);
    return { action: "apply", state: currentSplit != null ? { ...applied, currentSplit } : applied };
  }
  return { action: "blank", state: { ...defaultState(), nmls, currentSplit } };
};
