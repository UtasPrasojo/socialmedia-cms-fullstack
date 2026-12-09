import { z } from "zod";

export const PACKAGE_SHEET_TITLE = "Minduck Paket KOL";
export function formatMenu(value: string): string {
  return value.split(/\r?\n/).map((line) => line.trim().replace(/^(?:[-*•]\s*|\d+[.)]\s+)/, "").trim()).filter(Boolean).map((line) => `- ${line}`).join("\n");
}
export const packageSchema = z.object({
  name: z.string().trim().min(1, "Nama paket wajib diisi").max(100, "Nama paket maksimal 100 karakter").refine((v) => !/[\r\n]/.test(v), "Nama paket harus satu baris"),
  menu: z.string().max(10000, "Daftar menu terlalu panjang").transform(formatMenu).pipe(z.string().min(1, "Isi minimal satu menu")),
});
export type PackageInput = z.infer<typeof packageSchema>;
export type KolPackage = PackageInput & { id: string };
export function packageValue(item: PackageInput): string { return `${item.name}\n${formatMenu(item.menu)}`; }
