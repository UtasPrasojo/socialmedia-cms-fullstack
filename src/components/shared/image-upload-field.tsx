"use client";

import { useId, useRef, useState } from "react";
import { ImageOff, Loader2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { isValidUrl } from "@/lib/format";
import { toast } from "sonner";

interface ImageUploadFieldProps {
  onUploadingChange?: (uploading: boolean) => void;
  value: string;
  embeddedPreviewUrl?: string;
  onChange: (url: string) => void;
}

/**
 * Lets an admin either upload a file (goes to Vercel Blob via /api/upload, then
 * the returned URL is stored) or paste an existing image URL directly — both
 * paths end up writing a plain URL string into the sheet's "Preview" column.
 */
export function ImageUploadField({ value, onChange, embeddedPreviewUrl, onUploadingChange }: ImageUploadFieldProps) {
  const helpId = useId();
  const urlId = useId();
  const uploadingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function uploadFile(file: File) {
    if (uploadingRef.current) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Gunakan gambar PNG, JPG, WEBP, atau GIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5MB.");
      return;
    }
    uploadingRef.current = true;
    setIsUploading(true);
    onUploadingChange?.(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Gagal upload file.");
      onChange(body.url);
      toast.success("Gambar berhasil diupload.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal upload file.");
    } finally {
      uploadingRef.current = false;
      setIsUploading(false);
      onUploadingChange?.(false);
    }
  }

  function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void uploadFile(file);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    const items = Array.from(event.clipboardData.items);
    const file = items.find((item) => item.kind === "file" && item.type.startsWith("image/"))?.getAsFile()
      ?? Array.from(event.clipboardData.files).find((item) => item.type.startsWith("image/"));
    if (!file) return; // Ordinary text and URL paste keep their native behavior.
    event.preventDefault();
    void uploadFile(file);
  }

  return (
    <div className="space-y-2" onPaste={handlePaste} aria-busy={isUploading}>
      <Label htmlFor={urlId}>Preview Gambar</Label>
      <button type="button" aria-describedby={helpId} aria-disabled={isUploading} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-dashed border-primary/60 bg-primary/5 px-4 py-5 text-left text-sm transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={(event) => event.currentTarget.focus()}>
        {isUploading ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Upload className="size-5 shrink-0 text-muted-foreground" />}
        <span>{isUploading ? "Mengupload gambar…" : "Klik di sini, lalu paste screenshot"}</span>
      </button>
      <p id={helpId} className="text-xs text-muted-foreground">⌘V (Mac) atau Ctrl+V (Windows). PNG, JPG, WEBP, GIF · Maks. 5MB.</p>
      {embeddedPreviewUrl && <p className="text-xs text-muted-foreground">Gambar berasal dari spreadsheet. Biarkan kolom ini kosong untuk mempertahankannya, atau isi URL/upload untuk menggantinya.</p>}
      <div className="flex items-start gap-3">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {(value && isValidUrl(value)) || embeddedPreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value && isValidUrl(value) ? value : embeddedPreviewUrl} alt="Preview" className="size-full object-cover" />
          ) : (
            <ImageOff className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Input
            id={urlId}
            disabled={isUploading}
            placeholder="https://... (tempel link gambar, atau upload file)"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleFileSelected}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {isUploading ? "Mengupload..." : "Upload Gambar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
