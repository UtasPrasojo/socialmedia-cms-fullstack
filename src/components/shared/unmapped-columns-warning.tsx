import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { FieldConfig } from "@/types";

interface UnmappedColumnsWarningProps {
  header: string[];
  unmappedFields: string[];
  fields: FieldConfig[];
}

/**
 * Surfaces column-mapping problems in the UI instead of only failing loudly on
 * write. `unmappedFields`/`header` come straight from the GET response (see
 * `fetchSheetTable` in lib/google/sheets-service.ts) — if a configured field's
 * aliases don't match anything in the sheet's actual header row, it shows up
 * here so an admin can fix the sheet (or the gid) without guessing.
 */
export function UnmappedColumnsWarning({
  header,
  unmappedFields,
  fields,
}: UnmappedColumnsWarningProps) {
  if (unmappedFields.length === 0) return null;

  const labels = unmappedFields
    .map((key) => fields.find((f) => f.key === key)?.label ?? key)
    .join(", ");

  return (
    <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 [&_svg]:text-amber-600 dark:[&_svg]:text-amber-400">
      <TriangleAlert />
      <AlertTitle>Kolom tidak ditemukan: {labels}</AlertTitle>
      <AlertDescription className="text-amber-900/80 dark:text-amber-200/80">
        Header sheet yang terbaca saat ini:{" "}
        {header.length > 0 ? header.map((h) => `"${h}"`).join(", ") : "(kosong)"}.
        Pastikan tab (gid) yang dikonfigurasi di env var sudah benar, dan nama
        kolom di atas cocok dengan salah satu kolom di sheet.
      </AlertDescription>
    </Alert>
  );
}
