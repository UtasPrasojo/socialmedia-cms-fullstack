import { getSheetsClient } from "./sheets-client";
import type { FieldConfig, SheetRow, SheetTableResult } from "@/types";

/**
 * Generic read/write engine on top of the Google Sheets API v4. Both the Content
 * module and the KOL module are thin configuration (see `lib/content/schema.ts`
 * and `lib/kol/schema.ts`) on top of this file — it knows nothing about content
 * or influencers, only about "a sheet with a header row and data rows".
 *
 * KNOWN LIMITATIONS (Google Sheets API), documented here on purpose:
 * 1. Sheets rows have no stable primary key. We use the row's live 1-based
 *    position as its id. This is fine for a small internal CMS with a handful of
 *    concurrent editors, but two admins editing at the exact same moment can
 *    race (edit-after-delete-by-someone-else shifts row numbers). We mitigate by
 *    always re-fetching the row range right before an update instead of trusting
 *    client-cached row content.
 * 2. There is no server-side query/filter API for values — search & filter in
 *    this app happen client-side after a full-sheet fetch. Fine up to a few
 *    thousand rows; beyond that, consider mirroring into a real database.
 * 3. Column discovery reads the header row and matches it against configured
 *    aliases (see `buildColumnMap`). If a required column's header text does not
 *    match any configured alias, create/update for that field will fail fast
 *    with a descriptive error instead of silently writing to the wrong column.
 *
 * Which tab (gid) each module reads/writes can be switched at runtime from the
 * UI (see components/shared/active-tab-switcher.tsx) instead of only via env
 * var + redeploy. The chosen gid is stored as spreadsheet-scoped Developer
 * Metadata (`getActiveTabGid`/`setActiveTabGid` below) — a small piece of
 * data attached to the spreadsheet itself, invisible in the grid, so the
 * active tab is shared by every admin/device rather than per-browser. The env
 * var (`CONTENT_SHEET_GID`/`KOL_SHEET_GID`) is only the fallback used before
 * any switch has ever been made.
 */

const DATA_RANGE_COLUMNS = "A1:Z1000";

/** Lowercase + strip everything but letters/digits so header text/aliases compare robustly. */
function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

interface ResolvedSheet {
  title: string;
  sheetId: number;
}

const resolvedSheetCache = new Map<string, ResolvedSheet>();

/**
 * Resolves a spreadsheet tab by its numeric gid (from the sheet's URL, e.g.
 * `#gid=761177031`) into its current title, which is what the values.* API
 * needs for A1-notation ranges. Cached per spreadsheet+gid for the lifetime of
 * the serverless instance — titles can be renamed, so a redeploy (or cold
 * start) is enough to pick up a rename; this just avoids one extra API call
 * per request.
 */
export async function resolveSheetByGid(
  spreadsheetId: string,
  gid: number
): Promise<ResolvedSheet> {
  const cacheKey = `${spreadsheetId}:${gid}`;
  const cached = resolvedSheetCache.get(cacheKey);
  if (cached) return cached;

  const sheets = getSheetsClient();
  const { data } = await sheets.spreadsheets.get({ spreadsheetId });
  const sheet = data.sheets?.find((s) => s.properties?.sheetId === gid);

  if (!sheet?.properties?.title || sheet.properties.sheetId == null) {
    throw new Error(
      `No sheet/tab with gid=${gid} was found in spreadsheet ${spreadsheetId}. ` +
        `Double-check the gid in the sheet's URL and that the service account has access.`
    );
  }

  const resolved: ResolvedSheet = {
    title: sheet.properties.title,
    sheetId: sheet.properties.sheetId,
  };
  resolvedSheetCache.set(cacheKey, resolved);
  return resolved;
}

/** Builds `{ fieldKey: columnIndex }`, or -1 for fields with no matching header. */
export function buildColumnMap(
  header: string[],
  fields: FieldConfig[]
): Record<string, number> {
  const normalizedHeader = header.map(normalizeHeader);
  const map: Record<string, number> = {};

  for (const field of fields) {
    const candidates = [field.key, field.label, ...field.aliases].map(
      normalizeHeader
    );
    const index = normalizedHeader.findIndex((h) => candidates.includes(h));
    map[field.key] = index;
  }

  return map;
}

function serializeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

