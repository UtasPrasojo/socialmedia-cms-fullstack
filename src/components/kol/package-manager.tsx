"use client";
import { WorkflowMascot } from "@/components/brand/workflow-mascot";
import { useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Package, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { fetcher } from "@/lib/fetcher";
import { formatMenu, packageSchema, type KolPackage } from "@/lib/kol/packages/schema";

export function PackageManager() {
  const [open, setOpen] = useState(false);
  const { data, error, isLoading, mutate } = useSWR<{ packages: KolPackage[] }>(open ? "/api/kol/packages" : null, fetcher);
  const [draft, setDraft] = useState<{ id?: string; name: string; menu: string } | null>(null);
  const [deleting, setDeleting] = useState<KolPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [message, setMessage] = useState("");
  async function submit(remove = false) {
    if (busyRef.current) return;
    const parsed = packageSchema.safeParse(draft);
    if (!remove && !parsed.success) { setMessage(parsed.error.issues[0].message); return; }
    if (remove && !deleting) return;
    busyRef.current = true; setBusy(true); setMessage("");
    try {
      const id = remove ? deleting?.id : draft?.id;
      const response = await fetch(`/api/kol/packages${id ? `/${encodeURIComponent(id)}` : ""}`, {
        method: remove ? "DELETE" : id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: remove ? undefined : JSON.stringify(parsed.success ? parsed.data : {}),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Gagal menyimpan paket.");
      await mutate((current) => ({ packages: remove
        ? (current?.packages ?? []).filter((item) => item.id !== id)
        : id ? (current?.packages ?? []).map((item) => item.id === id ? body.package : item)
        : [...(current?.packages ?? []), body.package] }), { revalidate: false });
      setDraft(null); setDeleting(null);
      toast.success(remove ? "Paket dihapus." : "Paket berhasil disimpan.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Terjadi kesalahan."); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <>
    <Button variant="outline" onClick={() => { setOpen(true); setDraft(null); setDeleting(null); setMessage(""); }}><Package className="size-4" />Kelola Paket</Button>
    <Dialog open={open} onOpenChange={(next) => { if (!busy) setOpen(next); }}>
      <DialogContent className="workflow-modal workflow-package-modal max-h-[90dvh] overflow-y-auto" showCloseButton={!busy}>
        <DialogHeader className="workflow-modal-heading"><WorkflowMascot kind="kol" action={deleting ? "delete" : draft ? "input" : "manage"} /><DialogTitle>Paket KOL</DialogTitle><DialogDescription>Susun paket dan menu untuk kolaborasi. Perubahan katalog tidak mengubah paket yang sudah tersimpan pada KOL.</DialogDescription></DialogHeader>
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        {draft ? <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="space-y-2"><Label htmlFor="package-name">Nama paket</Label><Input id="package-name" autoFocus disabled={busy} value={draft.name} placeholder="Contoh: Paket Lunch" onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="package-menu">Daftar menu</Label><Textarea id="package-menu" disabled={busy} rows={7} value={draft.menu} placeholder={"- Beef Charsiu\n- Roast Chicken\n- Es teh\n- Es teh tarik"} onChange={(event) => setDraft({ ...draft, menu: event.target.value })} onBlur={() => setDraft({ ...draft, menu: formatMenu(draft.menu) })} /><p className="text-xs text-muted-foreground">Satu menu per baris. Tanda “-” ditambahkan otomatis setelah selesai mengetik.</p></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => { setDraft(null); setMessage(""); }}>Batal</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />}Simpan paket</Button></div>
        </form> : deleting ? <div className="space-y-4"><p>Hapus paket <strong>{deleting.name}</strong> dari katalog?</p><p className="whitespace-pre-line rounded-xl bg-muted p-4 text-sm">{deleting.menu}</p><div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => { setDeleting(null); setMessage(""); }}>Batal</Button><Button variant="destructive" disabled={busy} onClick={() => void submit(true)}>Ya, hapus paket</Button></div></div> : <div className="space-y-3">
          <Button disabled={isLoading || !!error} onClick={() => { setDraft({ name: "", menu: "" }); setMessage(""); }}><Plus className="size-4" />Tambah paket</Button>
          {isLoading ? <p role="status">Memuat paket…</p> : error ? <div><p role="alert">Gagal memuat paket.</p><Button variant="outline" onClick={() => mutate()}>Coba lagi</Button></div> : !data?.packages.length ? <p className="py-8 text-center text-sm text-muted-foreground">Belum ada paket. Buat paket pertama untuk KOL Anda.</p> : data.packages.map((item) => <article key={item.id} className="rounded-2xl border p-4"><h3 className="font-semibold">{item.name}</h3><p className="mt-2 whitespace-pre-line break-words text-sm text-muted-foreground">{item.menu}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => { setDraft(item); setMessage(""); }}>Edit {item.name}</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => { setDeleting(item); setMessage(""); }}>Hapus {item.name}</Button></div></article>)}
        </div>}
      </DialogContent>
    </Dialog>
  </>;
}
