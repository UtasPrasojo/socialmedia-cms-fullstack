"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface NewSheetTabDialogProps {
  target: "content" | "kol";
}

/**
 * Creates a new tab (with a matching header row) in the underlying spreadsheet.
 * The app only reads/writes the ONE tab configured via CONTENT_SHEET_GID /
 * KOL_SHEET_GID, so this can't "switch" the app to the new tab automatically —
 * it hands back the new gid so an admin can update that env var and redeploy.
 */
export function NewSheetTabDialog({ target }: NewSheetTabDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch("/api/sheets/new-tab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, title: title.trim() }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Gagal membuat tab baru.");

      toast.success(`Tab "${body.title}" berhasil dibuat.`, {
        description: `gid baru: ${body.sheetId} — update env var ${
          target === "content" ? "CONTENT_SHEET_GID" : "KOL_SHEET_GID"
        } lalu redeploy untuk mulai memakainya.`,
        duration: 10000,
      });
      setOpen(false);
      setTitle("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat tab baru.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Tab Baru
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Tab Sheet Baru</DialogTitle>
            <DialogDescription>
              Tab baru dibuat dengan header kolom yang sama. Setelah dibuat, gid
              tab baru perlu disalin ke environment variable agar aplikasi mulai
              membacanya.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2 px-4">
              <Label htmlFor="new-tab-title">Nama Tab</Label>
              <Input
                id="new-tab-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="cth: Agustus 2026"
                autoFocus
              />
            </div>
            <DialogFooter className="px-4 pb-4">
              <Button type="submit" disabled={isCreating}>
                {isCreating && <Loader2 className="size-4 animate-spin" />}
                Buat Tab
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
