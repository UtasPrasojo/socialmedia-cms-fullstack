"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { LinkCell } from "@/components/shared/link-cell";
import { SelectAction } from "@/components/shared/select-action";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { KOL_ACTION_OPTIONS } from "@/lib/kol/constants";
import { formatRupiah } from "@/lib/format";
import { Pencil, Trash2 } from "lucide-react";
import type { SheetRow } from "@/types";
import type { KolItem } from "@/lib/kol/schema";

interface KolTableProps {
  rows: SheetRow<KolItem>[];
  isLoading: boolean;
  onEdit: (row: SheetRow<KolItem>) => void;
  onDelete: (row: SheetRow<KolItem>) => void;
  onQuickActionChange: (row: SheetRow<KolItem>, action: string) => void;
}

const COLUMN_COUNT = 11;

export function KolTable({
  rows,
  isLoading,
  onEdit,
  onDelete,
  onQuickActionChange,
}: KolTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-background">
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
            <TableHead className="w-24 text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeleton columns={COLUMN_COUNT} />
          ) : (
            rows.map((row, index) => (
              <TableRow key={row.rowNumber}>
                <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                <TableCell className="font-medium">{row.data.username}</TableCell>
                <TableCell className="max-w-56">
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {row.data.keputusanSebelumNego || "-"}
                  </p>
                </TableCell>
                <TableCell>
                  <SelectAction
                    value={row.data.action}
                    options={KOL_ACTION_OPTIONS}
                    onChange={(value) => onQuickActionChange(row, value)}
                  />
                </TableCell>
                <TableCell className="text-sm">{row.data.schedule || "-"}</TableCell>
                <TableCell className="text-sm">{row.data.payment || "-"}</TableCell>
                <TableCell className="text-sm">{row.data.paket || "-"}</TableCell>
                <TableCell className="text-sm font-medium tabular-nums">
                  {formatRupiah(row.data.finalPrice)}
                </TableCell>
                <TableCell className="text-sm">{row.data.scheduleUp || "-"}</TableCell>
                <TableCell>
                  <LinkCell url={row.data.outputIg} label="IG" />
                </TableCell>
                <TableCell>
                  <LinkCell url={row.data.outputTiktok} label="TikTok" />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => onDelete(row)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
