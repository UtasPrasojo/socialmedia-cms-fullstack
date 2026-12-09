import { ExternalLink } from "lucide-react";
import { isValidUrl } from "@/lib/format";

export function LinkCell({ url, label = "Buka" }: { url: string; label?: string }) {
  if (!isValidUrl(url)) {
    return <span className="text-sm text-muted-foreground">-</span>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-sm font-semibold text-[#a6442f] underline-offset-4 hover:underline"
    >
      {label}
      <ExternalLink className="size-3.5" />
    </a>
  );
}
