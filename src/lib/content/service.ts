import {
  appendSheetRow,
  buildColumnMap,
  resolveSheetByGid,
  deleteSheetRow,
  fetchSheetTable,
  updateSheetRow,
} from "@/lib/google/sheets-service";
import { getSheetImages, invalidateSheetImages } from "@/lib/google/sheet-images";
import { contentSheetConfig } from "@/lib/config";
import { CONTENT_FIELDS, type ContentItem } from "./schema";
import type { SheetTableResult } from "@/types";

export async function listContent(): Promise<SheetTableResult<ContentItem> & { imageWarning?: string }> {
  const spreadsheetId = contentSheetConfig.spreadsheetId;
  const gid = await contentSheetConfig.getGid();
  const table = await fetchSheetTable<ContentItem>(
    spreadsheetId,
    gid,
    CONTENT_FIELDS,
    (getCell) => ({
      preview: getCell("preview"),
      referensi: getCell("referensi"),
      linkFile: getCell("linkFile"),
      comment: getCell("comment"),
    })
  );
  const previewColumn = buildColumnMap(table.header, CONTENT_FIELDS).preview;
  if (previewColumn < 0) return table;
  try {
    const { title } = await resolveSheetByGid(spreadsheetId, gid);
    const images = await getSheetImages(spreadsheetId, gid, title);
    const rows = new Map(table.rows.map((row) => [row.rowNumber, row]));
    for (const image of images) {
      if (image.column !== previewColumn) continue;
      let row = rows.get(image.row);
      // A row containing only an embedded picture is absent from values.get.
      if (!row) {
        row = { rowNumber: image.row, data: { preview: "", referensi: "", linkFile: "", comment: "" } };
        rows.set(image.row, row);
      }
      if (!row.data.preview.trim() && !row.data.previewUrl) {
        row.data.previewUrl = `/api/content/images?gid=${gid}&row=${image.row}&column=${image.column}&v=${image.version}`;
      }
    }
    table.rows = [...rows.values()].sort((a, b) => a.rowNumber - b.rowNumber);
    return table;
  } catch {
    return { ...table, imageWarning: "Gambar tertanam dari spreadsheet belum dapat dimuat. Muat ulang untuk mencoba lagi; gambar dari URL tetap tersedia." };
  }
}

export async function createContent(values: ContentItem): Promise<number> {
  const gid = await contentSheetConfig.getGid();
  const row = await appendSheetRow(
    contentSheetConfig.spreadsheetId,
    gid,
    CONTENT_FIELDS,
    values
  );
  invalidateSheetImages(contentSheetConfig.spreadsheetId, gid);
  return row;
}

export async function updateContent(
  rowNumber: number,
  values: Partial<ContentItem>
): Promise<void> {
  const gid = await contentSheetConfig.getGid();
  await updateSheetRow(
    contentSheetConfig.spreadsheetId,
    gid,
    rowNumber,
    CONTENT_FIELDS,
    values
  );
  invalidateSheetImages(contentSheetConfig.spreadsheetId, gid);
}

export async function deleteContent(rowNumber: number): Promise<void> {
  const gid = await contentSheetConfig.getGid();
  await deleteSheetRow(
    contentSheetConfig.spreadsheetId,
    gid,
    rowNumber
  );
  invalidateSheetImages(contentSheetConfig.spreadsheetId, gid);
}
