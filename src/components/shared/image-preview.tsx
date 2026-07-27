"use client";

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
export function ImagePreview({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!isValidUrl(url) || failed) {
    return (
      <div className="flex size-14 items-center justify-center rounded-md border bg-muted text-muted-foreground">
        <ImageOff className="size-5" />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block size-14 overflow-hidden rounded-md border bg-muted transition hover:ring-2 hover:ring-primary/50"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Preview"
          className="size-full object-cover"
          onError={() => setFailed(true)}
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
