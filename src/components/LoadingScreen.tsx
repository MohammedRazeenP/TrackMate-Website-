"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

export default function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "fadeout">("loading");

  useEffect(() => {
    // Simulate loading progress
    const steps = [
      { target: 35, delay: 100, duration: 400 },
      { target: 65, delay: 500, duration: 300 },
      { target: 85, delay: 800, duration: 300 },
      { target: 100, delay: 1100, duration: 400 },
    ];

    steps.forEach(({ target, delay }) => {
      setTimeout(() => setProgress(target), delay);
    });

    // Start fadeout after 1.7s
    const fadeTimer = setTimeout(() => setPhase("fadeout"), 1700);
    // Fully done after 2.1s
    const doneTimer = setTimeout(() => onComplete(), 2100);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase === "loading" && (
        <motion.div
          key="loading-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-hidden"
          style={{ background: "#0A0A0F" }}
        >
          {/* Floating background orbs */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div
              className="absolute w-[500px] h-[500px] rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)",
                top: "-15%",
                left: "-10%",
              }}
              animate={{ x: [0, 30, 0], y: [0, -20, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute w-[400px] h-[400px] rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)",
                bottom: "-10%",
                right: "-5%",
              }}
              animate={{ x: [0, -25, 0], y: [0, 25, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            />
            <motion.div
              className="absolute w-[250px] h-[250px] rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)",
                top: "60%",
                left: "20%",
              }}
              animate={{ x: [0, 15, 0], y: [0, -15, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            />
          </div>

          {/* Center content */}
          <div className="relative z-10 flex flex-col items-center gap-8">
            {/* Logo mark */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 }}
              className="relative"
            >
              {/* Glow ring */}
              <div className="absolute inset-[-12px] rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-500/20 blur-2xl" />
              <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-600 to-violet-900 flex items-center justify-center shadow-[0_0_40px_rgba(124,58,237,0.5)] border border-violet-500/30">
                <Image src="/logo.svg" alt="TrackMate" width={52} height={52} priority />
              </div>
            </motion.div>

            {/* Name + tagline */}
            <div className="text-center">
              <motion.h1
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.5 }}
                className="text-3xl font-black text-white tracking-tighter"
              >
                TrackMate
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.5 }}
                className="text-sm text-white/40 font-medium mt-2 tracking-wide"
              >
                Study Smart.{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">
                  Spend Smarter.
                </span>
              </motion.p>
            </div>

            {/* Progress bar */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0.8 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.6, duration: 0.3 }}
              className="w-64 relative"
            >
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: "linear-gradient(90deg, #7C3AED, #06B6D4)",
                    boxShadow: "0 0 12px rgba(124,58,237,0.6)",
                  }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </div>
              <motion.p
                className="text-center text-[10px] text-white/20 mt-2 font-mono"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                {progress < 100 ? "Loading workspace..." : "Ready ✓"}
              </motion.p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
