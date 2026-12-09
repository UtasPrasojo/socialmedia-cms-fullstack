import { google, sheets_v4 } from "googleapis";

/**
 * Service-account auth for the Sheets API. `GOOGLE_SHEETS_PRIVATE_KEY` is stored in
 * env with literal "\n" sequences (that's how Vercel/`.env` files preserve a multiline
 * PEM key in a single-line value), so it must be un-escaped before use.
 */
function getPrivateKey() {
  const raw = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
  if (!raw) {
    throw new Error(
      "GOOGLE_SHEETS_PRIVATE_KEY is not set. Check your .env.local / Vercel project settings."
    );
  }
  const trimmed = raw.trim();
  const unwrapped =
    trimmed.startsWith('"') && trimmed.endsWith('"')
      ? trimmed.slice(1, -1)
      : trimmed;
  return unwrapped.replace(/\\n/g, "\n");
}

function getClientEmail() {
  const email = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  if (!email) {
    throw new Error(
      "GOOGLE_SHEETS_CLIENT_EMAIL is not set. Check your .env.local / Vercel project settings."
    );
  }
  return email;
}

let cachedAuth: InstanceType<typeof google.auth.JWT> | null = null;

export function getSheetsAuth() {
  cachedAuth ??= new google.auth.JWT({
    email: getClientEmail(),
    key: getPrivateKey(),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return cachedAuth;
}

let cachedClient: sheets_v4.Sheets | null = null;

/**
 * Returns a memoized Sheets API client. googleapis + a JWT auth client are cheap to
 * reuse across requests within the same serverless instance, so we avoid
 * re-constructing them on every call.
 */
export function getSheetsClient(): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;

  const auth = getSheetsAuth();

  cachedClient = google.sheets({ version: "v4", auth });
  return cachedClient;
}
