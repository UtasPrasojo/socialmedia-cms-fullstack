"use client";

import { useRef, useState } from "react";
import { ImageOff, Loader2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { isValidUrl } from "@/lib/format";
import { toast } from "sonner";

interface ImageUploadFieldProps {
  value: string;
  embeddedPreviewUrl?: string;
  onChange: (url: string) => void;
}

/**
 * Lets an admin either upload a file (goes to Vercel Blob via /api/upload, then
 * the returned URL is stored) or paste an existing image URL directly — both
 * paths end up writing a plain URL string into the sheet's "Preview" column.
 */
export function ImageUploadField({ value, onChange, embeddedPreviewUrl }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploading(true);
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
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>Preview Gambar</Label>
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
        <div className="flex-1 space-y-2">
          <Input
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
