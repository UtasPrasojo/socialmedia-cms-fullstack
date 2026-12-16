import bcrypt from "bcryptjs";
import type { SessionPayload } from "./session";

export async function verifyCredentials(username: string, password: string): Promise<SessionPayload | null> {
  const admin = username === process.env.ADMIN_USERNAME;
  if (!admin && username !== process.env.VIEWER_USERNAME) return null;
  const hash = admin ? process.env.ADMIN_PASSWORD_HASH : process.env.VIEWER_PASSWORD_HASH;
  if (!hash || !(await bcrypt.compare(password, hash))) return null;
  return { username, role: admin ? "admin" : "viewer" };
}
