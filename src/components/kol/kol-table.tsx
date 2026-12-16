"use client";

import { useIsAdmin } from "@/components/layout/access";

import { useState } from "react";
import { KolEditableRow } from "./kol-editable-row";
import { KolCards } from "./kol-cards";
import { RecordCardSkeleton } from "@/components/shared/record-card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import type { SheetRow } from "@/types";
import type { KolItem } from "@/lib/kol/schema";

interface KolTableProps {
  offset?: number;
  rows: SheetRow<KolItem>[];
  isLoading: boolean;
  onSave: (row: SheetRow<KolItem>, changes: Partial<KolItem>) => Promise<void>;
  onEditingChange: (editing: boolean) => void;
  onEdit: (row: SheetRow<KolItem>) => void;
  onDelete: (row: SheetRow<KolItem>) => void;
  onQuickActionChange: (row: SheetRow<KolItem>, action: string) => void;
}

const COLUMN_COUNT = 12;

export function KolTable({
  rows,
  offset = 0,
  isLoading,
  onEdit,
  onDelete,
  onQuickActionChange,
  onSave,
  onEditingChange,
}: KolTableProps) {
  const isAdmin = useIsAdmin();
  const [editing, setEditing] = useState<number | null>(null);
  return (
    <>
    {isLoading ? <RecordCardSkeleton /> : <KolCards rows={rows} offset={offset} onEdit={onEdit} onDelete={onDelete} onQuickActionChange={onQuickActionChange} />}
    {isAdmin && <p className="hidden lg:block mb-3 text-xs text-muted-foreground">Klik sel atau tombol Edit untuk mengubah baris. Periksa perubahan, lalu konfirmasi Simpan.</p>}
    <div className="hidden lg:block overflow-x-auto rounded-2xl border border-border/70 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">NO</TableHead>
            <TableHead className="min-w-32">USERNAME</TableHead>
            <TableHead className="min-w-44">KEPUTUSAN SEBELUM NEGO</TableHead>
            <TableHead className="w-40">ACTION</TableHead>
            <TableHead className="min-w-28">SCHEDULE</TableHead>
            <TableHead className="min-w-28">PAYMENT</TableHead>
            <TableHead className="min-w-24">PAKET</TableHead>
            <TableHead className="min-w-32">FINAL PRICE</TableHead>
            <TableHead className="min-w-28">SCHEDULE UP</TableHead>
            <TableHead className="w-24">OUTPUT IG</TableHead>
            <TableHead className="w-28">OUTPUT TIKTOK</TableHead>
            {isAdmin && <TableHead className="sticky right-0 z-10 min-w-44 bg-white text-right">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeleton columns={COLUMN_COUNT} />
          ) : (
            rows.map((row, index) => <KolEditableRow key={row.rowNumber} row={row} index={offset + index}
              locked={editing !== null && editing !== row.rowNumber}
              onStart={() => { setEditing(row.rowNumber); onEditingChange(true); }}
              onFinish={() => { setEditing(null); onEditingChange(false); }}
              onSave={onSave} onDelete={onDelete} />)
          )}
        </TableBody>
      </Table>
    </div>
    </>
  );
}
