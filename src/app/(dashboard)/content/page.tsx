"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContentTable } from "@/components/content/content-table";
import { ContentFormDrawer } from "@/components/content/content-form-drawer";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { NewSheetTabDialog } from "@/components/shared/new-sheet-tab-dialog";
import { ActiveTabSwitcher } from "@/components/shared/active-tab-switcher";
import { UnmappedColumnsWarning } from "@/components/shared/unmapped-columns-warning";
import { ApiRequestError, fetcher } from "@/lib/fetcher";
import type { SheetRow } from "@/types";
import { CONTENT_FIELDS, type ContentItem } from "@/lib/content/schema";

interface ContentListResponse {
  rows: SheetRow<ContentItem>[];
  header: string[];
  unmappedFields: string[];
}

export default function ContentPage() {
  const { data, error, isLoading, mutate } = useSWR<ContentListResponse>(
    "/api/content",
    fetcher
  );

  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<SheetRow<ContentItem> | null>(null);
  const [deletingRow, setDeletingRow] = useState<SheetRow<ContentItem> | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const rows = useMemo(() => data?.rows ?? [], [data]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.data.referensi, row.data.comment, row.data.linkFile]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [rows, search]);

  function openCreateDrawer() {
    setEditingRow(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(row: SheetRow<ContentItem>) {
    setEditingRow(row);
    setDrawerOpen(true);
  }

  async function handleSubmit(values: ContentItem) {
    try {
      if (editingRow) {
        await mutate(async (current) => {
          const res = await fetch(`/api/content/${editingRow.rowNumber}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
          });
          const body = await res.json();
          if (!res.ok) throw new ApiRequestError(body.error);
          return current;
        }, { revalidate: true });
        toast.success("Konten berhasil diperbarui.");
      } else {
        await mutate(async (current) => {
          const res = await fetch("/api/content", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
          });
          const body = await res.json();
          if (!res.ok) throw new ApiRequestError(body.error);
          return current;
        }, { revalidate: true });
        toast.success("Konten berhasil ditambahkan.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan data.");
      throw err;
    }
  }

  async function handleDelete() {
    if (!deletingRow) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/content/${deletingRow.rowNumber}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new ApiRequestError(body.error);
      toast.success("Konten berhasil dihapus.");
      setDeletingRow(null);
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus data.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari referensi atau comment..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <ActiveTabSwitcher target="content" />
        </div>
        <div className="flex gap-2">
          <NewSheetTabDialog target="content" />
          <Button onClick={openCreateDrawer}>
            <Plus className="size-4" />
            Tambah Konten
          </Button>
        </div>
      </div>

      {data && (
        <UnmappedColumnsWarning
          header={data.header}
          unmappedFields={data.unmappedFields}
          fields={CONTENT_FIELDS}
        />
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={() => mutate()} />
      ) : !isLoading && filteredRows.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={rows.length === 0 ? "Belum ada data konten" : "Tidak ditemukan"}
          description={
            rows.length === 0
              ? "Tambahkan konten pertama untuk mulai mengisi sheet."
              : "Coba ubah kata kunci pencarian."
          }
          action={
            rows.length === 0 ? (
              <Button size="sm" onClick={openCreateDrawer}>
                <Plus className="size-4" />
                Tambah Konten
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ContentTable
          rows={filteredRows}
          isLoading={isLoading}
          onEdit={openEditDrawer}
          onDelete={setDeletingRow}
        />
      )}

      <ContentFormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initial={editingRow}
        onSubmit={handleSubmit}
      />

      <ConfirmDeleteDialog
        open={!!deletingRow}
        onOpenChange={(open) => !open && setDeletingRow(null)}
        isDeleting={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
