import { requireAdmin } from "@/lib/auth/admin";
import { NextRequest, NextResponse } from "next/server";
import { createContent, listContent } from "@/lib/content/service";
import { contentFormSchema } from "@/lib/content/schema";

export async function GET() {
  try {
    const result = await listContent();
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/content failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat data konten." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const parsed = contentFormSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  try {
    const rowNumber = await createContent(parsed.data);
    return NextResponse.json({ rowNumber }, { status: 201 });
  } catch (error) {
    console.error("POST /api/content failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menambah data konten." },
      { status: 500 }
    );
  }
}
