"use client";

import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { Layers } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetcher, ApiRequestError } from "@/lib/fetcher";

interface Tab {
  gid: number;
  title: string;
}
interface TabsResponse {
  tabs: Tab[];
  activeGid: number;
}

/**
 * Lets an admin switch which sheet tab a module reads/writes, without editing
 * env vars or redeploying. The choice is persisted spreadsheet-side (see
 * /api/sheets/active-tab), so it's shared across every admin/device — not
 * just the browser that made the switch.
 */
export function ActiveTabSwitcher({ target }: { target: "content" | "kol" }) {
  const key = `/api/sheets/tabs?target=${target}`;
  const { data, mutate } = useSWR<TabsResponse>(key, fetcher);

  if (!data || data.tabs.length === 0) return null;

  async function handleChange(value: string | null) {
    if (!value) return;
    const gid = Number(value);
    const tab = data!.tabs.find((t) => t.gid === gid);

    try {
      const res = await fetch("/api/sheets/active-tab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, gid }),
      });
      const body = await res.json();
      if (!res.ok) throw new ApiRequestError(body.error);

      await mutate();
      await globalMutate(`/api/${target}`);
      toast.success(`Tab aktif diganti ke "${tab?.title ?? gid}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengganti tab aktif.");
    }
  }

  return (
    <Select value={String(data.activeGid)} onValueChange={handleChange}>
      <SelectTrigger className="w-full sm:w-44">
        <Layers className="size-4 text-muted-foreground" />
        <SelectValue placeholder="Pilih tab...">
          {(value: string | null) =>
            data.tabs.find((t) => String(t.gid) === value)?.title ?? value
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {data.tabs.map((tab) => (
          <SelectItem key={tab.gid} value={String(tab.gid)}>
            {tab.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
