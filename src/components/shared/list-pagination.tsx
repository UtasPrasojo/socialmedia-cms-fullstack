"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES } from "@/hooks/use-pagination";

export function ListPagination({ page, pageCount, pageSize, total, offset, onPageChange, onPageSizeChange, disabled = false }: {
  page: number; pageCount: number; pageSize: number; total: number; offset: number;
  onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void; disabled?: boolean;
}) {
  return <nav aria-label="Pagination daftar" className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-5">
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      <p role="status">{total ? offset + 1 : 0}–{Math.min(offset + pageSize, total)} dari {total} data</p>
      <label className="flex items-center gap-2">Per halaman<select aria-label="Data per halaman" disabled={disabled} value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="rounded-lg border bg-background px-2 py-2 text-foreground">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
    </div>
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Halaman sebelumnya" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft className="size-4" /></Button>
      <span className="px-2 text-xs tabular-nums">Halaman {page} / {pageCount}</span>
      <Button variant="outline" size="icon" aria-label="Halaman berikutnya" disabled={disabled || page >= pageCount} onClick={() => onPageChange(page + 1)}><ChevronRight className="size-4" /></Button>
    </div>
  </nav>;
}
