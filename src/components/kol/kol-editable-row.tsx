"use client";

import { useIsAdmin } from "@/components/layout/access";

import { WorkflowMascot } from "@/components/brand/workflow-mascot";
import { PackagePicker } from "./package-picker";
import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { LinkCell } from "@/components/shared/link-cell";
import { SelectAction } from "@/components/shared/select-action";
import { KOL_ACTION_OPTIONS } from "@/lib/kol/constants";
import { KOL_FIELDS, getKolChanges, kolPatchSchema, type KolItem } from "@/lib/kol/schema";
import { formatRupiah } from "@/lib/format";
import type { SheetRow } from "@/types";

export function KolEditableRow({ row, index, locked, onStart, onFinish, onSave, onDelete }: {
  row: SheetRow<KolItem>; index: number; locked: boolean;
  onStart: () => void; onFinish: () => void;
  onSave: (row: SheetRow<KolItem>, changes: Partial<KolItem>) => Promise<void>;
  onDelete: (row: SheetRow<KolItem>) => void;
}) {
  const isAdmin = useIsAdmin();
  const [draft, setDraft] = useState<KolItem | null>(null);
  const [original, setOriginal] = useState(row.data);
  const [errors, setErrors] = useState<Partial<Record<keyof KolItem, string>>>({});
  const [confirmation, setConfirmation] = useState<Partial<KolItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const rowRef = useRef<HTMLTableRowElement>(null);
  const changes = draft ? getKolChanges(original, draft) : {};
  const dirty = Object.keys(changes).length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function start() {
    setOriginal({ ...row.data }); setDraft({ ...row.data });
    setErrors({}); setSaveError(""); onStart();
  }
  function cancel() { setDraft(null); setErrors({}); setSaveError(""); onFinish(); }
  function validate() {
    const parsed = kolPatchSchema.safeParse(changes);
    if (!parsed.success) {
      const next: Partial<Record<keyof KolItem, string>> = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as keyof KolItem] = issue.message;
      setErrors(next);
      const first = parsed.error.issues[0]?.path[0];
      rowRef.current?.querySelector<HTMLInputElement>(`[name="${String(first)}"]`)?.focus();
      return;
    }
    setErrors({}); setSaveError(""); setConfirmation(parsed.data);
  }
  async function save() {
    if (!confirmation || savingRef.current) return;
    savingRef.current = true; setSaving(true); setSaveError("");
    try {
      await onSave(row, confirmation);
      setConfirmation(null); setDraft(null); onFinish();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Gagal menyimpan. Coba lagi.");
    } finally { savingRef.current = false; setSaving(false); }
  }

  return <>
    <TableRow ref={rowRef} className={draft ? "bg-orange-50/60 hover:bg-orange-50/60" : undefined}>
      <TableCell>{index + 1}</TableCell>
      {KOL_FIELDS.map((field) => {
        const key = field.key;
        const errorId = `kol-${row.rowNumber}-${key}-error`;
        return <TableCell key={key} className={draft ? "min-w-44 align-top" : "max-w-60"}>
          {draft ? <div className="space-y-2">
            {key === "paket" ? <PackagePicker value={draft.paket} disabled={saving} onChange={(value) => setDraft({ ...draft, paket: value })} /> : key === "action" ? <SelectAction label={`Edit ${field.label}`} value={draft[key]} options={KOL_ACTION_OPTIONS} onChange={(value) => setDraft({ ...draft, [key]: value })} disabled={saving} /> :
              <Input name={key} aria-label={`Edit ${field.label}`} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? errorId : undefined} autoFocus={key === "username"} disabled={saving} value={draft[key]} inputMode={key === "finalPrice" ? "numeric" : field.type === "link" ? "url" : "text"} className="rounded-lg bg-white" onChange={(event) => { setDraft({ ...draft, [key]: event.target.value }); setErrors({ ...errors, [key]: undefined }); }} />}
            {errors[key] && <p id={errorId} role="alert" className="max-w-52 whitespace-normal text-xs text-destructive">{errors[key]}</p>}
          </div> : key === "finalPrice" ? <span className="font-medium tabular-nums">{formatRupiah(row.data[key])}</span> : field.type === "link" ? <LinkCell url={row.data[key]} label={key === "outputIg" ? "IG" : "TikTok"} /> :
            !isAdmin ? <span className="whitespace-pre-line break-words">{row.data[key] || "—"}</span> :
            <button type="button" disabled={locked} onClick={start} aria-label={`Edit ${field.label} ${row.data.username}`} className="block w-full min-h-8 rounded text-left whitespace-normal break-words text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default"><span className={key === "paket" ? "whitespace-pre-line" : "line-clamp-2"}>{row.data[key] || "—"}</span></button>}
        </TableCell>;
      })}
      {isAdmin && <TableCell className="sticky right-0 z-10 min-w-44 border-l bg-white align-top">
        {draft ? <div className="space-y-2"><p className="text-xs text-muted-foreground" role="status">{dirty ? "Perubahan belum disimpan" : "Belum ada perubahan"}</p><div className="flex gap-1"><Button size="sm" onClick={validate} disabled={!dirty || saving}><Check className="size-4" />Simpan</Button><Button size="sm" variant="outline" disabled={saving} onClick={cancel}><X className="size-4" />Batal</Button></div></div> : <div className="flex justify-end gap-1"><Button variant="ghost" size="sm" disabled={locked} onClick={start} aria-label={`Edit baris ${row.data.username}`}><Pencil className="size-4" />Edit</Button><Button variant="ghost" size="icon" disabled={locked} aria-label={`Hapus ${row.data.username}`} className="text-destructive" onClick={() => onDelete(row)}><Trash2 className="size-4" /></Button></div>}
      </TableCell>}
    </TableRow>
    <Dialog open={confirmation !== null} onOpenChange={(open) => { if (!open && !saving) setConfirmation(null); }}>
      <DialogContent className="workflow-modal workflow-review-modal" showCloseButton={!saving}>
        <DialogHeader className="workflow-modal-heading"><WorkflowMascot kind="kol" action="input" /><DialogTitle>Simpan perubahan KOL?</DialogTitle><DialogDescription>Periksa perubahan untuk {original.username}. Hanya kolom berikut yang akan diperbarui di spreadsheet.</DialogDescription></DialogHeader>
        <div className="max-h-[50vh] space-y-3 overflow-y-auto">
          {KOL_FIELDS.filter(({ key }) => confirmation && key in confirmation).map(({ key, label }) => <div key={key} className="workflow-change rounded-2xl p-4"><p className="mb-2 text-sm font-semibold">{label}</p><div className="grid grid-cols-2 gap-4 text-sm"><div><p className="mb-1 text-xs text-muted-foreground">Sebelum</p><p className="break-all text-muted-foreground">{original[key] || "(kosong)"}</p></div><div><p className="mb-1 text-xs text-muted-foreground">Sesudah</p><p className="break-all whitespace-pre-line">{confirmation?.[key] || "(kosong)"}</p></div></div></div>)}
        </div>
        {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
        <DialogFooter><Button variant="outline" disabled={saving} onClick={() => setConfirmation(null)}>Kembali edit</Button><Button disabled={saving} onClick={save}>{saving && <Loader2 className="size-4 animate-spin" />}{saving ? "Menyimpan…" : "Ya, simpan perubahan"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
