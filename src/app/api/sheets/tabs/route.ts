import { requireAdmin } from "@/lib/auth/admin";
import { PACKAGE_SHEET_TITLE } from "@/lib/kol/packages/schema";
import { NextRequest, NextResponse } from "next/server";
import { listSpreadsheetTabs } from "@/lib/google/sheets-service";
import { contentSheetConfig, kolSheetConfig } from "@/lib/config";

function resolveTarget(target: string | null) {
  if (target === "content") return contentSheetConfig;
  if (target === "kol") return kolSheetConfig;
  return null;
}

/** Lists every tab in the relevant spreadsheet plus which one is currently active. */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const target = resolveTarget(request.nextUrl.searchParams.get("target"));
  if (!target) {
    return NextResponse.json(
      { error: 'Query param "target" harus "content" atau "kol".' },
      { status: 400 }
    );
  }

  try {
    const [tabs, activeGid] = await Promise.all([
      listSpreadsheetTabs(target.spreadsheetId),
      target.getGid(),
    ]);
    return NextResponse.json({ tabs: tabs.filter((tab) => tab.title !== PACKAGE_SHEET_TITLE), activeGid });
  } catch (error) {
    console.error("GET /api/sheets/tabs failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat daftar tab." },
      { status: 500 }
    );
  }
}
