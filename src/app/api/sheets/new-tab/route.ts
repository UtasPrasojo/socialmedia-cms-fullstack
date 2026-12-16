import { requireAdmin } from "@/lib/auth/admin";
import { NextRequest, NextResponse } from "next/server";
import { createSheetTab } from "@/lib/google/sheets-service";
import { contentSheetConfig, kolSheetConfig } from "@/lib/config";
import { CONTENT_FIELDS } from "@/lib/content/schema";
import { KOL_FIELDS } from "@/lib/kol/schema";

/**
 * Creates a brand new tab (with a matching header row) inside the Content or
 * KOL spreadsheet — e.g. to start a fresh "August 2026" tab with the same
 * columns. NOTE: the app can only read/write ONE tab per module at a time
 * (via CONTENT_SHEET_GID / KOL_SHEET_GID), so after creating a new tab an
 * admin still needs to update that env var (and redeploy) to point the app at
 * it. The new tab's gid is returned here specifically so it can be copied
 * into that env var.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const target = body?.target;
  const title = typeof body?.title === "string" ? body.title.trim() : "";

  if (target !== "content" && target !== "kol") {
    return NextResponse.json(
      { error: 'Target harus "content" atau "kol".' },
      { status: 400 }
    );
  }
  if (!title) {
    return NextResponse.json({ error: "Nama tab wajib diisi." }, { status: 400 });
  }

  const spreadsheetId =
    target === "content" ? contentSheetConfig.spreadsheetId : kolSheetConfig.spreadsheetId;
  const fields = target === "content" ? CONTENT_FIELDS : KOL_FIELDS;

  try {
    const result = await createSheetTab(spreadsheetId, title, fields);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/sheets/new-tab failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal membuat tab baru." },
      { status: 500 }
    );
  }
}
