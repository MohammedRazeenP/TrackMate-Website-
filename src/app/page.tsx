"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValue, useSpring, useTransform, useScroll } from "framer-motion";
import { Logo } from "@/components/Logo";
import ParticleNetwork from "@/components/ParticleNetwork";

/* ── Scroll-animated section wrapper ── */
function FadeInSection({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ── Browser Mockup ── */
function BrowserMockup() {
  return (
    <div className="relative w-full max-w-4xl mx-auto mt-12 rounded-xl border border-white/10 bg-[#0D0D14] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      <div className="bg-white/5 border-b border-white/5 px-4 py-3 flex items-center gap-2">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/40" />
        </div>
        <div className="flex-1 h-5 rounded-md bg-white/5 mx-4 flex items-center px-3">
          <div className="w-20 h-1.5 rounded-full bg-white/10" />
        </div>
      </div>
      <div className="p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-28 rounded-lg bg-white/[0.03] border border-white/[0.05] p-4 flex flex-col justify-between">
              <div className="w-12 h-1.5 rounded-full bg-violet-500/30" />
              <div className="w-2/3 h-3 rounded-full bg-white/10" />
            </div>
          ))}
        </div>
        <div className="h-48 rounded-lg bg-white/[0.03] border border-white/[0.05] flex items-end gap-2 p-6">
          {[40, 60, 45, 80, 55, 70, 90].map((h, i) => (
            <div key={i} className="flex-1 rounded-t bg-violet-500/20 group-hover:bg-violet-500/40 transition-colors" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const FEATURES = [
    { emoji: "⚡", title: "Study Tracker", desc: "Focus better with our scientific Pomodoro timer and deep-work analytics." },
    { emoji: "💸", title: "Expense Manager", desc: "Take control of your finances, track spending, and reach your savings goals." },
    { emoji: "👥", title: "Connect", desc: "Collaborate with peers, join virtual study rooms, and grow your network." },
  ];

  return (
    <div className="bg-[#0A0A0F] text-white selection:bg-violet-500/30 min-h-screen font-sans overflow-x-hidden">
      
      <ParticleNetwork />

      {/* Floating Glowing Orbs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-violet-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-cyan-600/5 blur-[120px] rounded-full" />
      </div>

      {/* ── Navbar ── */}
      <nav className={`fixed top-0 left-0 right-0 z-[100] px-6 md:px-12 py-5 flex justify-between items-center transition-all duration-300 ${scrolled ? 'bg-[#0A0A0F]/80 backdrop-blur-xl border-b border-white/5' : ''}`}>
        <Logo size="sm" />
        <div className="flex items-center gap-4 md:gap-8">
          <Link href="/login" className="text-sm font-medium text-white/60 hover:text-white transition-colors">Login</Link>
          <Link href="/signup" className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-all shadow-[0_0_20px_rgba(124,58,237,0.3)]">
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section className="relative pt-40 pb-20 px-6 flex flex-col items-center text-center">
        <div className="max-w-4xl mx-auto w-full flex flex-col items-center">
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1 rounded-full border border-white/10 bg-white/5 text-white/60 text-xs font-semibold mb-8"
          >
            Productivity OS for Students
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-6 leading-[1.1]"
          >
            Study Smart. Spend Smarter.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">
              Connect Better.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-white/50 leading-relaxed max-w-2xl mb-12"
          >
            The all-in-one productivity platform for college students. Track your academics, manage your budget, and build your community — all in one elegant workspace.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4"
          >
            <Link href="/signup" className="bg-violet-600 hover:bg-violet-500 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all shadow-[0_0_30px_rgba(124,58,237,0.4)]">
              Get Started Free
            </Link>
            <Link href="/login" className="border border-white/10 hover:bg-white/5 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all">
              Login
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="w-full"
          >
            <BrowserMockup />
          </motion.div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {FEATURES.map((feat, i) => (
              <FadeInSection key={i} delay={i * 0.1}>
                <div className="glass-panel p-10 rounded-[24px] border border-white/[0.08] bg-[#13131A] hover:border-violet-500/30 transition-all duration-300 h-full group">
                  <div className="text-4xl mb-6 flex items-center justify-center w-16 h-16 rounded-xl bg-white/5 border border-white/10 group-hover:bg-violet-600/10 transition-colors">
                    {feat.emoji}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{feat.title}</h3>
                  <p className="text-white/40 leading-relaxed">{feat.desc}</p>
                </div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-32 px-6">
        <FadeInSection className="max-w-3xl mx-auto text-center glass-panel p-16 rounded-[40px] border border-white/[0.08] bg-gradient-to-br from-violet-600/10 to-transparent">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-6">
            Ready to take control?
          </h2>
          <p className="text-white/40 text-lg mb-10">
            Join thousands of college students who use TrackMate every day.
          </p>
          <Link href="/signup" className="bg-violet-600 hover:bg-violet-500 text-white px-10 py-5 rounded-2xl font-bold text-xl transition-all shadow-[0_0_40px_rgba(124,58,237,0.4)]">
            Get Started Free
          </Link>
        </FadeInSection>
      </section>

      {/* ── Footer ── */}
      <footer className="py-20 px-6 border-t border-white/5 bg-[#0D0D14]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <Logo size="sm" />
          <div className="flex gap-8 text-white/40 font-bold uppercase tracking-widest text-[10px]">
            <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            <Link href="/signup" className="hover:text-white transition-colors">Sign Up</Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
          </div>
          <p className="text-white/20 text-xs font-medium">© 2026 TrackMate. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
