"use client";

import AnimatedContent from "@/components/react-bits/animated-content";
import { ImagePreview } from "@/components/shared/image-preview";
import { LinkCell } from "@/components/shared/link-cell";
import { ShowcaseCard } from "@/components/shared/showcase-card";
import { isValidUrl } from "@/lib/format";
import { FileText, MessageSquare } from "lucide-react";
import type { SheetRow } from "@/types";
import type { ContentItem } from "@/lib/content/schema";

export function ContentCards({ rows, offset = 0, onEdit, onDelete }: {
  offset?: number;
  rows: SheetRow<ContentItem>[];
  onEdit: (row: SheetRow<ContentItem>) => void;
  onDelete: (row: SheetRow<ContentItem>) => void;
}) {
  return <div className="showcase-gallery lg:hidden">
    {rows.map((row, index) => {
      const title = isValidUrl(row.data.referensi) ? `Referensi konten ${offset + index + 1}` : row.data.referensi || `Konten ${offset + index + 1}`;
      return <AnimatedContent key={row.rowNumber} distance={10} duration={0.35} delay={Math.min(index, 3) * 0.035}>
        <ShowcaseCard title={title} category="Pustaka konten" number={offset + index + 1} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} tabs={[
          { label: "Preview", content: <>
            <div className="showcase-image"><ImagePreview url={row.data.previewUrl ?? row.data.preview} variant="card" /></div>
            <p className="showcase-caption">{row.data.comment || "Ketuk gambar untuk melihat preview lengkap."}</p>
          </> },
          { label: "Catatan", content: <div className="showcase-copy"><MessageSquare className="size-7" /><h4>Catatan konten</h4><p>{row.data.comment || "Belum ada catatan untuk konten ini."}</p><h4>Referensi</h4><p>{row.data.referensi || "Belum ada referensi."}</p></div> },
          { label: "File", content: <div className="showcase-copy"><FileText className="size-7" /><h4>Aset & referensi</h4><p>Buka file asli atau sumber referensi konten ini.</p><div className="showcase-link"><span>File konten</span><LinkCell url={row.data.linkFile} label="Buka file" /></div><div className="showcase-link"><span>Sumber referensi</span><LinkCell url={row.data.referensi} label="Buka referensi" /></div></div> },
        ]} />
      </AnimatedContent>;
    })}
  </div>;
}
