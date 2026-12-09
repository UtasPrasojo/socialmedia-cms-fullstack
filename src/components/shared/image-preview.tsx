"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { isValidUrl } from "@/lib/format";

/**
 * Preview thumbnails can point at arbitrary external hosts (Drive, Blob, CDNs the
 * user pastes a link from), so this intentionally uses a plain <img> instead of
 * next/image — the latter requires each remote host to be allow-listed ahead of
 * time in next.config, which doesn't fit "any URL an admin pastes in".
 */
export function ImagePreview({ url, variant = "thumbnail" }: { url: string; variant?: "thumbnail" | "card" }) {
  const card = variant === "card";
  const [open, setOpen] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isSheetImage = /^\/api\/content\/images\?/.test(url);

  if ((!isValidUrl(url) && !isSheetImage) || failedUrl === url) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", card ? "aspect-[4/3] w-full" : "size-14 rounded-md border")}>
        {url && !isValidUrl(url) && !isSheetImage ? <span className="line-clamp-3 px-1 text-center text-xs" title={url}>{url}</span> : <ImageOff className="size-5" />}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Perbesar preview gambar"
        onClick={() => setOpen(true)}
        className={cn("group block overflow-hidden bg-muted transition focus-visible:outline-2 focus-visible:outline-ring", card ? "aspect-[4/3] w-full" : "size-14 rounded-md border hover:ring-2 hover:ring-primary/50")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Preview"
          className={cn("size-full", card ? "object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.025]" : "object-cover")}
          loading="lazy"
          onError={() => setFailedUrl(url)}
        />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogTitle>Preview</DialogTitle>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Preview" className="max-h-[70vh] w-full rounded-md object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
}
