"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { CalendarDots, Check, MapPinLine, ShieldCheck, UsersThree } from "@phosphor-icons/react";

/**
 * Original visual for the landing hero. It communicates the product loop with
 * motion and structure, without pretending to be a live restaurant photo or
 * using an external image asset.
 */
export function PlanningCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spotlight-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--spotlight-y", `${event.clientY - bounds.top}px`);
    event.currentTarget.style.setProperty("--spotlight-alpha", "1");
  }

  function handlePointerLeave() {
    canvasRef.current?.style.setProperty("--spotlight-alpha", "0");
  }

  return (
    <div
      ref={canvasRef}
      className="planning-canvas"
      role="img"
      aria-label="A private group plan moving from constraints to a shared decision"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ "--spotlight-x": "72%", "--spotlight-y": "18%", "--spotlight-alpha": "0" } as CSSProperties}
    >
      <div className="planning-canvas__grid" aria-hidden="true" />
      <div className="planning-canvas__orb planning-canvas__orb--one" aria-hidden="true" />
      <div className="planning-canvas__orb planning-canvas__orb--two" aria-hidden="true" />
      <svg className="planning-canvas__route" viewBox="0 0 520 470" fill="none" aria-hidden="true">
        <path d="M64 112C150 42 218 86 248 154c34 76 99 102 203 58" stroke="rgba(247,242,233,.28)" strokeWidth="1.5" strokeDasharray="4 9" />
        <path d="M78 363c72-57 122-62 185-24 60 35 115 34 191-29" stroke="rgba(242,182,94,.34)" strokeWidth="1.5" strokeDasharray="3 10" />
        <circle cx="248" cy="154" r="4" fill="#f2b65e" />
        <circle cx="263" cy="339" r="4" fill="#79d7c3" />
      </svg>

      <motion.div
        className="planning-canvas__card planning-canvas__card--brief"
        initial={{ y: 10 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="canvas-label">PRIVATE BRIEF</span>
          <ShieldCheck size={18} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm font-semibold text-[var(--ink)]">Everyone brings a limit.</p>
        <div className="mt-3 space-y-2" aria-hidden="true">
          <span className="canvas-bar canvas-bar--long" />
          <span className="canvas-bar canvas-bar--short" />
        </div>
      </motion.div>

      <motion.div
        className="planning-canvas__card planning-canvas__card--main"
        initial={{ scale: 0.96 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="canvas-label">SHARED PLAN</span>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.05em] text-[var(--ink)]">Friday team dinner</h2>
          </div>
          <span className="canvas-status"><span className="canvas-status__dot" />Review</span>
        </div>
        <div className="mt-6 space-y-3">
          <div className="canvas-row"><MapPinLine size={18} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><span>Indiranagar, Bengaluru</span></div>
          <div className="canvas-row"><CalendarDots size={18} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><span>Friday · 7:30 pm</span></div>
          <div className="canvas-row"><UsersThree size={18} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><span>Six people · one decision</span></div>
        </div>
        <div className="mt-6 flex items-center gap-2 border-t border-[var(--line)] pt-4 text-xs font-semibold text-[var(--teal)]">
          <Check size={18} weight="bold" aria-hidden="true" />Dated evidence, private constraints
        </div>
      </motion.div>

      <motion.div
        className="planning-canvas__card planning-canvas__card--decision"
        initial={{ y: 10 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
      >
        <span className="canvas-label">NEXT</span>
        <p className="mt-2 text-sm font-semibold text-[var(--ink)]">Decide together.</p>
        <p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">Accept, decline, or revise.</p>
      </motion.div>
    </div>
  );
}
