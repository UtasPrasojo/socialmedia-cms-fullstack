import {
  appendSheetRow,
  deleteSheetRow,
  fetchSheetTable,
  updateSheetRow,
} from "@/lib/google/sheets-service";
import { kolSheetConfig } from "@/lib/config";
import { KOL_FIELDS, type KolItem } from "./schema";
import type { SheetTableResult } from "@/types";

export async function listKol(): Promise<SheetTableResult<KolItem>> {
  return fetchSheetTable<KolItem>(
    kolSheetConfig.spreadsheetId,
    await kolSheetConfig.getGid(),
    KOL_FIELDS,
    (getCell) => ({
      username: getCell("username"),
      keputusanSebelumNego: getCell("keputusanSebelumNego"),
      action: getCell("action"),
      schedule: getCell("schedule"),
      payment: getCell("payment"),
      paket: getCell("paket"),
      finalPrice: getCell("finalPrice"),
      scheduleUp: getCell("scheduleUp"),
      outputIg: getCell("outputIg"),
      outputTiktok: getCell("outputTiktok"),
    })
  );
}

export async function createKol(values: KolItem): Promise<number> {
  return appendSheetRow(
    kolSheetConfig.spreadsheetId,
    await kolSheetConfig.getGid(),
    KOL_FIELDS,
    values
  );
}

export async function updateKol(
  rowNumber: number,
  values: Partial<KolItem>
): Promise<void> {
  await updateSheetRow(
    kolSheetConfig.spreadsheetId,
    await kolSheetConfig.getGid(),
    rowNumber,
    KOL_FIELDS,
    values
  );
}

export async function deleteKol(rowNumber: number): Promise<void> {
  await deleteSheetRow(
    kolSheetConfig.spreadsheetId,
    await kolSheetConfig.getGid(),
    rowNumber
  );
}
