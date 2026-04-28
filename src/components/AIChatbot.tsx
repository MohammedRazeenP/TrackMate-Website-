"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* ═══ Floating Button ═══ */}
      <div className="fixed bottom-6 right-6 z-[9999]">
        {/* Pulsing glow ring */}
        <AnimatePresence>
          {!isOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 rounded-full"
            >
              <span className="absolute inset-0 rounded-full bg-violet-500/20 animate-ping" />
              <span className="absolute inset-[-3px] rounded-full bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 blur-md" />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          id="ai-chatbot-toggle"
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 via-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-[0_4px_30px_rgba(124,58,237,0.45)] hover:shadow-[0_4px_40px_rgba(124,58,237,0.65)] border border-white/20 cursor-pointer"
          whileHover={{ scale: 1.12, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          animate={isOpen ? { rotate: 180 } : { rotate: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
        >
          <span
            className="material-symbols-outlined text-[26px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            {isOpen ? "close" : "psychology"}
          </span>
        </motion.button>
      </div>

      {/* ═══ Coming Soon Popup ═══ */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            className="fixed bottom-24 right-6 z-[9998] w-[320px] p-6 rounded-2xl border border-white/[0.08] shadow-[0_8px_80px_rgba(0,0,0,0.6),0_0_40px_rgba(124,58,237,0.12)] text-center"
            style={{
              background: "linear-gradient(180deg, #121218 0%, #0D0D14 100%)",
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(124,58,237,0.35)]">
              <span
                className="material-symbols-outlined text-white text-[32px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                psychology
              </span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">TrackMate AI 🤖</h3>
            <p className="text-violet-400 font-semibold text-sm mb-4">Coming Soon!</p>
            <p className="text-white/60 text-sm leading-relaxed">
              Our AI study assistant is almost ready. <br />
              Stay tuned for smart study help!
            </p>
            <button 
              onClick={() => setIsOpen(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-sm font-medium transition-colors border border-white/10"
            >
              Got it!
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
