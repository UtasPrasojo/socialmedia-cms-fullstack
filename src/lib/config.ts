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

export const contentSheetConfig = {
  get spreadsheetId() {
    return requireEnv("CONTENT_SHEET_ID");
  },
  get gid() {
    return requireEnvInt("CONTENT_SHEET_GID");
  },
};

export const kolSheetConfig = {
  get spreadsheetId() {
    return requireEnv("KOL_SHEET_ID");
  },
  get gid() {
    return requireEnvInt("KOL_SHEET_GID");
  },
};
