"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useScroll, useSpring } from "framer-motion";

/** Shared, low-noise motion layer: scroll progress plus a desktop pointer halo. */
export function AmbientMotion() {
  const { scrollYProgress } = useScroll();
  const pointerX = useMotionValue(-240);
  const pointerY = useMotionValue(-240);
  const smoothX = useSpring(pointerX, { stiffness: 240, damping: 28, mass: 0.35 });
  const smoothY = useSpring(pointerY, { stiffness: 240, damping: 28, mass: 0.35 });

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointerX.set(event.clientX);
      pointerY.set(event.clientY);
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [pointerX, pointerY]);

  return (
    <>
      <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <motion.div className="pointer-glow hidden md:block" style={{ left: smoothX, top: smoothY }} aria-hidden="true" />
    </>
  );
}
