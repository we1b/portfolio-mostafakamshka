"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

interface EditorialRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Arabic & English safe editorial reveal.
 * Uses opacity + GPU translate (never visibility:hidden) so screen readers and fast client navigations always retain full DOM accessibility.
 */
export function EditorialReveal({
  children,
  className,
  delay = 0,
  yOffset = 24,
}: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          el,
          {
            opacity: 0,
            y: yOffset,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.78,
            delay,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      const imgs = Array.from(el.querySelectorAll("img"));
      const onImgLoad = () => ScrollTrigger.refresh();
      imgs.forEach((img) => {
        if (!img.complete) {
          img.addEventListener("load", onImgLoad, { once: true });
        }
      });

      return () => {
        imgs.forEach((img) => img.removeEventListener("load", onImgLoad));
        mm.revert();
      };
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
