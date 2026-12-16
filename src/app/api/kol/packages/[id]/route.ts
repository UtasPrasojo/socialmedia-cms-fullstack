import { requireAdmin } from "@/lib/auth/admin";
import { packageSchema } from "@/lib/kol/packages/schema";
import { savePackage, deletePackage, packageFailure } from "@/lib/kol/packages/service";
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, context: Context) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await context.params;
  const parsed = packageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  try { return Response.json({ package: await savePackage(parsed.data, id) }); } catch (error) { return packageFailure(error); }
}
export async function DELETE(_request: Request, context: Context) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try { await deletePackage((await context.params).id); return Response.json({ success: true }); } catch (error) { return packageFailure(error); }
}
