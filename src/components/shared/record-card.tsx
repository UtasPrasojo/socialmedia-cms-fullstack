"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RecordActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return <div className="flex items-center gap-2">
    <Button variant="outline" onClick={onEdit} aria-label={`Edit ${name}`} className="h-11 flex-1 bg-white"><Pencil className="size-4" />Edit</Button>
    <Button variant="ghost" onClick={onDelete} aria-label={`Hapus ${name}`} className="size-11 text-destructive"><Trash2 className="size-4" /></Button>
  </div>;
}

export function RecordCardSkeleton() {
  return <div className="grid gap-4 sm:grid-cols-2 lg:hidden" role="status" aria-label="Memuat data">
    {[0, 1, 2].map((item) => <div key={item} className="rounded-2xl border border-border p-5 motion-safe:animate-pulse"><div className="mb-5 h-36 rounded-xl bg-muted" /><div className="h-5 w-2/3 rounded bg-muted" /><div className="mt-3 h-3 w-full rounded bg-muted" /><div className="mt-6 h-10 rounded-full bg-muted" /></div>)}
  </div>;
}