/** Reads the full sheet and maps rows into `T` using the configured fields. */
export async function fetchSheetTable<T>(
  spreadsheetId: string,
  gid: number,
  fields: FieldConfig[],
  rowToData: (getCell: (key: string) => string) => T
): Promise<SheetTableResult<T>> {
  const { title } = await resolveSheetByGid(spreadsheetId, gid);
  const sheets = getSheetsClient();

  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${title}'!${DATA_RANGE_COLUMNS}`,
    valueRenderOption: "FORMATTED_VALUE",
    dateTimeRenderOption: "FORMATTED_STRING",
  });

  const values = data.values ?? [];
  const header = values[0] ?? [];
  const columnMap = buildColumnMap(header, fields);
  const unmappedFields = fields
    .filter((f) => columnMap[f.key] === -1)
    .map((f) => f.key);

  const rows: SheetRow<T>[] = [];
  for (let i = 1; i < values.length; i++) {
    const rawRow = values[i];
    const isBlank = !rawRow || rawRow.every((cell) => String(cell ?? "").trim() === "");
    if (isBlank) continue;

    const getCell = (key: string) => {
      const idx = columnMap[key];
      return idx == null || idx === -1 ? "" : String(rawRow[idx] ?? "");
    };

    rows.push({ rowNumber: i + 1, data: rowToData(getCell) });
  }

  return { header, rows, unmappedFields };
}

function assertAllFieldsMapped(
  fields: FieldConfig[],
  columnMap: Record<string, number>
) {
  const missing = fields.filter((f) => columnMap[f.key] === -1);
  if (missing.length > 0) {
    throw new Error(
      `Cannot write: the sheet header has no column matching field(s) ${missing
        .map((f) => `"${f.label}"`)
        .join(", ")}. Add a matching column header to the sheet, or update its ` +
        `aliases in the field config (see lib/content/schema.ts or lib/kol/schema.ts).`
    );
  }
}

/** Appends a new row. Requires every configured field to already have a matching column. */
export async function appendSheetRow<T extends object>(
  spreadsheetId: string,
  gid: number,
  fields: FieldConfig[],
  values: T
): Promise<number> {
  const { title } = await resolveSheetByGid(spreadsheetId, gid);
  const sheets = getSheetsClient();
  const valueMap = values as Record<string, unknown>;

  const header = await getHeaderRow(spreadsheetId, gid);
  const columnMap = buildColumnMap(header, fields);
  assertAllFieldsMapped(fields, columnMap);

  const width = Math.max(header.length, ...Object.values(columnMap).map((i) => i + 1));
  const row = new Array(width).fill("");
  for (const field of fields) {
    row[columnMap[field.key]] = serializeCell(valueMap[field.key]);
  }

  const result = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `'${title}'!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });

  const updatedRange = result.data.updates?.updatedRange ?? "";
  const match = updatedRange.match(/![A-Z]+(\d+):/);
  return match ? Number(match[1]) : header.length + 1;
}

/**
 * Updates only the configured fields of an existing row, preserving any other
 * cell values already present in that row (the Sheets API overwrites the full
 * range you send, so we read-modify-write the row rather than blind-writing it).
 */
export async function updateSheetRow<T extends object>(
  spreadsheetId: string,
  gid: number,
  rowNumber: number,
  fields: FieldConfig[],
  values: T
): Promise<void> {
  const { title } = await resolveSheetByGid(spreadsheetId, gid);
  const sheets = getSheetsClient();
  const valueMap = values as Record<string, unknown>;

  const header = await getHeaderRow(spreadsheetId, gid);
  const columnMap = buildColumnMap(header, fields);
  assertAllFieldsMapped(fields, columnMap);

  const width = Math.max(header.length, ...Object.values(columnMap).map((i) => i + 1));

  const current = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${title}'!A${rowNumber}:Z${rowNumber}`,
    valueRenderOption: "FORMATTED_VALUE",
  });
  const existingRow = current.data.values?.[0] ?? [];

  const row = new Array(width).fill("");
  for (let i = 0; i < width; i++) row[i] = existingRow[i] ?? "";
  // Only overwrite cells for fields actually present in `values`, so a partial
  // update (e.g. the KOL "quick action" dropdown sending just `{ action }`)
  // never blanks out the row's other columns.
  for (const field of fields) {
    if (field.key in valueMap) {
      row[columnMap[field.key]] = serializeCell(valueMap[field.key]);
    }
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${title}'!A${rowNumber}:${columnLetter(width - 1)}${rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  });
}

