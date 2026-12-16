import { AccessProvider } from "@/components/layout/access";
import { cookies } from "next/headers";
import { Topbar } from "@/components/layout/topbar";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  return (
    <div className="workspace-frame">
      <AccessProvider value={session?.role === "admin"}>
      <div className="workspace-shell">
        <Topbar username={session?.username ?? "Admin"} />
        <main className="min-w-0 flex-1 p-4 md:p-7 lg:p-9">{children}</main>
      </div>
      </AccessProvider>
    </div>
  );
}
