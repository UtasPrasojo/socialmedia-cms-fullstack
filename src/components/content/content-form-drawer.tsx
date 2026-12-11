"use client";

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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { contentFormSchema, contentPatchSchema, type ContentItem } from "@/lib/content/schema";
import type { SheetRow } from "@/types";

const EMPTY_FORM: ContentItem = {
  preview: "",
  referensi: "",
  linkFile: "",
  comment: "",
};

interface ContentFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: SheetRow<ContentItem> | null;
  onSubmit: (values: Partial<ContentItem>) => Promise<void>;
}

export function ContentFormDrawer({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: ContentFormDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="workflow-modal workflow-form-modal">
        <SheetHeader className="workflow-modal-heading">
          <WorkflowMascot kind="content" action="input" />
          <SheetTitle>{initial ? "Edit Konten" : "Tambah Konten"}</SheetTitle>
          <SheetDescription>
            Data akan langsung disimpan ke Google Sheet Manajemen Konten.
          </SheetDescription>
        </SheetHeader>

        {/* Keying by the row (or "create") remounts the form fresh every time
            the drawer opens, instead of syncing state back in via an effect. */}
        {open && (
          <ContentForm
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

function ContentForm({
  initial,
  onSubmit,
  onDone,
}: {
  initial: ContentItem | null;
  onSubmit: (values: Partial<ContentItem>) => Promise<void>;
  onDone: () => void;
}) {
  const [form, setForm] = useState<ContentItem>(initial ?? EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ContentItem, string>>>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  function setField<K extends keyof ContentItem>(key: K, value: ContentItem[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isUploading || isSaving) return;
    const changes = initial
      ? Object.fromEntries(Object.keys(EMPTY_FORM).filter((key) => form[key as keyof ContentItem] !== initial[key as keyof ContentItem]).map((key) => [key, form[key as keyof ContentItem]]))
      : form;
    const parsed = (initial ? contentPatchSchema : contentFormSchema).safeParse(changes);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof ContentItem, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContentItem;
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
      <ImageUploadField onUploadingChange={setIsUploading} embeddedPreviewUrl={initial?.previewUrl} value={form.preview} onChange={(url) => setField("preview", url)} />

      <div className="space-y-2">
        <Label htmlFor="referensi">Referensi *</Label>
        <Input
          id="referensi"
          value={form.referensi}
          onChange={(e) => setField("referensi", e.target.value)}
          placeholder="Nama/keterangan referensi konten"
        />
        {errors.referensi && <p className="text-xs text-destructive">{errors.referensi}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="linkFile">Link File</Label>
        <Input
          id="linkFile"
          value={form.linkFile}
          onChange={(e) => setField("linkFile", e.target.value)}
          placeholder="https://drive.google.com/..."
        />
        {errors.linkFile && <p className="text-xs text-destructive">{errors.linkFile}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">Comment</Label>
        <Textarea
          id="comment"
          value={form.comment}
          onChange={(e) => setField("comment", e.target.value)}
          placeholder="Catatan tambahan..."
          rows={4}
        />
      </div>

      <SheetFooter className="workflow-form-footer">
        <Button type="submit" disabled={isSaving || isUploading} className="w-full">
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          Simpan
        </Button>
      </SheetFooter>
    </form>
  );
}
