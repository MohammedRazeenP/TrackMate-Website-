"use client";

import Link from "next/link";
import { motion } from "framer-motion";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
  hideText?: boolean;
};

export function Logo({ size = "md", className = "", hideText = false }: LogoProps) {
  const sizes = {
    sm: { icon: 32, title: "text-base", sub: "text-[10px]" },
    md: { icon: 42, title: "text-lg", sub: "text-[11px]" },
    lg: { icon: 56, title: "text-2xl", sub: "text-sm" },
  };
  const s = sizes[size];

  return (
    <Link href="/" className={`flex items-center gap-3 group transition-transform active:scale-95 ${className}`}>
      {/* Redesigned SVG Logo */}
      <div className="relative">
        <motion.div 
          className="absolute inset-0 bg-violet-600/30 blur-xl rounded-full"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <div 
          className="relative rounded-xl bg-[#0A0A0F] border border-white/10 flex items-center justify-center p-1.5 flex-shrink-0 overflow-hidden"
          style={{ width: s.icon + 10, height: s.icon + 10 }}
        >
          {/* Violet -> Cyan Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <svg 
            width={s.icon} 
            height={s.icon} 
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_0_8px_rgba(124,58,237,0.5)]"
          >
            <defs>
              <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            {/* Rocket/Lightning Bolt Hybrid Shape */}
            <path 
              d="M13 2L3 14H12L11 22L21 10H12L13 2Z" 
              fill="url(#logo-gradient)"
              stroke="white"
              strokeWidth="0.5"
              strokeLinejoin="round"
            />
            {/* Target/Checkmark Detail */}
            <circle cx="15.5" cy="8.5" r="2.5" stroke="white" strokeWidth="1" strokeDasharray="1 1" />
            <path d="M14.5 8.5L15 9L16.5 7.5" stroke="white" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {!hideText && (
        <div className="flex flex-col">
          <div className={`font-black tracking-tighter leading-none ${s.title}`}>
            <span className="text-white">Track</span>
            <span className="text-[#7C3AED]">Mate</span>
          </div>
          <div className={`text-slate-500 font-bold uppercase tracking-[0.2em] leading-none mt-1 ${s.sub}`}>
            Academic OS
          </div>
        </div>
      )}
    </Link>
  );
}

export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="logomark-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <path 
          d="M13 2L3 14H12L11 22L21 10H12L13 2Z" 
          fill="url(#logomark-gradient)"
        />
      </svg>
    </div>
  );
}
