import { NextRequest, NextResponse } from "next/server";
import { contentSheetConfig } from "@/lib/config";
import { getSheetImages } from "@/lib/google/sheet-images";
import { resolveSheetByGid } from "@/lib/google/sheets-service";

export const runtime = "nodejs";

// Session authentication is enforced by proxy.ts for this endpoint too.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const gid = Number(params.get("gid"));
  const row = Number(params.get("row"));
  const column = Number(params.get("column"));
  const version = params.get("v");
  if (!params.has("gid") || !params.has("column") || !Number.isInteger(gid) || gid < 0 || !Number.isInteger(row) || row < 2 || row > 1000 || !Number.isInteger(column) || column < 0 || column > 25 || !/^[a-f0-9]{24}$/.test(version ?? "")) {
    return NextResponse.json({ error: "Parameter gambar tidak valid." }, { status: 400 });
  }
  try {
    const id = contentSheetConfig.spreadsheetId;
    const { title } = await resolveSheetByGid(id, gid);
    const images = await getSheetImages(id, gid, title);
    const image = images.find((image) => image.row === row && image.column === column && image.version === version);
    if (!image) return NextResponse.json({ error: "Gambar berubah atau tidak ditemukan. Muat ulang daftar konten." }, { status: 404 });
    return new Response(new Uint8Array(image.bytes), { headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return NextResponse.json({ error: "Gambar spreadsheet belum dapat dimuat." }, { status: 502 });
  }
}
