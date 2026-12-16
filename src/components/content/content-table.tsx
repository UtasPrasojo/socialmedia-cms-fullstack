"use client";

import { useIsAdmin } from "@/components/layout/access";

import { ContentCards } from "./content-cards";
import { RecordCardSkeleton } from "@/components/shared/record-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ImagePreview } from "@/components/shared/image-preview";
import { LinkCell } from "@/components/shared/link-cell";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { Pencil, Trash2 } from "lucide-react";
import type { SheetRow } from "@/types";
import type { ContentItem } from "@/lib/content/schema";

interface ContentTableProps {
  offset?: number;
  rows: SheetRow<ContentItem>[];
  isLoading: boolean;
  onEdit: (row: SheetRow<ContentItem>) => void;
  onDelete: (row: SheetRow<ContentItem>) => void;
}

const COLUMN_COUNT = 6;

export function ContentTable({ rows, offset = 0, isLoading, onEdit, onDelete }: ContentTableProps) {
  const isAdmin = useIsAdmin();
  return (
    <>
    {isLoading ? <RecordCardSkeleton /> : <ContentCards rows={rows} offset={offset} onEdit={onEdit} onDelete={onDelete} />}
    <div className="hidden lg:block overflow-x-auto rounded-2xl border border-border/70 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead className="w-20">Preview</TableHead>
            <TableHead>Referensi</TableHead>
            <TableHead>Link File</TableHead>
            <TableHead className="min-w-48">Comment</TableHead>
            {isAdmin && <TableHead className="w-24 text-right">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeleton columns={COLUMN_COUNT} />
          ) : (
            rows.map((row, index) => (
              <TableRow key={row.rowNumber}>
                <TableCell className="text-muted-foreground">{offset + index + 1}</TableCell>
                <TableCell>
                  <ImagePreview url={row.data.previewUrl ?? row.data.preview} />
                </TableCell>
                <TableCell className="max-w-56 align-top">
                  <p className="line-clamp-3 text-sm font-medium">{row.data.referensi}</p>
                </TableCell>
                <TableCell className="align-top">
                  <LinkCell url={row.data.linkFile} />
                </TableCell>
                <TableCell className="max-w-72 align-top">
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {row.data.comment || "-"}
                  </p>
                </TableCell>
                {isAdmin && <TableCell className="align-top">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label="Edit content" onClick={() => onEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      aria-label="Hapus content"
                      onClick={() => onDelete(row)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
    </>
  );
}
