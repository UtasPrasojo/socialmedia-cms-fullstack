"use client";

import { useIsAdmin } from "@/components/layout/access";

import AnimatedContent from "@/components/react-bits/animated-content";
import { LinkCell } from "@/components/shared/link-cell";
import { ShowcaseCard } from "@/components/shared/showcase-card";
import { SelectAction } from "@/components/shared/select-action";
import { KOL_ACTION_OPTIONS } from "@/lib/kol/constants";
import { formatRupiah } from "@/lib/format";
import { CalendarDays, Link2 } from "lucide-react";
import type { SheetRow } from "@/types";
import type { KolItem } from "@/lib/kol/schema";

export function KolCards({ rows, offset = 0, onEdit, onDelete, onQuickActionChange }: {
  offset?: number;
  rows: SheetRow<KolItem>[];
  onEdit: (row: SheetRow<KolItem>) => void;
  onDelete: (row: SheetRow<KolItem>) => void;
  onQuickActionChange: (row: SheetRow<KolItem>, action: string) => void;
}) {
  const isAdmin = useIsAdmin();
  return <div className="showcase-gallery lg:hidden">
    {rows.map((row, index) => <AnimatedContent key={row.rowNumber} distance={10} duration={0.35} delay={Math.min(index, 3) * 0.035}>
      <ShowcaseCard title={row.data.username || `KOL ${offset + index + 1}`} category="Kolaborasi kreator" number={offset + index + 1} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} tabs={[
        { label: "Ringkasan", content: <div className="showcase-copy">
          <div className="showcase-link"><span>Status</span>{isAdmin ? <SelectAction label={`Status ${row.data.username}`} value={row.data.action} options={KOL_ACTION_OPTIONS} onChange={(value) => onQuickActionChange(row, value)} /> : <span>{row.data.action || "—"}</span>}</div>
          <div><p className="text-xs">Harga final</p><p className="showcase-price">{formatRupiah(row.data.finalPrice)}</p></div>
          <dl className="showcase-details"><div><dt>Paket</dt><dd className="whitespace-pre-line">{row.data.paket || "—"}</dd></div><div><dt>Pembayaran</dt><dd>{row.data.payment || "—"}</dd></div></dl>
          <h4>Keputusan sebelum nego</h4><p>{row.data.keputusanSebelumNego || "Belum ada catatan."}</p>
        </div> },
        { label: "Jadwal", content: <div className="showcase-copy"><CalendarDays className="size-7" /><h4>Agenda kolaborasi</h4><dl className="showcase-details"><div><dt>Jadwal</dt><dd>{row.data.schedule || "Belum dijadwalkan"}</dd></div><div><dt>Jadwal upload</dt><dd>{row.data.scheduleUp || "Belum dijadwalkan"}</dd></div></dl></div> },
        { label: "Output", content: <div className="showcase-copy"><Link2 className="size-7" /><h4>Hasil kolaborasi</h4><p>Konten yang ditautkan untuk kreator ini.</p><div className="showcase-link"><span>Instagram</span><LinkCell url={row.data.outputIg} label="Buka" /></div><div className="showcase-link"><span>TikTok</span><LinkCell url={row.data.outputTiktok} label="Buka" /></div></div> },
      ]} />
    </AnimatedContent>)}
  </div>;
}
