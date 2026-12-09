"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { packageValue, type KolPackage } from "@/lib/kol/packages/schema";

export function PackagePicker({ value, onChange, disabled, id }: { value: string; onChange: (value: string) => void; disabled?: boolean; id?: string }) {
  const { data, error, isLoading, mutate } = useSWR<{ packages: KolPackage[] }>("/api/kol/packages", fetcher);
  const packages = data?.packages ?? [];
  const selected = packages.find((item) => packageValue(item) === value);
  return <div className="space-y-2 min-w-44">
    <select id={id} aria-label="Paket KOL" disabled={disabled || isLoading || !!error} className="h-11 w-full rounded-xl border bg-background px-3 text-sm" value={selected?.id ?? (value ? "legacy" : "")} onChange={(event) => { const item = packages.find((p) => p.id === event.target.value); onChange(item ? packageValue(item) : ""); }}>
      <option value="">{isLoading ? "Memuat paket…" : "Tanpa paket"}</option>
      {value && !selected && <option value="legacy">{value.split("\n")[0]} (tersimpan)</option>}
      {packages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
    {value.includes("\n") && <p className="whitespace-pre-line text-xs text-muted-foreground">{value.split("\n").slice(1).join("\n")}</p>}
    {error ? <button type="button" onClick={() => mutate()} className="text-xs text-destructive">Gagal memuat paket. Coba lagi</button> : !isLoading && !packages.length && <p className="text-xs text-muted-foreground">Buat paket melalui tombol Kelola Paket.</p>}
  </div>;
}
