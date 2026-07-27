import bcrypt from "bcryptjs";

/**
 * Single-admin login by design (per project scope: "jangan terlalu rumit").
 * Password is never stored in plaintext — ADMIN_PASSWORD_HASH is a bcrypt hash
 * generated with `node scripts/hash-password.mjs <password>`.
 */
export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedHash = process.env.ADMIN_PASSWORD_HASH;

  if (!expectedUsername || !expectedHash) {
    throw new Error(
      "ADMIN_USERNAME / ADMIN_PASSWORD_HASH is not set. Check your .env.local / Vercel project settings."
    );
  }

  if (username !== expectedUsername) return false;
  return bcrypt.compare(password, expectedHash);
}
