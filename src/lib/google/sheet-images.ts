import { createHash } from "node:crypto";
import { getSheetsAuth } from "./sheets-client";
import { extractSheetImages, type SheetImage } from "./xlsx-images";

export interface CachedSheetImage extends SheetImage { version: string }
const CACHE_MS = 60_000;
const MAX_CACHE_BYTES = 64 * 1024 * 1024;
const cache = new Map<string, { expires: number; images: CachedSheetImage[]; size: number }>();
const pending = new Map<string, Promise<CachedSheetImage[]>>();

export function invalidateSheetImages(spreadsheetId: string, gid: number) {
  cache.delete(`${spreadsheetId}:${gid}`);
  pending.delete(`${spreadsheetId}:${gid}`);
}

/** Read-only, authenticated export. Only the selected tab is downloaded. */
export async function getSheetImages(spreadsheetId: string, gid: number, title: string): Promise<CachedSheetImage[]> {
  const key = `${spreadsheetId}:${gid}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.images;
  if (pending.has(key)) return pending.get(key)!;
  const request = (async () => {
    const response = await getSheetsAuth().request<ArrayBuffer>({
      url: `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/export`,
      params: { format: "xlsx", gid },
      responseType: "arraybuffer",
      timeout: 45_000,
    });
    if (response.data.byteLength > 80 * 1024 * 1024) throw new Error("Ekspor gambar spreadsheet terlalu besar.");
    const images = extractSheetImages(new Uint8Array(response.data), title).map((image) => ({
      ...image, version: createHash("sha256").update(image.bytes).digest("hex").slice(0, 24),
    }));
    return images;
  })();
  pending.set(key, request);
  try {
    const images = await request;
    const size = images.reduce((sum, image) => sum + image.bytes.byteLength, 0);
    if (size > MAX_CACHE_BYTES) throw new Error("Gambar pada tab melebihi batas ukuran cache.");
    // A write may have invalidated this export while the network request was running.
    if (pending.get(key) === request) {
      cache.delete(key);
      for (const [oldKey, entry] of cache) if (entry.expires <= Date.now()) cache.delete(oldKey);
      let total = [...cache.values()].reduce((sum, item) => sum + item.size, 0);
      for (const [oldKey, entry] of cache) {
        if (total + size <= MAX_CACHE_BYTES && cache.size < 4) break;
        cache.delete(oldKey); total -= entry.size;
      }
      cache.set(key, { expires: Date.now() + CACHE_MS, images, size });
    }
    return images;
  }
  finally { if (pending.get(key) === request) pending.delete(key); }
}
