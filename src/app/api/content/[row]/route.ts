import { requireAdmin } from "@/lib/auth/admin";
import { NextRequest, NextResponse } from "next/server";
import { deleteContent, updateContent } from "@/lib/content/service";
import { contentPatchSchema } from "@/lib/content/schema";

interface RouteParams {
  params: Promise<{ row: string }>;
}

function parseRowNumber(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 1 ? n : null; // row 1 is the header, never editable
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { row } = await params;
  const rowNumber = parseRowNumber(row);
  if (rowNumber === null) {
    return NextResponse.json({ error: "Nomor baris tidak valid." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contentPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  try {
    await updateContent(rowNumber, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`PUT /api/content/${row} failed:`, error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memperbarui data konten." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { row } = await params;
  const rowNumber = parseRowNumber(row);
  if (rowNumber === null) {
    return NextResponse.json({ error: "Nomor baris tidak valid." }, { status: 400 });
  }

  try {
    await deleteContent(rowNumber);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`DELETE /api/content/${row} failed:`, error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menghapus data konten." },
      { status: 500 }
    );
  }
}
