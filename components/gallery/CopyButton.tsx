"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Button } from "@ui-sdk/react/button";
import { Check, Copy } from "lucide-react";

const RESET_MS = 1500;

const swap = {
  initial: { opacity: 0, scale: 0.5, filter: "blur(2px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.5, filter: "blur(2px)" },
};

export function CopyButton({ onCopy, label = "Copy command" }: { onCopy: () => Promise<boolean>; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const press = async () => {
    if (!(await onCopy())) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), RESET_MS);
  };

  return (
    <Button
      onClick={press}
      aria-label={copied ? "Copied" : label}
      data-copied={copied || undefined}
      pendingAnnouncement=""
      className="grid size-6 place-items-center rounded-md text-faint outline-none transition-colors hover:bg-field hover:text-muted focus-visible:ring-2 focus-visible:ring-fg/30 data-copied:text-fg"
    >
      <MotionConfig reducedMotion="user" transition={{ type: "spring", duration: 0.3, bounce: 0 }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={copied ? "check" : "copy"} {...swap} className="grid place-items-center" aria-hidden>
            {copied ? <Check className="size-3.5" strokeWidth={2.25} /> : <Copy className="size-3.5" />}
          </motion.span>
        </AnimatePresence>
      </MotionConfig>
    </Button>
  );
}
