"use client";

import { useIsAdmin } from "@/components/layout/access";

import { usePagination } from "@/hooks/use-pagination";
import { ListPagination } from "@/components/shared/list-pagination";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { FileText, Plus, Search } from "lucide-react";
import { PageOverview } from "@/components/layout/page-overview";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  imageWarning?: string;
}

export default function ContentPage() {
  const isAdmin = useIsAdmin();
  const { data, error, isLoading, mutate } = useSWR<ContentListResponse>(
    "/api/content",
    fetcher
  );

  const { data: tabState } = useSWR<{ activeGid: number }>(isAdmin ? "/api/sheets/tabs?target=content" : null, fetcher);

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
      [row.data.preview, row.data.referensi, row.data.comment, row.data.linkFile]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [rows, search]);

  const pagination = usePagination(filteredRows, JSON.stringify([search, tabState?.activeGid]));

  function openCreateDrawer() {
    setEditingRow(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(row: SheetRow<ContentItem>) {
    setEditingRow(row);
    setDrawerOpen(true);
  }

  async function handleSubmit(values: Partial<ContentItem>) {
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
    <div className="min-w-0">
      <PageOverview kind="content" total={rows.length} secondary={rows.filter((row) => row.data.linkFile.trim()).length} loading={isLoading} unavailable={!!error} />
      <section className="data-panel space-y-5" aria-label="Daftar konten">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Pustaka konten</h2><span className="text-xs text-muted-foreground">{error ? "Data tidak tersedia" : isLoading ? "Memuat…" : `${filteredRows.length} ditampilkan`}</span></div>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-3.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari referensi atau comment..."
              className="pl-11" aria-label="Cari konten"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && <ActiveTabSwitcher target="content" />}
        </div>
        {isAdmin && <div className="flex flex-wrap gap-2">
          <NewSheetTabDialog target="content" />
          <Button onClick={openCreateDrawer}>
            <Plus className="size-4" />
            Tambah Konten
          </Button>
        </div>}
      </div>

      {data?.imageWarning && <Alert><AlertDescription>{data.imageWarning}</AlertDescription></Alert>}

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
              ? isAdmin ? "Tambahkan konten pertama untuk mulai mengisi sheet." : "Belum ada data untuk ditampilkan."
              : "Coba ubah kata kunci pencarian."
          }
          action={
            isAdmin && rows.length === 0 ? (
              <Button size="sm" onClick={openCreateDrawer}>
                <Plus className="size-4" />
                Tambah Konten
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ContentTable
          rows={pagination.rows}
          offset={pagination.offset}
          isLoading={isLoading}
          onEdit={openEditDrawer}
          onDelete={setDeletingRow}
        />
      )}

      {!error && !isLoading && <ListPagination {...pagination} />}
      </section>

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
