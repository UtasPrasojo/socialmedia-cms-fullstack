import AnimatedContent from "@/components/react-bits/animated-content";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function GodzillaMark({ className }: { className?: string }) {
  return <Image src="/mascots/godzilla.svg" width={240} height={240} unoptimized loading="eager" alt="" aria-hidden="true" className={cn("godzilla-mark size-11 shrink-0", className)} />;
}

export function MinduckBrand({ className }: { className?: string }) {
  return <AnimatedContent distance={6} duration={0.7} className="inline-flex"><span className={cn("minduck-brand inline-flex items-center gap-2.5", className)}><GodzillaMark /><span className="text-[25px] font-extrabold tracking-[-0.055em]">Minduck<span className="text-[#d9563d]">.</span></span></span></AnimatedContent>;
}
