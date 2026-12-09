import { randomUUID } from "node:crypto";
import { kolSheetConfig } from "@/lib/config";
import { getSheetsClient } from "@/lib/google/sheets-client";
import { listSpreadsheetTabs } from "@/lib/google/sheets-service";
import { PACKAGE_SHEET_TITLE, type KolPackage, type PackageInput } from "./schema";

export class PackageError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
const range = `'${PACKAGE_SHEET_TITLE}'`;
async function tab() { return (await listSpreadsheetTabs(kolSheetConfig.spreadsheetId)).find((item) => item.title === PACKAGE_SHEET_TITLE); }
async function ensureTab() {
  if (await tab()) return;
  const sheetId = Math.floor(Math.random() * 2_000_000_000);
  try {
    await getSheetsClient().spreadsheets.batchUpdate({ spreadsheetId: kolSheetConfig.spreadsheetId, requestBody: { requests: [
      { addSheet: { properties: { title: PACKAGE_SHEET_TITLE, sheetId } } },
      { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 }, rows: [{ values: ["ID", "Nama Paket", "Menu"].map((stringValue) => ({ userEnteredValue: { stringValue } })) }], fields: "userEnteredValue" } },
    ] } });
  } catch (error) { if (!(await tab())) throw error; }
}
async function readRows() {
  if (!(await tab())) return [];
  const { data } = await getSheetsClient().spreadsheets.values.get({ spreadsheetId: kolSheetConfig.spreadsheetId, range: `${range}!A2:C` });
  return (data.values ?? []).map((row, index) => ({ row: index + 2, id: String(row[0] ?? ""), name: String(row[1] ?? ""), menu: String(row[2] ?? "") })).filter((item) => item.id);
}
export async function listPackages(): Promise<KolPackage[]> { return (await readRows()).map(({ id, name, menu }) => ({ id, name, menu })); }
export async function savePackage(values: PackageInput, id?: string): Promise<KolPackage> {
  const rows = await readRows();
  const current = id ? rows.find((item) => item.id === id) : undefined;
  if (id && !current) throw new PackageError("Paket tidak ditemukan. Muat ulang daftar paket.", 404);
  if (rows.some((item) => item.id !== id && item.name.trim().toLowerCase() === values.name.toLowerCase())) throw new PackageError("Nama paket sudah digunakan.", 409);
  const item = { id: id ?? randomUUID(), ...values };
  const sheets = getSheetsClient();
  const requestBody = { values: [[item.id, item.name, item.menu]] };
  if (current) await sheets.spreadsheets.values.update({ spreadsheetId: kolSheetConfig.spreadsheetId, range: `${range}!A${current.row}:C${current.row}`, valueInputOption: "RAW", requestBody });
  else {
    await ensureTab();
    await sheets.spreadsheets.values.append({ spreadsheetId: kolSheetConfig.spreadsheetId, range: `${range}!A:C`, valueInputOption: "RAW", insertDataOption: "INSERT_ROWS", requestBody });
  }
  return item;
}
export async function deletePackage(id: string) {
  const item = (await readRows()).find((row) => row.id === id);
  if (!item) throw new PackageError("Paket tidak ditemukan.", 404);
  // Clear instead of shifting other package rows during concurrent edits.
  await getSheetsClient().spreadsheets.values.clear({ spreadsheetId: kolSheetConfig.spreadsheetId, range: `${range}!A${item.row}:C${item.row}` });
}
export function packageFailure(error: unknown) {
  return Response.json({ error: error instanceof PackageError ? error.message : "Gagal mengakses paket. Silakan coba lagi." }, { status: error instanceof PackageError ? error.status : 500 });
}
