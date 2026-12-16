import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "cms_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set. Check your .env.local / Vercel project settings.");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  username: string;
  role: "admin" | "viewer";
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

/** Returns the payload if the token is valid, or `null` — never throws (safe for middleware). */
export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.username !== "string") return null;
    const { username, role } = payload;
    if (role === "admin" && username === process.env.ADMIN_USERNAME) return { username, role };
    if (role === "viewer" && username === process.env.VIEWER_USERNAME) return { username, role };
    return null;
  } catch {
    return null;
  }
}
