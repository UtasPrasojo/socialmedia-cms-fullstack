import Image from "next/image";
import { cn } from "@/lib/utils";

export function WorkflowMascot({ kind, action, className }: {
  kind: "content" | "kol";
  action: "manage" | "input" | "delete";
  className?: string;
}) {
  return <Image src={`/mascots/${kind === "content" ? "duck" : "chicken"}-${action}.svg`} alt="" aria-hidden="true" width={160} height={150} className={cn("workflow-mascot", className)} loading="eager" unoptimized />;
}
