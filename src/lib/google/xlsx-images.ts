import { posix } from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { XMLParser } from "fast-xml-parser";

export interface SheetImage { row: number; column: number; bytes: Uint8Array; contentType: string }
const parser = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, processEntities: true });
// XML relationships, rather than archive order, determine which picture belongs to a cell.
interface XmlNode { [key: string]: XmlNode | XmlNode[] | string | number | undefined }
function object(value: unknown): XmlNode { return value && typeof value === "object" ? value as XmlNode : {}; }
function array(value: unknown): XmlNode[] { return value == null ? [] : (Array.isArray(value) ? value : [value]).map(object); }
function attribute(node: XmlNode, name: string): string { return String(node[`@_${name}`] ?? ""); }

export function extractSheetImages(archive: Uint8Array, title: string): SheetImage[] {
  let expandedSize = 0;
  const files = unzipSync(archive, { filter: (entry) => {
    if (!/\.(xml|rels|png|jpe?g|gif|webp)$/i.test(entry.name)) return false;
    expandedSize += entry.originalSize;
    if (expandedSize > 150 * 1024 * 1024) throw new Error("Spreadsheet image export is too large.");
    return true;
  } });
  const xml = (path: string): XmlNode => {
    if (!files[path]) return {};
    const source = strFromU8(files[path]);
    if (/<!DOCTYPE/i.test(source)) throw new Error("Unsupported XML document type.");
    return parser.parse(source) as XmlNode;
  };
  function relationships(path: string) {
    const rels = object(xml(posix.join(posix.dirname(path), "_rels", `${posix.basename(path)}.rels`)).Relationships);
    const result = new Map<string, string>();
    for (const rel of array(rels.Relationship)) {
      if (attribute(rel, "TargetMode") === "External") continue;
      const target = attribute(rel, "Target");
      const resolved = target.startsWith("/") ? target.slice(1) : posix.normalize(posix.join(posix.dirname(path), target));
      if (resolved.startsWith("xl/")) result.set(attribute(rel, "Id"), resolved);
    }
    return result;
  }
  const workbookPath = "xl/workbook.xml";
  const sheets = array(object(object(xml(workbookPath).workbook).sheets).sheet);
  const sheet = sheets.find((sheet) => attribute(sheet, "name") === title);
  if (!sheet) throw new Error("Tab tidak ditemukan di ekspor spreadsheet.");
  const sheetPath = relationships(workbookPath).get(attribute(sheet, "id"));
  if (!sheetPath) throw new Error("Relasi tab spreadsheet tidak ditemukan.");
  const worksheet = object(xml(sheetPath).worksheet);
  const defaultHeight = Number(attribute(object(worksheet.sheetFormatPr), "defaultRowHeight")) || 15;
  const heights = new Map<number, number>();
  for (const row of array(object(worksheet.sheetData).row)) {
    heights.set(Number(attribute(row, "r")) - 1, Number(attribute(row, "ht")) || defaultHeight);
  }
  const images: SheetImage[] = [];
  const sheetRels = relationships(sheetPath);
  for (const drawing of array(worksheet.drawing)) {
    const drawingPath = sheetRels.get(attribute(drawing, "id"));
    if (!drawingPath) continue;
    const drawingRels = relationships(drawingPath);
    const root = object(xml(drawingPath).wsDr);
    for (const anchor of [...array(root.oneCellAnchor), ...array(root.twoCellAnchor)]) {
      const from = object(anchor.from);
      let row = Number(from.row);
      const column = Number(from.col);
      let offset = Number(from.rowOff) || 0;
      if (!Number.isInteger(row) || !Number.isInteger(column) || row < 0 || column < 0) continue;
      // Google exports floating pictures with offsets that can exceed the anchor row.
      // Heights are points; drawing offsets use EMUs (12,700 per point).
      while (row < 1000 && offset >= (heights.get(row) ?? defaultHeight) * 12700) {
        offset -= (heights.get(row) ?? defaultHeight) * 12700;
        row++;
      }
      if (row < 1 || row >= 1000 || column >= 26) continue;
      const blip = object(object(object(anchor.pic).blipFill).blip);
      const imagePath = drawingRels.get(attribute(blip, "embed"));
      if (!imagePath || !files[imagePath]) continue;
      const extension = posix.extname(imagePath).toLowerCase();
      const contentType = ({ ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" } as Record<string, string>)[extension];
      if (contentType) images.push({ row: row + 1, column, bytes: files[imagePath], contentType });
    }
  }
  return images;
}
