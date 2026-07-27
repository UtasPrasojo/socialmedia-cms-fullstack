#!/usr/bin/env node
// Generates a bcrypt hash for ADMIN_PASSWORD_HASH.
// Usage: node scripts/hash-password.mjs "your-password"
import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.error("Usage: node scripts/hash-password.mjs <password>");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);

// IMPORTANT: Next.js's env loader expands "$VAR" references inside .env files
// (like dotenv-expand). A bcrypt hash is full of literal "$" characters
// (e.g. $2b$10$...), so pasting it into .env.local as-is gets silently
// corrupted — every "$xyz" segment is treated as a variable reference and
// stripped out. Escape every "$" as "\$" when writing it into an .env file.
const escapedForEnvFile = hash.replace(/\$/g, "\\$");

console.log("Raw hash (for reference):");
console.log(hash);
console.log("\nPaste this into .env.local / Vercel env (dollar signs escaped):");
console.log(`ADMIN_PASSWORD_HASH=${escapedForEnvFile}`);
