import { requireAdmin } from "@/lib/auth/admin";
import { NextRequest, NextResponse } from "next/server";
import { createKol, listKol } from "@/lib/kol/service";
import { kolFormSchema } from "@/lib/kol/schema";

export async function GET() {
  try {
    const { rows, header, unmappedFields } = await listKol();
    return NextResponse.json({ rows, header, unmappedFields });
  } catch (error) {
    console.error("GET /api/kol failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat data KOL." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const parsed = kolFormSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  try {
    const rowNumber = await createKol(parsed.data);
    return NextResponse.json({ rowNumber }, { status: 201 });
  } catch (error) {
    console.error("POST /api/kol failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menambah data KOL." },
      { status: 500 }
    );
  }
}
