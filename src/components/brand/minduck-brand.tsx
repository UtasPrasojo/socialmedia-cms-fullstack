import Image from "next/image";
import { cn } from "@/lib/utils";

export function DuckMark({ className }: { className?: string }) {
  return <Image src="/minduck.svg" width={240} height={240} alt="" aria-hidden="true" className={cn("duck-mark size-11 shrink-0", className)} />;
}

export function MinduckBrand({ className }: { className?: string }) {
  return <span className={cn("minduck-brand inline-flex items-center gap-2.5", className)}><DuckMark /><span className="text-[25px] font-extrabold tracking-[-0.055em]">Minduck<span className="text-[#d9563d]">.</span></span></span>;
}
