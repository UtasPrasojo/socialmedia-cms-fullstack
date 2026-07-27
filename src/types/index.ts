export type FieldType =
  | "text"
  | "image"
  | "link"
  | "select"
  | "currency"
  | "date";

/**
 * Describes one logical field of a sheet-backed entity (Content or KOL).
 * `aliases` are matched against the sheet's header row (case/space-insensitive)
 * so the app adapts to the real column names instead of hardcoding positions —
 * see `normalizeHeader` / `buildColumnMap` in `lib/google/sheets-service.ts`.
 */
export interface FieldConfig<K extends string = string> {
  key: K;
  label: string;
  aliases: string[];
  type: FieldType;
  options?: string[];
  required?: boolean;
}

/** One data row as read from the sheet, tagged with its real 1-based row number. */
export interface SheetRow<T> {
  rowNumber: number;
  data: T;
}

export interface SheetTableResult<T> {
  header: string[];
  rows: SheetRow<T>[];
  /** Field keys the current header row could NOT be matched to (see docs on config). */
  unmappedFields: string[];
}

export interface ApiError {
  error: string;
}
