"use client";

import { usePathname } from "next/navigation";
import { motion, useScroll } from "framer-motion";

/** Landing-only motion layer: one quiet scroll cue, with no global cursor halo. */
export function AmbientMotion() {
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();

  if (pathname !== "/") return null;
  return <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />;
}
