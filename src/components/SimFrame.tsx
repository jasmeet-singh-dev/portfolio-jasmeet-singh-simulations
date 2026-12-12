"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Wraps a running simulation and can enlarge it to the whole window. The simulation is not remounted,
 * so it keeps running; it reads its height from the CSS variable --sim-h. The enlarged view is a popover:
 * the browser draws it above the page, whatever animation or transform the sections around it have.
 */
export default function SimFrame({ title, children }: { title: string; children: React.ReactNode }) {
  const [full, setFull] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!full) return;
    frame.current?.showPopover?.();
    button.current?.focus();
  }, [full]);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      if (e.key !== "Tab") return;
      // keep the focus inside: the page behind is covered
      const items = [...frame.current!.querySelectorAll<HTMLElement>("button, select, input, a[href]")]
        .filter((el) => el.offsetParent !== null && !el.matches(":disabled"));
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || !frame.current!.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const opener = button.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener?.focus({ preventScroll: true });
    };
  }, [full]);

  return (
    <div
      ref={frame}
      popover={full ? "manual" : undefined}
      role={full ? "dialog" : undefined}
      aria-modal={full || undefined}
      aria-label={full ? title : undefined}
      className={full
        ? "fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none flex-col gap-3 overflow-auto border-0 bg-bg p-4 text-fg"
        : "flex flex-col gap-3"}
      style={{ ["--sim-h" as string]: full ? "calc(100vh - 6rem)" : "min(32rem, 75vh)" }}
    >
      <div className="flex items-center justify-between">
        <span className={full ? "font-medium" : "sr-only"}>{title}</span>
        <button
          ref={button}
          className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg-2 hover:border-faint hover:text-fg"
          onClick={() => setFull((f) => !f)}
        >
          {full ? "Close (Esc)" : "Open full screen"}
        </button>
      </div>
      {children}
    </div>
  );
}
