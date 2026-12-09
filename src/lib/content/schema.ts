import { z } from "zod";
import type { FieldConfig } from "@/types";

/**
 * Canonical field list for the "Manajemen Konten" sheet. `aliases` are matched
 * against the sheet's real header row (see `buildColumnMap` in
 * lib/google/sheets-service.ts), so the header cells can be worded slightly
 * differently from `label` and still resolve correctly.
 *
 * Assumption: the source sheet's minimal columns are Preview / Referensi /
 * Link File / Comment, as specified. Add more entries here (and their aliases)
 * if the real sheet has extra columns — no other code needs to change.
 */
export const CONTENT_FIELDS: FieldConfig<keyof ContentItem>[] = [
  {
    key: "preview",
    label: "Preview",
    aliases: ["preview", "image", "gambar", "thumbnail", "foto"],
    type: "image",
  },
  {
    key: "referensi",
    label: "Referensi",
    aliases: ["referensi", "reference", "ref", "sumber"],
    type: "text",
  },
  {
    key: "linkFile",
    label: "Link File",
    aliases: ["linkfile", "link", "file", "fileurl", "linkdrive"],
    type: "link",
  },
  {
    key: "comment",
    label: "Comment",
    aliases: ["comment", "komentar", "catatan", "note", "notes"],
    type: "text",
  },
];

export interface ContentItem {
  /** Read-only image endpoint; never written back into the sheet. */
  previewUrl?: string;
  preview: string;
  referensi: string;
  linkFile: string;
  comment: string;
}

export const contentFormSchema = z.object({
  preview: z.string().trim().optional().default(""),
  referensi: z.string().trim().min(1, "Referensi wajib diisi"),
  linkFile: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), {
      message: "Link file harus berupa URL (diawali http/https)",
    }),
  comment: z.string().trim().optional().default(""),
});

export type ContentFormInput = z.infer<typeof contentFormSchema>;

// PATCH validation must not apply create defaults: an omitted Preview must stay
// omitted, otherwise editing a note would clear an embedded image in Sheets.
export const contentPatchSchema = z.object({
  preview: z.string().trim().optional(),
  referensi: contentFormSchema.shape.referensi.optional(),
  linkFile: z.string().trim().refine((value) => value === "" || /^https?:\/\//i.test(value), {
    message: "Link file harus berupa URL (diawali http/https)",
  }).optional(),
  comment: z.string().trim().optional(),
});
