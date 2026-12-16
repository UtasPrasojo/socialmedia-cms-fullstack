"use client";

import { useIsAdmin } from "@/components/layout/access";

import { MinduckBrand } from "@/components/brand/minduck-brand";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FileText, LogOut, Users2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/content", label: "Konten", icon: FileText },
  { href: "/kol", label: "Kolaborasi", icon: Users2 },
];

export function Topbar({ username }: { username: string }) {
  const isAdmin = useIsAdmin();
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Gagal keluar. Silakan coba lagi.");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar. Silakan coba lagi.");
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="flex flex-wrap items-center gap-5 px-4 pt-5 md:px-7 md:pt-7 lg:px-9">
      <Link href="/content" className="flex items-center gap-3 font-semibold tracking-tight">
        <MinduckBrand />
      </Link>
      <nav aria-label="Navigasi utama" className="order-last flex w-full gap-2 md:order-none md:w-auto md:flex-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}
            className={cn("flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-xs font-medium transition-colors md:flex-none md:text-sm", pathname.startsWith(href) ? "bg-foreground text-white" : "bg-[#eae9e7] text-muted-foreground hover:bg-accent hover:text-foreground")}>
            <Icon className="size-4 shrink-0" />{label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden size-10 items-center justify-center rounded-full bg-[#ffe2d4] font-semibold text-[#963e2b] sm:flex">{username.slice(0, 1).toUpperCase()}</div>
        <div className="hidden text-sm lg:block"><p className="font-semibold">{username}</p><p className="text-xs text-muted-foreground">{isAdmin ? "Workspace admin" : "Hanya lihat"}</p></div>
        <Button variant="outline" onClick={handleLogout} disabled={isLoggingOut} aria-label="Keluar dari akun" className="bg-white">
          {isLoggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}<span className="hidden sm:inline">Keluar</span>
        </Button>
      </div>
    </header>
  );
}