/** Deletes a row by its live row number (dimension delete shifts rows below it up). */
export async function deleteSheetRow(
  spreadsheetId: string,
  gid: number,
  rowNumber: number
): Promise<void> {
  const { sheetId } = await resolveSheetByGid(spreadsheetId, gid);
  const sheets = getSheetsClient();

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: rowNumber - 1,
              endIndex: rowNumber,
            },
          },
        },
      ],
    },
  });
}

/** Creates a brand new tab with a header row built from the given field labels. */
export async function createSheetTab(
  spreadsheetId: string,
  title: string,
  fields: FieldConfig[]
): Promise<{ sheetId: number; title: string }> {
  const sheets = getSheetsClient();

  const { data } = await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{ addSheet: { properties: { title } } }],
    },
  });

  const sheetId = data.replies?.[0]?.addSheet?.properties?.sheetId;
  if (sheetId == null) {
    throw new Error("Google Sheets API did not return the new tab's sheetId.");
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${title}'!A1`,
    valueInputOption: "RAW",
    requestBody: { values: [fields.map((f) => f.label)] },
  });

  resolvedSheetCache.set(`${spreadsheetId}:${sheetId}`, { title, sheetId });
  return { sheetId, title };
}

/** Lists every tab in a spreadsheet, for populating a "switch active tab" UI. */
export async function listSpreadsheetTabs(
  spreadsheetId: string
): Promise<{ gid: number; title: string }[]> {
  const sheets = getSheetsClient();
  const { data } = await sheets.spreadsheets.get({ spreadsheetId });

  return (data.sheets ?? [])
    .map((s) => ({ gid: s.properties?.sheetId, title: s.properties?.title }))
    .filter((s): s is { gid: number; title: string } => s.gid != null && !!s.title);
}

async function findDeveloperMetadata(spreadsheetId: string, metadataKey: string) {
  const sheets = getSheetsClient();
  const { data } = await sheets.spreadsheets.developerMetadata.search({
    spreadsheetId,
    requestBody: {
      dataFilters: [{ developerMetadataLookup: { metadataKey } }],
    },
  });
  return data.matchedDeveloperMetadata?.[0]?.developerMetadata ?? null;
}

/**
 * Reads the "active tab" override for a module (Content or KOL), stored as
 * spreadsheet-scoped Developer Metadata rather than a visible cell — this is
 * what lets an admin switch tabs from the UI without touching env vars/redeploy.
 * Returns null if no override has been set yet (caller should fall back to the
 * env var default in that case).
 */
export async function getActiveTabGid(
  spreadsheetId: string,
  metadataKey: string
): Promise<number | null> {
  const metadata = await findDeveloperMetadata(spreadsheetId, metadataKey);
  const raw = metadata?.metadataValue;
  if (!raw) return null;
  const gid = Number(raw);
  return Number.isNaN(gid) ? null : gid;
}

/** Sets (creating or updating) the active-tab override described above. */
export async function setActiveTabGid(
  spreadsheetId: string,
  metadataKey: string,
  gid: number
): Promise<void> {
  const sheets = getSheetsClient();
  const existing = await findDeveloperMetadata(spreadsheetId, metadataKey);

  if (existing) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            updateDeveloperMetadata: {
              dataFilters: [{ developerMetadataLookup: { metadataKey } }],
              developerMetadata: { metadataValue: String(gid) },
              fields: "metadataValue",
            },
          },
        ],
      },
    });
  } else {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            createDeveloperMetadata: {
              developerMetadata: {
                metadataKey,
                metadataValue: String(gid),
                location: { spreadsheet: true },
                visibility: "DOCUMENT",
              },
            },
          },
        ],
      },
    });
  }
}

async function getHeaderRow(spreadsheetId: string, gid: number): Promise<string[]> {
  const { title } = await resolveSheetByGid(spreadsheetId, gid);
  const sheets = getSheetsClient();
  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${title}'!1:1`,
    valueRenderOption: "FORMATTED_VALUE",
  });
  return data.values?.[0] ?? [];
}

function columnLetter(index: number): string {
  let n = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return letters;
}
