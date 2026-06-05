"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Thin top progress bar during client navigations — makes route changes feel instant
 * while Next compiles/renders the next segment in the background.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setVisible(false);
    setWidth(100);
    const hide = setTimeout(() => setWidth(0), 280);
    return () => clearTimeout(hide);
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:")) {
        return;
      }
      const target = anchor.getAttribute("target");
      if (target && target !== "_self") return;
      if (href === pathname || href.split("?")[0] === pathname) return;

      setVisible(true);
      setWidth(18);
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);

  useEffect(() => {
    if (!visible) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    setWidth((w) => Math.max(w, 35));
    timerRef.current = setInterval(() => {
      setWidth((w) => (w >= 92 ? w : w + Math.random() * 8));
    }, 280);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [visible, pathname]);

  if (width === 0) return null;

  return (
    <div
      className="fixed top-0 inset-x-0 z-[300] h-[2px] pointer-events-none"
      aria-hidden
    >
      <div
        className="h-full bg-primary shadow-[0_0_12px_oklch(from_var(--primary)_l_c_h_/_0.55)] transition-[width,opacity] duration-300 ease-out"
        style={{ width: `${width}%`, opacity: visible ? 1 : 0.6 }}
      />
    </div>
  );
}
