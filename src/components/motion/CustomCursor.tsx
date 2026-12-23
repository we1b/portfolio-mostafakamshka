"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type CursorActionMode =
  | "default"
  | "interactive"
  | "view"
  | "explore"
  | "open"
  | "drag"
  | "native";

const EDITABLE_SELECTOR = [
  'input:not([type="button"]):not([type="submit"]):not([type="reset"])',
  "textarea",
  "select",
  "option",
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[data-cursor="native"]',
].join(", ");

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  '[role="button"]',
  "summary",
  'label[for]',
  'input[type="button"]:not(:disabled)',
  'input[type="submit"]:not(:disabled)',
  'input[type="reset"]:not(:disabled)',
  '[data-cursor="interactive"]',
].join(", ");

export function CustomCursor() {
  const t = useTranslations("Cursor");
  const locale = useLocale();
  const pathname = usePathname();
  const isRtl = locale === "ar";

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [mode, setMode] = useState<CursorActionMode>("default");

  const hasCapturedFirstMoveRef = useRef(false);
  const lastCoordsRef = useRef<{ x: number; y: number } | null>(null);
  const modeRef = useRef<CursorActionMode>("default");

  const updateMode = useCallback((nextMode: CursorActionMode) => {
    if (modeRef.current !== nextMode) {
      modeRef.current = nextMode;
      setMode(nextMode);
    }

    if (typeof document !== "undefined") {
      if (nextMode === "native") {
        document.body.classList.add("custom-cursor-native");
      } else {
        document.body.classList.remove("custom-cursor-native");
      }
    }
  }, []);

  const resolveTargetMode = useCallback(
    (target: Element | null): CursorActionMode => {
      if (!target || !(target instanceof Element)) {
        return "default";
      }

      if (target.closest(EDITABLE_SELECTOR)) {
        return "native";
      }

      const cursorEl = target.closest<HTMLElement>("[data-cursor]");
      if (cursorEl) {
        const attr = cursorEl.dataset.cursor;
        if (
          attr === "view" ||
          attr === "explore" ||
          attr === "open" ||
          attr === "drag"
        ) {
          return attr;
        }
        if (attr === "native") {
          return "native";
        }
      }

      if (target.closest(INTERACTIVE_SELECTOR)) {
        return "interactive";
      }

      return "default";
    },
    []
  );

  // 1. Evaluate device pointer & reduced-motion support reactive to runtime changes
  useEffect(() => {
    setMounted(true);

    const fineQuery = window.matchMedia("(pointer: fine) and (hover: hover)");
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const evaluateSupport = () => {
      const supported = fineQuery.matches && !reducedMotionQuery.matches;
      setIsSupported(supported);
      if (!supported) {
        hasCapturedFirstMoveRef.current = false;
        setIsVisible(false);
        document.body.classList.remove(
          "has-custom-cursor",
          "custom-cursor-native"
        );
      }
    };

    evaluateSupport();
    fineQuery.addEventListener("change", evaluateSupport);
    reducedMotionQuery.addEventListener("change", evaluateSupport);

    return () => {
      fineQuery.removeEventListener("change", evaluateSupport);
      reducedMotionQuery.removeEventListener("change", evaluateSupport);
      document.body.classList.remove(
        "has-custom-cursor",
        "custom-cursor-native"
      );
    };
  }, []);

  // 2. Bind GSAP quickTo trackers ONLY after portal DOM nodes are mounted & verified
  useEffect(() => {
    if (!mounted || !isSupported) return;

    const dot = dotRef.current;
    const ring = ringRef.current;

    // Guaranteed fallback: never hide native cursor if refs fail to mount
    if (!dot || !ring) {
      document.body.classList.remove(
        "has-custom-cursor",
        "custom-cursor-native"
      );
      return;
    }

    let xDot: gsap.QuickToFunc;
    let yDot: gsap.QuickToFunc;
    let xRing: gsap.QuickToFunc;
    let yRing: gsap.QuickToFunc;

    try {
      // Center both layers via GSAP transform matrix so CSS translate utilities never conflict
      gsap.set([dot, ring], {
        xPercent: -50,
        yPercent: -50,
      });

      xDot = gsap.quickTo(dot, "x", { duration: 0.05, ease: "power3.out" });
      yDot = gsap.quickTo(dot, "y", { duration: 0.05, ease: "power3.out" });
      xRing = gsap.quickTo(ring, "x", { duration: 0.18, ease: "power3.out" });
      yRing = gsap.quickTo(ring, "y", { duration: 0.18, ease: "power3.out" });
    } catch {
      // If GSAP initialization fails for any reason, preserve native browser cursor
      document.body.classList.remove(
        "has-custom-cursor",
        "custom-cursor-native"
      );
      return;
    }

    // If we already had coordinates prior to a re-sync, snap immediately
    if (lastCoordsRef.current) {
      const { x, y } = lastCoordsRef.current;
      gsap.set([dot, ring], { x, y });
      hasCapturedFirstMoveRef.current = true;
      setIsVisible(true);
      document.body.classList.add("has-custom-cursor");
    }

    const syncAtPosition = (
      clientX: number,
      clientY: number,
      eventTarget: EventTarget | null
    ) => {
      if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;

      lastCoordsRef.current = { x: clientX, y: clientY };

      if (!hasCapturedFirstMoveRef.current) {
        // Snap instantaneously on first detected pointer coordinate (no fly-in from 0,0)
        gsap.set([dot, ring], { x: clientX, y: clientY });
        hasCapturedFirstMoveRef.current = true;
        setIsVisible(true);
        // Hide native cursor ONLY now that custom cursor is positioned & confirmed active
        document.body.classList.add("has-custom-cursor");
      } else {
        xDot(clientX);
        yDot(clientY);
        xRing(clientX);
        yRing(clientY);
        setIsVisible(true);
        if (!document.body.classList.contains("has-custom-cursor")) {
          document.body.classList.add("has-custom-cursor");
        }
      }

      const targetEl =
        eventTarget instanceof Element
          ? eventTarget
          : document.elementFromPoint(clientX, clientY);
      updateMode(resolveTargetMode(targetEl));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hasCapturedFirstMoveRef.current = false;
        setIsVisible(false);
        document.body.classList.remove(
          "has-custom-cursor",
          "custom-cursor-native"
        );
        return;
      }
      syncAtPosition(e.clientX, e.clientY, e.target);
    };

    const onMouseMove = (e: MouseEvent) => {
      syncAtPosition(e.clientX, e.clientY, e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hasCapturedFirstMoveRef.current = false;
        setIsVisible(false);
        document.body.classList.remove(
          "has-custom-cursor",
          "custom-cursor-native"
        );
        return;
      }
      setIsPressed(true);
    };

    const onPointerUp = () => {
      setIsPressed(false);
    };

    const onWindowMouseLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        setIsVisible(false);
      }
    };

    const onWindowBlur = () => {
      setIsPressed(false);
    };

    let scrollRafId: number | null = null;
    const onScroll = () => {
      if (scrollRafId !== null || !lastCoordsRef.current) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = null;
        if (!lastCoordsRef.current) return;
        const { x, y } = lastCoordsRef.current;
        const hovered = document.elementFromPoint(x, y);
        updateMode(resolveTargetMode(hovered));
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseout", onWindowMouseLeave, {
      passive: true,
    });
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("scroll", onScroll, {
      passive: true,
      capture: true,
    });

    return () => {
      if (scrollRafId !== null) {
        window.cancelAnimationFrame(scrollRafId);
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseout", onWindowMouseLeave);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("scroll", onScroll, true);
      document.body.classList.remove(
        "has-custom-cursor",
        "custom-cursor-native"
      );
    };
  }, [mounted, isSupported, resolveTargetMode, updateMode]);

  // 3. Re-evaluate hovered element cleanly after client route or locale transitions
  useEffect(() => {
    if (!mounted || !isSupported || !lastCoordsRef.current) return;
    const id = window.requestAnimationFrame(() => {
      if (!lastCoordsRef.current) return;
      const { x, y } = lastCoordsRef.current;
      const hovered = document.elementFromPoint(x, y);
      updateMode(resolveTargetMode(hovered));
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname, locale, mounted, isSupported, resolveTargetMode, updateMode]);

  if (!mounted || !isSupported) {
    return null;
  }

  const isPillMode =
    mode === "view" ||
    mode === "explore" ||
    mode === "open" ||
    mode === "drag";
  const isNativeMode = mode === "native";
  const showCustomLayers = isVisible && !isNativeMode;

  const label =
    mode === "view"
      ? t("view")
      : mode === "explore"
      ? t("explore")
      : mode === "open"
      ? t("open")
      : mode === "drag"
      ? t("drag")
      : "";

  return createPortal(
    <div
      dir="ltr"
      aria-hidden="true"
      data-testid="custom-cursor-root"
      data-cursor-mode={mode}
      data-cursor-visible={showCustomLayers ? "true" : "false"}
      className="pointer-events-none fixed inset-0 z-[2147483647] overflow-hidden"
    >
      {/* Precision Center Point — visible on both Dark Charcoal/Indigo and crisp White sections */}
      <div
        ref={dotRef}
        data-testid="custom-cursor-dot"
        className={cn(
          "pointer-events-none fixed top-0 left-0 rounded-full bg-brand-orange transition-[width,height,opacity] duration-150 will-change-transform",
          showCustomLayers ? "opacity-100" : "opacity-0",
          isPillMode
            ? "h-0 w-0 opacity-0"
            : mode === "interactive"
            ? isPressed
              ? "h-2 w-2"
              : "h-3 w-3"
            : isPressed
            ? "h-2 w-2"
            : "h-2.5 w-2.5"
        )}
        style={{
          boxShadow:
            "0 0 0 1.5px rgba(24, 26, 33, 0.55), 0 0 0 2.5px rgba(255, 255, 255, 0.65)",
        }}
      />

      {/* Follower Ring & Context-Aware Studio Pill */}
      <div
        ref={ringRef}
        data-testid="custom-cursor-ring"
        className={cn(
          "pointer-events-none fixed top-0 left-0 flex items-center justify-center rounded-full transition-[width,height,background-color,border-color,padding,opacity] duration-200 ease-out will-change-transform",
          showCustomLayers ? "opacity-100" : "opacity-0",
          isPillMode
            ? cn(
                "h-11 min-w-28 border border-brand-white/30 bg-brand-orange px-4 text-xs font-semibold tracking-wide text-brand-white shadow-xl",
                isPressed && "h-10 px-3.5"
              )
            : mode === "interactive"
            ? cn(
                "border-[1.5px] border-brand-electric bg-brand-electric/18",
                isPressed ? "h-9 w-9" : "h-12 w-12"
              )
            : cn(
                "border-[1.5px] border-brand-electric/80 bg-transparent",
                isPressed ? "h-7 w-7" : "h-9 w-9"
              )
        )}
        style={{
          boxShadow: isPillMode
            ? "0 10px 26px rgba(24, 26, 33, 0.42)"
            : "0 0 0 1px rgba(24, 26, 33, 0.22)",
        }}
      >
        {isPillMode && (
          <span
            dir={isRtl ? "rtl" : "ltr"}
            className="font-body-active whitespace-nowrap"
          >
            {label}
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
