import { z } from "zod";
import type { FieldConfig } from "@/types";
import { KOL_ACTION_OPTIONS } from "./constants";

/**
 * Canonical field list for the "Manajemen KOL" sheet, matching the reference
 * layout: NO, USERNAME, KEPUTUSAN SEBELUM NEGO, ACTION, SCHEDULE, PAYMENT,
 * PAKET, FINAL PRICE, SCHEDULE UP, OUTPUT IG, OUTPUT TIKTOK.
 *
 * "NO" is intentionally not listed here — it's the row's display order, derived
 * from its live sheet row number, not a stored field.
 */
export const KOL_FIELDS: FieldConfig<keyof KolItem>[] = [
  {
    key: "username",
    label: "Username",
    aliases: ["username", "user", "akun", "nama"],
    type: "text",
    required: true,
  },
  {
    key: "keputusanSebelumNego",
    label: "Keputusan Sebelum Nego",
    aliases: ["keputusansebelumnego", "keputusan", "decision"],
    type: "text",
  },
  {
    key: "action",
    label: "Action",
    aliases: ["action", "status", "aksi"],
    type: "select",
    options: [...KOL_ACTION_OPTIONS],
  },
  {
    key: "schedule",
    label: "Schedule",
    aliases: ["schedule", "jadwal"],
    type: "date",
  },
  {
    key: "payment",
    label: "Payment",
    aliases: ["payment", "pembayaran"],
    type: "text",
  },
  {
    key: "paket",
    label: "Paket",
    aliases: ["paket", "package"],
    type: "text",
  },
  {
    key: "finalPrice",
    label: "Final Price",
    aliases: ["finalprice", "harga", "price", "hargafinal"],
    type: "currency",
  },
  {
    key: "scheduleUp",
    label: "Schedule Up",
    aliases: ["scheduleup", "tanggalup", "tanggalupload"],
    type: "date",
  },
  {
    key: "outputIg",
    label: "Output IG",
    aliases: ["outputig", "ig", "instagram", "linkig"],
    type: "link",
  },
  {
    key: "outputTiktok",
    label: "Output TikTok",
    aliases: ["outputtiktok", "tiktok", "linktiktok"],
    type: "link",
  },
];

export interface KolItem {
  username: string;
  keputusanSebelumNego: string;
  action: string;
  schedule: string;
  payment: string;
  paket: string;
  finalPrice: string;
  scheduleUp: string;
  outputIg: string;
  outputTiktok: string;
}

export const kolFormSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi"),
  keputusanSebelumNego: z.string().trim().optional().default(""),
  action: z.string().trim().optional().default(""),
  schedule: z.string().trim().optional().default(""),
  payment: z.string().trim().optional().default(""),
  paket: z.string().trim().optional().default(""),
  finalPrice: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^\d+$/.test(v), {
      message: "Final price harus berupa angka",
    }),
  scheduleUp: z.string().trim().optional().default(""),
  outputIg: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), {
      message: "Output IG harus berupa URL (diawali http/https)",
    }),
  outputTiktok: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), {
      message: "Output TikTok harus berupa URL (diawali http/https)",
    }),
});

export type KolFormInput = z.infer<typeof kolFormSchema>;

// Update payloads must not introduce create defaults for omitted cells.
const optionalLink = (label: string) => z.string().trim().refine((value) => {
  if (!value) return true;
  try { return ["http:", "https:"].includes(new URL(value).protocol); }
  catch { return false; }
}, { message: `${label} harus berupa URL http/https yang valid` }).optional();

export const kolPatchSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").optional(),
  keputusanSebelumNego: z.string().trim().optional(),
  action: z.string().trim().optional(),
  schedule: z.string().trim().optional(),
  payment: z.string().trim().optional(),
  paket: z.string().trim().optional(),
  finalPrice: z.string().trim().regex(/^\d*$/, "Final price harus berupa angka bulat positif atau kosong").optional(),
  scheduleUp: z.string().trim().optional(),
  outputIg: optionalLink("Output IG"),
  outputTiktok: optionalLink("Output TikTok"),
});

export function getKolChanges(original: KolItem, draft: KolItem): Partial<KolItem> {
  return Object.fromEntries(KOL_FIELDS
    .filter(({ key }) => draft[key].trim() !== original[key].trim())
    .map(({ key }) => [key, draft[key].trim()]));
}
