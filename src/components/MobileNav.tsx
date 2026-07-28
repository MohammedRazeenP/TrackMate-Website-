"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { id: "dashboard", label: "Home", path: "/dashboard", icon: "dashboard" },
  { id: "study", label: "Study", path: "/study", icon: "timer" },
  { id: "timetable", label: "Schedule", path: "/timetable", icon: "calendar_month" },
  { id: "expenses", label: "Budget", path: "/expenses", icon: "account_balance_wallet" },
  { id: "connect", label: "Connect", path: "/connect", icon: "hub" },
];

export default function MobileNav() {
  const pathname = usePathname();

  // Only show on authenticated app pages
  const showOn = ["/dashboard", "/study", "/timetable", "/expenses", "/connect", "/profile"];
  const shouldShow = showOn.some((p) => pathname.startsWith(p));
  if (!shouldShow) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-[#0A0A0F]/95 backdrop-blur-xl border-t border-white/10 safe-area-pb">
      <div className="flex items-stretch justify-around px-2 py-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(item.path + "/");
          return (
            <Link
              key={item.id}
              href={item.path}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl flex-1 min-w-0 relative transition-colors ${
                isActive ? "text-violet-400" : "text-white/40 hover:text-white/70"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="mobile-nav-active"
                  className="absolute inset-0 bg-violet-600/10 rounded-xl"
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <span
                className="material-symbols-outlined text-[22px] relative z-10"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-wider relative z-10 truncate max-w-full">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
