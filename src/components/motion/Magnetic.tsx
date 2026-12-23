"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

interface MagneticProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

export function Magnetic({
  children,
  strength = 0.28,
  className,
}: MagneticProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const el = wrapperRef.current;
      if (!el) return;

      const finePointer = window.matchMedia("(pointer: fine)").matches;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (!finePointer || reducedMotion) return;

      const xTo = gsap.quickTo(el, "x", {
        duration: 0.45,
        ease: "elastic.out(1, 0.45)",
      });
      const yTo = gsap.quickTo(el, "y", {
        duration: 0.45,
        ease: "elastic.out(1, 0.45)",
      });

      const handleMove = contextSafe!((e: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        xTo(relX * strength);
        yTo(relY * strength);
      });

      const handleLeave = contextSafe!(() => {
        xTo(0);
        yTo(0);
      });

      el.addEventListener("pointermove", handleMove);
      el.addEventListener("pointerleave", handleLeave);

      return () => {
        el.removeEventListener("pointermove", handleMove);
        el.removeEventListener("pointerleave", handleLeave);
      };
    },
    { scope: wrapperRef }
  );

  return (
    <div ref={wrapperRef} className={className}>
      {children}
    </div>
  );
}
