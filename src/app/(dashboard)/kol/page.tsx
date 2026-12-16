"use client";

import { useIsAdmin } from "@/components/layout/access";

import { usePagination } from "@/hooks/use-pagination";
import { ListPagination } from "@/components/shared/list-pagination";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Search, Users2 } from "lucide-react";
import { PageOverview } from "@/components/layout/page-overview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PackageManager } from "@/components/kol/package-manager";
import { KolTable } from "@/components/kol/kol-table";
import { KolFormDrawer } from "@/components/kol/kol-form-drawer";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { NewSheetTabDialog } from "@/components/shared/new-sheet-tab-dialog";
import { ActiveTabSwitcher } from "@/components/shared/active-tab-switcher";
import { UnmappedColumnsWarning } from "@/components/shared/unmapped-columns-warning";
import { ApiRequestError, fetcher } from "@/lib/fetcher";
import { KOL_ACTION_OPTIONS } from "@/lib/kol/constants";
import type { SheetRow } from "@/types";
import { KOL_FIELDS, type KolItem } from "@/lib/kol/schema";

const ALL_STATUS = "all";

interface KolListResponse {
  rows: SheetRow<KolItem>[];
  header: string[];
  unmappedFields: string[];
}

export default function KolPage() {
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const isAdmin = useIsAdmin();
  const { data, error, isLoading, mutate } = useSWR<KolListResponse>(
    "/api/kol",
    fetcher,
    { revalidateOnFocus: !isInlineEditing }
  );

  const { data: tabState } = useSWR<{ activeGid: number }>(isAdmin ? "/api/sheets/tabs?target=kol" : null, fetcher);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL_STATUS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<SheetRow<KolItem> | null>(null);
  const [deletingRow, setDeletingRow] = useState<SheetRow<KolItem> | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const rows = useMemo(() => data?.rows ?? [], [data]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSearch = !q || row.data.username.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === ALL_STATUS || row.data.action === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const pagination = usePagination(filteredRows, JSON.stringify([search, tabState?.activeGid, statusFilter]));

  function openCreateDrawer() {
    setEditingRow(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(row: SheetRow<KolItem>) {
    setEditingRow(row);
    setDrawerOpen(true);
  }

  async function handleSubmit(values: KolItem) {
    try {
      if (editingRow) {
        const res = await fetch(`/api/kol/${editingRow.rowNumber}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        const body = await res.json();
        if (!res.ok) throw new ApiRequestError(body.error);
        toast.success("Data KOL berhasil diperbarui.");
      } else {
        const res = await fetch("/api/kol", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        const body = await res.json();
        if (!res.ok) throw new ApiRequestError(body.error);
        toast.success("Data KOL berhasil ditambahkan.");
      }
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan data.");
      throw err;
    }
  }

  async function handleInlineSave(row: SheetRow<KolItem>, changes: Partial<KolItem>) {
    const res = await fetch(`/api/kol/${row.rowNumber}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const body = await res.json();
    if (!res.ok) throw new ApiRequestError(body.error ?? "Gagal menyimpan perubahan.");
    await mutate((current) => current ? {
      ...current,
      rows: current.rows.map((item) => item.rowNumber === row.rowNumber
        ? { ...item, data: { ...item.data, ...changes } } : item),
    } : current, { revalidate: false });
    toast.success("Perubahan KOL berhasil disimpan.");
  }

  async function handleQuickActionChange(row: SheetRow<KolItem>, action: string) {
    const previous = data;
    if (previous) {
      mutate(
        {
          ...previous,
          rows: rows.map((r) =>
            r.rowNumber === row.rowNumber ? { ...r, data: { ...r.data, action } } : r
          ),
        },
        { revalidate: false }
      );
    }

    try {
      const res = await fetch(`/api/kol/${row.rowNumber}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const body = await res.json();
      if (!res.ok) throw new ApiRequestError(body.error);
      toast.success(`Status ${row.data.username} diperbarui ke "${action}".`);
    } catch (err) {
      mutate(previous);
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui status.");
    }
  }

  async function handleDelete() {
    if (!deletingRow) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/kol/${deletingRow.rowNumber}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new ApiRequestError(body.error);
      toast.success("Data KOL berhasil dihapus.");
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
      <PageOverview kind="kol" total={rows.length} secondary={rows.filter((row) => row.data.scheduleUp.trim()).length} loading={isLoading} unavailable={!!error} />
      <section className="data-panel space-y-5" aria-label="Daftar KOL">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Daftar kolaborasi</h2><span className="text-xs text-muted-foreground">{error ? "Data tidak tersedia" : isLoading ? "Memuat…" : `${filteredRows.length} ditampilkan`}</span></div>
      <fieldset disabled={isInlineEditing} className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between disabled:opacity-60">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-3.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari username..."
              className="pl-11" aria-label="Cari KOL"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value ?? ALL_STATUS)}
          >
            <SelectTrigger className="w-full sm:w-44">
              {/* base-ui's SelectValue shows the raw value by default; render
                  the human label explicitly since "all" !== "Semua Status". */}
              <SelectValue placeholder="Semua Status">
                {(value: string | null) => (value === ALL_STATUS ? "Semua Status" : value)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUS}>Semua Status</SelectItem>
              {KOL_ACTION_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isAdmin && <ActiveTabSwitcher target="kol" />}
        </div>
        {isAdmin && <div className="flex flex-wrap gap-2">
          <PackageManager />
          <NewSheetTabDialog target="kol" />
          <Button onClick={openCreateDrawer}>
            <Plus className="size-4" />
            Tambah KOL
          </Button>
        </div>}
      </fieldset>

      {data && (
        <UnmappedColumnsWarning
          header={data.header}
          unmappedFields={data.unmappedFields}
          fields={KOL_FIELDS}
        />
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={() => mutate()} />
      ) : !isLoading && filteredRows.length === 0 ? (
        <EmptyState
          icon={Users2}
          title={rows.length === 0 ? "Belum ada data KOL" : "Tidak ditemukan"}
          description={
            rows.length === 0
              ? isAdmin ? "Tambahkan KOL pertama untuk mulai mengisi sheet." : "Belum ada data untuk ditampilkan."
              : "Coba ubah kata kunci atau filter status."
          }
          action={
            isAdmin && rows.length === 0 ? (
              <Button size="sm" onClick={openCreateDrawer}>
                <Plus className="size-4" />
                Tambah KOL
              </Button>
            ) : undefined
          }
        />
      ) : (
        <KolTable
          rows={pagination.rows}
          offset={pagination.offset}
          isLoading={isLoading}
          onEdit={openEditDrawer}
          onDelete={setDeletingRow}
          onQuickActionChange={handleQuickActionChange}
          onSave={handleInlineSave}
          onEditingChange={setIsInlineEditing}
        />
      )}

      {!error && !isLoading && <ListPagination {...pagination} disabled={isInlineEditing} />}
      </section>

      <KolFormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initial={editingRow}
        onSubmit={handleSubmit}
      />

      <ConfirmDeleteDialog kind="kol"
        open={!!deletingRow}
        onOpenChange={(open) => !open && setDeletingRow(null)}
        isDeleting={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
