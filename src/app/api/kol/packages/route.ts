import { requireAdmin } from "@/lib/auth/admin";
import { packageSchema } from "@/lib/kol/packages/schema";
import { listPackages, savePackage, packageFailure } from "@/lib/kol/packages/service";
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try { return Response.json({ packages: await listPackages() }); } catch (error) { return packageFailure(error); }
}
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = packageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  try { return Response.json({ package: await savePackage(parsed.data) }, { status: 201 }); } catch (error) { return packageFailure(error); }
}
