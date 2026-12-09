"use client";

// Adapted from React Bits AnimatedContent (David Haz).
// https://reactbits.dev/animations/animated-content — license in ./LICENSE.md.
// Trimmed to the reveal options used by Minduck, with live reduced-motion support
// and visible server-rendered content so failed/delayed JavaScript cannot hide it.
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function AnimatedContent({ children, className, distance = 16, duration = 0.5, delay = 0, stagger = 0, trigger = "mount" }: {
  children: ReactNode;
  className?: string;
  distance?: number;
  duration?: number;
  delay?: number;
  stagger?: number;
  trigger?: "mount" | "scroll";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const targets = stagger > 0 ? Array.from(el.children) : [el];
      const tween = gsap.fromTo(targets, { y: distance, opacity: 0 }, {
        y: 0, opacity: 1, duration, delay, ease: "power3.out",
        stagger: Math.min(stagger, 0.08), clearProps: "transform,opacity",
        ...(trigger === "scroll" ? { scrollTrigger: { trigger: el, start: "top 95%", once: true } } : {}),
      });
      // Focus must never land on an invisible element while it waits to reveal.
      const revealOnFocus = () => tween.progress(1);
      el.addEventListener("focusin", revealOnFocus);
      return () => el.removeEventListener("focusin", revealOnFocus);
    }, el);
    return () => media.revert();
  }, [distance, duration, delay, stagger, trigger]);
  return <div ref={ref} className={className}>{children}</div>;
}
