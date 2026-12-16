import { requireAdmin } from "@/lib/auth/admin";
import { NextRequest, NextResponse } from "next/server";
import { setActiveTabGid } from "@/lib/google/sheets-service";
import { contentSheetConfig, kolSheetConfig } from "@/lib/config";

/**
 * Switches which tab a module reads/writes, stored as spreadsheet-level
 * Developer Metadata (see lib/google/sheets-service.ts) so the switch is
 * shared by every admin instantly — no env var edit or redeploy needed.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const target = body?.target;
  const gid = Number(body?.gid);

  if (target !== "content" && target !== "kol") {
    return NextResponse.json(
      { error: 'Target harus "content" atau "kol".' },
      { status: 400 }
    );
  }
  if (!Number.isFinite(gid)) {
    return NextResponse.json({ error: "gid tidak valid." }, { status: 400 });
  }

  const config = target === "content" ? contentSheetConfig : kolSheetConfig;

  try {
    await setActiveTabGid(config.spreadsheetId, config.metadataKey, gid);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/sheets/active-tab failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mengganti tab aktif." },
      { status: 500 }
    );
  }
}
