import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export async function requireAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (session?.role === "admin") return null;
  return Response.json({ error: "Akses admin diperlukan." }, { status: session ? 403 : 401 });
}
