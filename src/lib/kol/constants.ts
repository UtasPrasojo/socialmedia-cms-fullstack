/**
 * Assumption: the sheet's "Action" column doesn't define a fixed set of values in
 * the requirements, so this list is our best-guess default for a KOL negotiation
 * pipeline. Edit freely — the dropdown in the UI and the sheet mapping both read
 * from this single list, so there's nowhere else to change.
 */
export const KOL_ACTION_OPTIONS = [
  "Pending",
  "Nego",
  "Deal",
  "Reject",
  "Selesai",
] as const;

export type KolAction = (typeof KOL_ACTION_OPTIONS)[number];
