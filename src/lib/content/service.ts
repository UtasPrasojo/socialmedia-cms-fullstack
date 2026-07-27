import {
  appendSheetRow,
  deleteSheetRow,
  fetchSheetTable,
  updateSheetRow,
} from "@/lib/google/sheets-service";
import { contentSheetConfig } from "@/lib/config";
import { CONTENT_FIELDS, type ContentItem } from "./schema";
import type { SheetTableResult } from "@/types";

export async function listContent(): Promise<SheetTableResult<ContentItem>> {
  return fetchSheetTable<ContentItem>(
    contentSheetConfig.spreadsheetId,
    await contentSheetConfig.getGid(),
    CONTENT_FIELDS,
    (getCell) => ({
      preview: getCell("preview"),
      referensi: getCell("referensi"),
      linkFile: getCell("linkFile"),
      comment: getCell("comment"),
    })
  );
}

export async function createContent(values: ContentItem): Promise<number> {
  return appendSheetRow(
    contentSheetConfig.spreadsheetId,
    await contentSheetConfig.getGid(),
    CONTENT_FIELDS,
    values
  );
}

export async function updateContent(
  rowNumber: number,
  values: Partial<ContentItem>
): Promise<void> {
  await updateSheetRow(
    contentSheetConfig.spreadsheetId,
    await contentSheetConfig.getGid(),
    rowNumber,
    CONTENT_FIELDS,
    values
  );
}

export async function deleteContent(rowNumber: number): Promise<void> {
  await deleteSheetRow(
    contentSheetConfig.spreadsheetId,
    await contentSheetConfig.getGid(),
    rowNumber
  );
}
