const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** Formats a raw numeric string (as stored in the sheet) into "Rp 1.500.000". */
export function formatRupiah(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "-";
  return rupiahFormatter.format(Number(digits));
}

/** Strips everything but digits, for turning a formatted currency input back into a raw value. */
export function toRawNumber(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

export function isValidUrl(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
