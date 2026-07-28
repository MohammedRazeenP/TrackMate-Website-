"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import NumberTicker from "@/components/NumberTicker";
import { motion } from "framer-motion";

type TimetableClass = {
  id: string;
  subject: string;
  day: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes?: string | null;
  color: string;
};

export default function DashboardPage() {
  const [userName, setUserName] = useState("Student");
  const [loading, setLoading] = useState(true);
  
  // Real Data State
  const [todayStudySeconds, setTodayStudySeconds] = useState(0);
  const [todayExpenses, setTodayExpenses] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(300);
  const [studyStreak, setStudyStreak] = useState(0);
  const [last7DaysStudy, setLast7DaysStudy] = useState<{date: string, seconds: number}[]>([]);
  const [last7DaysExpenses, setLast7DaysExpenses] = useState<{date: string, amount: number}[]>([]);
  const [todayClasses, setTodayClasses] = useState<TimetableClass[]>([]);
  const [upcomingDues, setUpcomingDues] = useState<{name: string, amount: number, due_day: number, is_paid: boolean}[]>([]);
  
  const router = useRouter();
  // Memoize the supabase client so it's stable across renders
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchUserAndData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || "Student";
        setUserName(name);

        // 1. Fetch Today's Study Sessions
        const today = new Date().toISOString().split('T')[0];
        const { data: studyData } = await supabase.from('study_sessions').select('*').eq('user_id', user.id).eq('date', today);
        const totalSeconds = studyData?.reduce((acc, curr) => acc + (curr.duration ?? 0), 0) || 0;
        setTodayStudySeconds(totalSeconds);

        // 2. Fetch Today's Expenses and Daily Limit
        const { data: limitData } = await supabase.from('daily_limits').select('*').eq('user_id', user.id).single();
        if (limitData) setDailyLimit(limitData.amount);

        const { data: expData } = await supabase.from('expenses').select('*').eq('user_id', user.id).eq('date', today);
        const totalExp = expData?.reduce((acc, curr) => acc + curr.amount, 0) || 0;
        setTodayExpenses(totalExp);

        // 3. Fetch Last 7 Days Data for Charts
        const last7Days = Array.from({length: 7}, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          return d.toISOString().split('T')[0];
        });

        // Study 7 days
        const { data: study7Data } = await supabase.from('study_sessions').select('*').eq('user_id', user.id).gte('date', last7Days[0]).lte('date', last7Days[6]);
        const studyByDate = study7Data?.reduce((acc, curr) => {
          acc[curr.date] = (acc[curr.date] || 0) + (curr.duration ?? 0);
          return acc;
        }, {} as Record<string, number>) || {};
        const study7Days = last7Days.map(date => ({ date, seconds: studyByDate[date] || 0 }));
        setLast7DaysStudy(study7Days);

        // Calculate Streak based on study7Data
        let streak = 0;
        for (let i = 6; i >= 0; i--) {
           if (studyByDate[last7Days[i]] && studyByDate[last7Days[i]] > 0) {
              streak++;
           } else if (i < 6) {
              break; // break if a past day was missed (allow missing today)
           }
        }
        setStudyStreak(streak);

        // Expenses 7 days
        const { data: exp7Data } = await supabase.from('expenses').select('*').eq('user_id', user.id).gte('date', last7Days[0]).lte('date', last7Days[6]);
        const expByDate = exp7Data?.reduce((acc, curr) => {
          acc[curr.date] = (acc[curr.date] || 0) + curr.amount;
          return acc;
        }, {} as Record<string, number>) || {};
        const exp7Days = last7Days.map(date => ({ date, amount: expByDate[date] || 0 }));
        setLast7DaysExpenses(exp7Days);

        // 4. Fetch Today's Classes
        const currentDayIndex = (new Date().getDay() + 6) % 7; // 0=Mon, 6=Sun
        const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const todayDayStr = DAYS[currentDayIndex];
        const { data: classData } = await supabase.from('timetable').select('*').eq('user_id', user.id).eq('day', todayDayStr);
        setTodayClasses(classData || []);

        // 5. Fetch Upcoming Dues
        const { data: duesData } = await supabase.from('recurring_expenses').select('*').eq('user_id', user.id).eq('is_paid', false).order('due_day', { ascending: true });
        setUpcomingDues(duesData || []);

      } else {
        router.push("/login");
      }
      setLoading(false);
    };

    fetchUserAndData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Calculations for UI
  const todayStudyHours = todayStudySeconds / 3600;
  const studyGoalHours = 5;
  const studyPercentage = Math.min((todayStudyHours / studyGoalHours) * 100, 100);
  const expPercentage = Math.min((todayExpenses / dailyLimit) * 100, 100);

  // Max values for charts
  const maxStudySeconds = Math.max(...last7DaysStudy.map(d => d.seconds), 3600); // at least 1 hour scale
  const maxExpense = Math.max(...last7DaysExpenses.map(d => d.amount), dailyLimit);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-white/40 text-sm">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="bg-[#0A0A0F] text-on-background min-h-screen flex selection:bg-primary-container selection:text-on-primary-container font-sans w-full">
      <Sidebar />

      {/* Main Content Canvas */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden relative">
        {/* TopAppBar */}
        <header className="bg-[#0A0A0F]/80 backdrop-blur-xl font-['Inter'] tracking-tight top-0 z-30 border-b border-white/10 shadow-[0_0_20px_rgba(124,58,237,0.05)] flex justify-between items-center px-6 py-4 md:px-8 md:py-6 w-full sticky">
          <div className="flex items-center gap-4">
            <div className="text-xl font-black tracking-tighter text-white md:hidden">TrackMate</div>
          </div>
          <div className="flex items-center gap-4 text-violet-600 dark:text-violet-500">
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="p-2 rounded-full hover:bg-white/5 hover:text-violet-400 transition-colors relative">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#06B6D4] rounded-full border border-[#0A0A0F]"></span>
            </motion.button>
            <div className="w-9 h-9 rounded-full bg-surface-container-highest border border-white/10 flex items-center justify-center text-on-surface uppercase text-sm font-bold md:hidden">
              {userName.charAt(0)}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto w-full p-4 md:p-8 pt-6">
          <div className="max-w-[1400px] mx-auto w-full">
            <motion.section 
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 w-full mb-8"
              variants={containerVariants}
              initial="hidden"
              animate="show"
            >
              {/* Card 1: Today's Focus */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-xl p-6 border border-white/5 hover:border-violet-500/30 transition-all duration-300 relative overflow-hidden group shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex flex-col h-full gap-4 justify-between">
                  <div className="flex justify-between items-start">
                    <h3 className="text-body-md font-body-md text-on-surface-variant">Today&apos;s Focus</h3>
                    <span className="material-symbols-outlined text-violet-400">timer</span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-display-sm font-display-sm tracking-tight text-white">
                        <NumberTicker value={todayStudyHours} format={(v) => v.toFixed(1)} />h
                      </span>
                      <span className="text-title-sm font-title-sm text-on-surface-variant">/ 5h</span>
                    </div>
                    <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-violet-500 rounded-full shadow-[0_0_10px_rgba(124,58,237,0.5)]" 
                        initial={{ width: 0 }}
                        animate={{ width: `${studyPercentage}%` }}
                        transition={{ type: "spring", stiffness: 50, damping: 15, delay: 0.2 }}
                      ></motion.div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 2: Streak */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-xl p-6 border border-white/5 hover:border-orange-500/30 transition-all duration-300 relative overflow-hidden group shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex flex-col h-full gap-4 justify-between">
                  <div className="flex justify-between items-start">
                    <h3 className="text-body-md font-body-md text-on-surface-variant">Current Streak</h3>
                    <span className="material-symbols-outlined text-orange-400">local_fire_department</span>
                  </div>
                  <div>
                    <div className="text-display-sm font-display-sm tracking-tight text-white mb-1">
                      <NumberTicker value={studyStreak} /> Days
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)] animate-pulse"></span>
                      <span className="text-caption font-caption text-orange-400">You&apos;re on fire!</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 3: Today's Spend */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-xl p-6 border border-white/5 hover:border-[#06B6D4]/30 transition-all duration-300 relative overflow-hidden group shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-[#06B6D4]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex flex-col h-full gap-4 justify-between">
                  <div className="flex justify-between items-start">
                    <h3 className="text-body-md font-body-md text-on-surface-variant">Today&apos;s Spend</h3>
                    <span className="material-symbols-outlined text-[#06B6D4]">account_balance_wallet</span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-display-sm font-display-sm tracking-tight text-white">
                        ₹<NumberTicker value={todayExpenses} />
                      </span>
                      <span className="text-title-sm font-title-sm text-on-surface-variant">/ ₹{dailyLimit}</span>
                    </div>
                    <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden">
                      <motion.div 
                        className={`h-full rounded-full shadow-[0_0_10px_rgba(6,182,212,0.5)] ${expPercentage >= 100 ? 'bg-error' : 'bg-[#06B6D4]'}`} 
                        initial={{ width: 0 }}
                        animate={{ width: `${expPercentage}%` }}
                        transition={{ type: "spring", stiffness: 50, damping: 15, delay: 0.3 }}
                      ></motion.div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 4: Today's Classes */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-xl p-6 border border-white/5 hover:border-cyan-500/30 transition-all duration-300 relative overflow-hidden group shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex flex-col h-full gap-4">
                  <div className="flex justify-between items-start">
                    <h3 className="text-body-md font-body-md text-on-surface-variant">Today&apos;s Classes</h3>
                    <span className="material-symbols-outlined text-cyan-400">calendar_month</span>
                  </div>
                  <div className="flex-1 flex flex-col gap-2 overflow-y-auto max-h-[80px] pr-2">
                    {todayClasses.length === 0 ? (
                      <div className="mt-auto">
                        <div className="text-h3 font-h3 text-on-surface mb-1">No classes today</div>
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-surface-variant"></span>
                          <span className="text-caption font-caption text-on-surface-variant">Enjoy your free time!</span>
                        </div>
                      </div>
                    ) : (
                      [...todayClasses].sort((a, b) => a.start_time.localeCompare(b.start_time)).map((c, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 p-2 rounded-lg">
                          <div className="w-1 h-full rounded-full min-h-[24px]" style={{ backgroundColor: c.color }}></div>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-white truncate max-w-[120px]">{c.subject}</span>
                            <span className="text-[10px] text-on-surface-variant">{c.start_time.slice(0,5)} - {c.end_time.slice(0,5)}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.section>

            {/* Quick Actions */}
            <motion.section 
              className="flex flex-wrap gap-4 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 24 }}
            >
              <Link href="/study">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-[#7C3AED] hover:bg-[#861fdc] text-white font-button text-button py-3 px-6 rounded-lg transition-colors flex items-center gap-2 shadow-[0_0_20px_rgba(124,58,237,0.15)]">
                  <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                  Start Study Session
                </motion.div>
              </Link>
              <Link href="/expenses">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-transparent border border-[#06B6D4] text-[#06B6D4] hover:bg-[#06B6D4]/10 font-button text-button py-3 px-6 rounded-lg transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">add</span>
                  Log Expense
                </motion.div>
              </Link>
              <Link href="/connect">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-transparent border border-white/10 text-on-surface hover:bg-white/5 font-button text-button py-3 px-6 rounded-lg transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">person_search</span>
                  Find Study Mate
                </motion.div>
              </Link>
            </motion.section>

            {/* Bottom Sections (Mini Charts) */}
            <motion.section 
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 300, damping: 24 }}
            >
              
              {/* 7 Day Study Hours Chart */}
              <div className="bg-[#13131A] rounded-xl border border-white/5 p-6 flex flex-col gap-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="flex justify-between items-center">
                  <h2 className="text-h3 font-h3 text-on-surface">Weekly Study Hours</h2>
                </div>
                
                <div className="h-40 flex items-end justify-between gap-2 px-2">
                  {last7DaysStudy.map((day, i) => {
                     const heightPercentage = Math.max((day.seconds / maxStudySeconds) * 100, 5); // 5% minimum height for visibility
                     const displayHours = (day.seconds / 3600).toFixed(1);
                     return (
                       <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                         <div className="w-full bg-surface-container-highest rounded-t-md relative flex items-end justify-center overflow-hidden hover:bg-surface-variant transition-colors group-hover:ring-1 ring-white/20">
                           <motion.div 
                             className="w-full bg-violet-500/80 group-hover:bg-violet-400 rounded-t-md transition-colors" 
                             initial={{ height: 0 }}
                             animate={{ height: `${heightPercentage}%` }}
                             transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.4 + i * 0.05 }}
                           ></motion.div>
                           <div className="absolute -top-6 opacity-0 group-hover:opacity-100 text-[10px] bg-surface-variant text-on-surface px-2 py-1 rounded transition-opacity">
                             {displayHours}h
                           </div>
                         </div>
                         <span className="text-[10px] text-on-surface-variant uppercase">{new Date(day.date).toLocaleDateString('en-US', {weekday: 'short'})}</span>
                       </div>
                     )
                  })}
                </div>
              </div>

              {/* 7 Day Expenses Chart */}
              <div className="bg-[#13131A] rounded-xl border border-white/5 p-6 flex flex-col gap-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="flex justify-between items-center">
                  <h2 className="text-h3 font-h3 text-on-surface">Weekly Expenses</h2>
                </div>
                
                <div className="h-40 flex items-end justify-between gap-2 px-2">
                  {last7DaysExpenses.map((day, i) => {
                     const heightPercentage = Math.max((day.amount / maxExpense) * 100, 5); 
                     const displayAmount = day.amount.toFixed(0);
                     return (
                       <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                         <div className="w-full bg-surface-container-highest rounded-t-md relative flex items-end justify-center overflow-hidden hover:bg-surface-variant transition-colors group-hover:ring-1 ring-white/20">
                           <motion.div 
                             className="w-full bg-[#06B6D4]/80 group-hover:bg-[#06B6D4] rounded-t-md transition-colors" 
                             initial={{ height: 0 }}
                             animate={{ height: `${heightPercentage}%` }}
                             transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.4 + i * 0.05 }}
                           ></motion.div>
                           <div className="absolute -top-6 opacity-0 group-hover:opacity-100 text-[10px] bg-surface-variant text-on-surface px-2 py-1 rounded transition-opacity z-10">
                             ₹{displayAmount}
                           </div>
                         </div>
                         <span className="text-[10px] text-on-surface-variant uppercase">{new Date(day.date).toLocaleDateString('en-US', {weekday: 'short'})}</span>
                       </div>
                     )
                  })}
                </div>
              </div>

            </motion.section>

            {/* Upcoming Dues */}
            {upcomingDues.length > 0 && (
              <motion.section
                className="mt-6 bg-[#13131A] rounded-xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, type: "spring", stiffness: 300, damping: 24 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-h3 font-h3 text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-400">schedule_send</span>
                    Upcoming Dues
                  </h2>
                  <Link href="/expenses">
                    <span className="text-xs text-violet-400 hover:text-violet-300">View All →</span>
                  </Link>
                </div>
                <div className="space-y-2">
                  {upcomingDues.slice(0, 4).map((due, i) => {
                    const todayDay = new Date().getDate();
                    const isDueToday = due.due_day === todayDay;
                    const daysLeft = due.due_day >= todayDay ? due.due_day - todayDay : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - todayDay + due.due_day;
                    return (
                      <div key={i} className={`flex items-center justify-between p-3 rounded-lg border ${isDueToday ? 'border-red-500/30 bg-red-500/5' : 'border-white/5 bg-white/[0.02]'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDueToday ? 'bg-red-500/20' : 'bg-amber-500/10'}`}>
                            <span className={`material-symbols-outlined text-sm ${isDueToday ? 'text-red-400' : 'text-amber-400'}`}>payments</span>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-white">{due.name}</div>
                            <div className="text-[10px] text-on-surface-variant">
                              {isDueToday ? '⚠️ Due today!' : `${daysLeft} days left`}
                            </div>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-white">₹{due.amount.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.section>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}
