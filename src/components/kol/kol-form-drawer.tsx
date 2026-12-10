"use client";

import { PackagePicker } from "./package-picker";
import { WorkflowMascot } from "@/components/brand/workflow-mascot";
import { useState } from "react";
import {
  Dialog as Sheet,
  DialogContent as SheetContent,
  DialogHeader as SheetHeader,
  DialogTitle as SheetTitle,
  DialogDescription as SheetDescription,
  DialogFooter as SheetFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { SelectAction } from "@/components/shared/select-action";
import { kolFormSchema, type KolItem } from "@/lib/kol/schema";
import { KOL_ACTION_OPTIONS } from "@/lib/kol/constants";
import { formatRupiah, toRawNumber } from "@/lib/format";
import type { SheetRow } from "@/types";

const EMPTY_FORM: KolItem = {
  username: "",
  keputusanSebelumNego: "",
  action: "",
  schedule: "",
  payment: "",
  paket: "",
  finalPrice: "",
  scheduleUp: "",
  outputIg: "",
  outputTiktok: "",
};

interface KolFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: SheetRow<KolItem> | null;
  onSubmit: (values: KolItem) => Promise<void>;
}

export function KolFormDrawer({ open, onOpenChange, initial, onSubmit }: KolFormDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="workflow-modal workflow-form-modal">
        <SheetHeader className="workflow-modal-heading">
          <WorkflowMascot kind="kol" action="input" />
          <SheetTitle>{initial ? "Edit KOL" : "Tambah KOL"}</SheetTitle>
          <SheetDescription>
            Data akan langsung disimpan ke Google Sheet Manajemen KOL.
          </SheetDescription>
        </SheetHeader>

        {/* Keying by the row (or "create") remounts the form fresh every time
            the drawer opens, instead of syncing state back in via an effect. */}
        {open && (
          <KolForm
            key={initial ? `edit-${initial.rowNumber}` : "create"}
            initial={initial?.data ?? null}
            onSubmit={onSubmit}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function KolForm({
  initial,
  onSubmit,
  onDone,
}: {
  initial: KolItem | null;
  onSubmit: (values: KolItem) => Promise<void>;
  onDone: () => void;
}) {
  const [form, setForm] = useState<KolItem>(initial ?? EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof KolItem, string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  function setField<K extends keyof KolItem>(key: K, value: KolItem[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = kolFormSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof KolItem, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof KolItem;
        fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit(parsed.data);
      onDone();
    } catch {
      // The parent displays the error; keep the form open for retry.
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="workflow-form-body flex min-h-0 flex-col gap-4 overflow-y-auto">
      <div className="space-y-2">
        <Label htmlFor="username">Username *</Label>
        <Input
          id="username"
          value={form.username}
          onChange={(e) => setField("username", e.target.value)}
          placeholder="@username"
        />
        {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="keputusanSebelumNego">Keputusan Sebelum Nego</Label>
        <Input
          id="keputusanSebelumNego"
          value={form.keputusanSebelumNego}
          onChange={(e) => setField("keputusanSebelumNego", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>Action</Label>
        <SelectAction
          value={form.action}
          options={KOL_ACTION_OPTIONS}
          onChange={(value) => setField("action", value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="schedule">Schedule</Label>
          <Input
            id="schedule"
            value={form.schedule}
            onChange={(e) => setField("schedule", e.target.value)}
            placeholder="cth: 20 Agu 2026"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scheduleUp">Schedule Up</Label>
          <Input
            id="scheduleUp"
            value={form.scheduleUp}
            onChange={(e) => setField("scheduleUp", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="payment">Payment</Label>
          <Input
            id="payment"
            value={form.payment}
            onChange={(e) => setField("payment", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="paket">Paket</Label>
          <PackagePicker id="paket" value={form.paket} onChange={(value) => setField("paket", value)} disabled={isSaving} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="finalPrice">Final Price</Label>
        <Input
          id="finalPrice"
          inputMode="numeric"
          value={form.finalPrice}
          onChange={(e) => setField("finalPrice", toRawNumber(e.target.value))}
          placeholder="1500000"
        />
        <p className="text-xs text-muted-foreground">{formatRupiah(form.finalPrice)}</p>
        {errors.finalPrice && <p className="text-xs text-destructive">{errors.finalPrice}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="outputIg">Output IG</Label>
        <Input
          id="outputIg"
          value={form.outputIg}
          onChange={(e) => setField("outputIg", e.target.value)}
          placeholder="https://instagram.com/..."
        />
        {errors.outputIg && <p className="text-xs text-destructive">{errors.outputIg}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="outputTiktok">Output TikTok</Label>
        <Input
          id="outputTiktok"
          value={form.outputTiktok}
          onChange={(e) => setField("outputTiktok", e.target.value)}
          placeholder="https://tiktok.com/..."
        />
        {errors.outputTiktok && (
          <p className="text-xs text-destructive">{errors.outputTiktok}</p>
        )}
      </div>

      <SheetFooter className="workflow-form-footer">
        <Button type="submit" disabled={isSaving} className="w-full">
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          Simpan
        </Button>
      </SheetFooter>
    </form>
  );
}
