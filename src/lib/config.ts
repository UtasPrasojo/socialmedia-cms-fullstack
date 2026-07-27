import { getActiveTabGid } from "@/lib/google/sheets-service";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. See .env.example.`
    );
  }
  return value;
}

function requireEnvInt(name: string): number {
  const value = Number(requireEnv(name));
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number (a sheet gid).`);
  }
  return value;
}

export const CONTENT_ACTIVE_GID_METADATA_KEY = "cms_content_active_gid";
export const KOL_ACTIVE_GID_METADATA_KEY = "cms_kol_active_gid";

export const contentSheetConfig = {
  get spreadsheetId() {
    return requireEnv("CONTENT_SHEET_ID");
  },
  metadataKey: CONTENT_ACTIVE_GID_METADATA_KEY,
  /** Active tab gid: whatever was last switched to in the UI, falling back to the env var. */
  async getGid(): Promise<number> {
    const override = await getActiveTabGid(this.spreadsheetId, this.metadataKey);
    return override ?? requireEnvInt("CONTENT_SHEET_GID");
  },
};

export const kolSheetConfig = {
  get spreadsheetId() {
    return requireEnv("KOL_SHEET_ID");
  },
  metadataKey: KOL_ACTIVE_GID_METADATA_KEY,
  async getGid(): Promise<number> {
    const override = await getActiveTabGid(this.spreadsheetId, this.metadataKey);
    return override ?? requireEnvInt("KOL_SHEET_GID");
  },
};
