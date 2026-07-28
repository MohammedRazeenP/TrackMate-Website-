"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { motion } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import { Logo } from "@/components/Logo";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", path: "/dashboard", icon: "dashboard" },
  { id: "study", label: "Study Tracker", path: "/study", icon: "timer" },
  { id: "timetable", label: "Timetable", path: "/timetable", icon: "calendar_month" },
  { id: "expenses", label: "Expenses", path: "/expenses", icon: "account_balance_wallet" },
  { id: "reports", label: "Reports", path: "/expenses/reports", icon: "bar_chart" },
  { id: "connect", label: "Connect", path: "/connect", icon: "hub" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [userName, setUserName] = useState("Student");
  
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || "Student";
        setUserName(name);
      }
    };
    fetchUser();
  }, [supabase]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <nav className="hidden md:flex flex-col h-screen w-64 border-r border-white/10 bg-[#0A0A0F] p-4 gap-2 sticky top-0 flex-shrink-0 z-40 transition-all duration-300">
      <div className="mb-8 px-2 py-2">
        <Logo size="sm" />
      </div>
      
      <motion.div 
        className="flex flex-col gap-1 flex-1 relative"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          return (
            <motion.div key={item.id} variants={itemVariants}>
              <Link href={item.path} className="relative block">
                {isActive && (
                  <motion.div 
                    layoutId="active-nav"
                    className="absolute inset-0 bg-violet-600/10 border-r-2 border-violet-600 rounded-lg z-0"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <motion.div 
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium relative z-10 transition-colors ${isActive ? 'text-violet-500' : 'text-slate-400 hover:text-white'}`}
                  whileHover={!isActive ? { scale: 1.02, x: 4, backgroundColor: "rgba(255,255,255,0.05)" } : {}}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  <span className="material-symbols-outlined" style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}>
                    {item.icon}
                  </span>
                  {item.label}
                </motion.div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
      
      <div className="mt-auto flex flex-col gap-2">
        <motion.button 
          onClick={handleSignOut} 
          className="text-slate-400 hover:bg-error/10 hover:text-error transition-all flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left text-sm font-medium"
          whileHover={{ scale: 1.02, x: 4 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          <span className="material-symbols-outlined">logout</span> Sign Out
        </motion.button>
        <div className="mt-2 pt-4 border-t border-white/10 flex items-center gap-3 px-4">
          <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center text-on-surface border border-white/20 uppercase">
            {userName.charAt(0)}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-medium text-white truncate">{userName}</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
