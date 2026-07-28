"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Sidebar from "@/components/Sidebar";
import NumberTicker from "@/components/NumberTicker";
import { motion } from "framer-motion";

type Expense = {
  id: string;
  amount: number;
  category: string;
  note: string;
  date: string;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const CATEGORY_ICONS: Record<string, string> = {
  "Breakfast": "🍳", "Lunch": "🍱", "Dinner": "🍽", "Petrol": "⛽",
  "College Fees": "🎓", "Stationery": "📚", "Snacks": "🍿",
  "Entertainment": "🎮", "Other": "📦"
};

export default function BudgetReportsPage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [dailyLimit, setDailyLimit] = useState(300);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [prevMonthExpenses, setPrevMonthExpenses] = useState<Expense[]>([]);

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setUserId(user.id);

      const { data: limitData } = await supabase.from('daily_limits').select('*').eq('user_id', user.id).single();
      if (limitData) setDailyLimit(limitData.amount);
      setLoading(false);
    };
    fetchUser();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (!userId) return;
    const fetchExpenses = async () => {
      // Current month
      const startDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const endDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

      const { data } = await supabase.from('expenses').select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true });
      setExpenses(data || []);

      // Previous month
      const prevMonth = selectedMonth === 0 ? 11 : selectedMonth - 1;
      const prevYear = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
      const prevStartDate = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
      const prevDaysInMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
      const prevEndDate = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevDaysInMonth).padStart(2, '0')}`;

      const { data: prevData } = await supabase.from('expenses').select('*')
        .eq('user_id', userId)
        .gte('date', prevStartDate)
        .lte('date', prevEndDate);
      setPrevMonthExpenses(prevData || []);
    };
    fetchExpenses();
  }, [userId, selectedMonth, selectedYear, supabase]);

  // Calculations
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const monthlyBudget = dailyLimit * daysInMonth;
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const prevTotalSpent = prevMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const budgetUsed = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0;

  // Month-over-month change
  const momChange = prevTotalSpent > 0
    ? ((totalSpent - prevTotalSpent) / prevTotalSpent * 100)
    : (totalSpent > 0 ? 100 : 0);

  // Category breakdown
  const categoryTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);
  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  // Best saving day (lowest spend day)
  const dailyTotals = expenses.reduce((acc, e) => {
    acc[e.date] = (acc[e.date] || 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);
  
  // Only consider days that have passed (or today)
  const today = new Date().toISOString().split('T')[0];
  const daysWithSpending = Object.entries(dailyTotals);
  const bestSavingDay = daysWithSpending.length > 0
    ? daysWithSpending.reduce((min, curr) => curr[1] < min[1] ? curr : min)
    : null;

  // Daily average
  const uniqueDaysWithExpenses = new Set(expenses.map(e => e.date)).size;
  const dailyAvg = uniqueDaysWithExpenses > 0 ? totalSpent / uniqueDaysWithExpenses : 0;

  // Top 3 categories for conic gradient
  const top3Categories = sortedCategories.slice(0, 5);
  const categoryColors = ["#8B5CF6", "#06B6D4", "#F59E0B", "#EF4444", "#10B981"];
  let cumulativePercent = 0;
  const conicStops = top3Categories.map((cat, i) => {
    const p = totalSpent > 0 ? (cat[1] / totalSpent) * 100 : 0;
    const start = cumulativePercent;
    cumulativePercent += p;
    return `${categoryColors[i]} ${start}% ${cumulativePercent}%`;
  });
  if (cumulativePercent < 100) conicStops.push(`#1F1F2E ${cumulativePercent}% 100%`);
  const pieBackground = totalSpent > 0 ? `conic-gradient(${conicStops.join(', ')})` : '#1F1F2E';

  const handlePrevMonth = () => {
    if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); }
    else setSelectedMonth(m => m - 1);
  };
  const handleNextMonth = () => {
    if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); }
    else setSelectedMonth(m => m + 1);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-white/40 text-sm">Loading reports...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] text-on-background min-h-screen flex selection:bg-primary selection:text-on-primary font-sans w-full">
      <Sidebar />

      <main className="flex-1 flex flex-col h-full overflow-y-auto relative pb-20 md:pb-0 w-full">
        {/* Header */}
        <header className="flex justify-between items-center px-6 py-4 md:px-8 md:py-6 sticky top-0 z-30 bg-[#0A0A0F]/90 backdrop-blur-md border-b border-white/5 w-full">
          <div>
            <h1 className="font-h1 text-2xl md:text-h1 text-on-surface tracking-tight">Budget Reports</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 hidden md:block">Deep-dive into your monthly spending analytics</p>
          </div>
          {/* Month Navigator */}
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              onClick={handlePrevMonth}
              className="p-2 rounded-lg hover:bg-white/10 text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </motion.button>
            <span className="text-on-surface font-medium text-sm min-w-[140px] text-center">
              {MONTHS[selectedMonth]} {selectedYear}
            </span>
            <motion.button
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              onClick={handleNextMonth}
              className="p-2 rounded-lg hover:bg-white/10 text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </motion.button>
          </div>
        </header>

        <div className="p-4 md:p-8 flex-1 w-full">
          <motion.div
            className="max-w-[1400px] mx-auto"
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            {/* Top Summary Cards */}
            <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8" variants={containerVariants}>
              {/* Total Spent */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-2xl p-6 border border-white/5 relative overflow-hidden group hover:border-violet-500/30 transition-all shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-on-surface-variant text-sm">Total Spent</span>
                    <span className="material-symbols-outlined text-violet-400">payments</span>
                  </div>
                  <div className="text-3xl font-bold text-white">
                    ₹<NumberTicker value={totalSpent} />
                  </div>
                  <div className="text-xs text-on-surface-variant mt-2">of ₹{monthlyBudget.toLocaleString()} budget</div>
                </div>
              </motion.div>

              {/* Budget Used */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-2xl p-6 border border-white/5 relative overflow-hidden group hover:border-cyan-500/30 transition-all shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-on-surface-variant text-sm">Budget Used</span>
                    <span className="material-symbols-outlined text-cyan-400">speed</span>
                  </div>
                  <div className={`text-3xl font-bold ${budgetUsed >= 100 ? 'text-red-400' : budgetUsed >= 80 ? 'text-amber-400' : 'text-white'}`}>
                    <NumberTicker value={Math.round(budgetUsed)} />%
                  </div>
                  <div className="h-1.5 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${budgetUsed >= 100 ? 'bg-red-500' : budgetUsed >= 80 ? 'bg-amber-500' : 'bg-cyan-500'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(budgetUsed, 100)}%` }}
                      transition={{ type: "spring", stiffness: 50, damping: 15, delay: 0.3 }}
                    ></motion.div>
                  </div>
                </div>
              </motion.div>

              {/* MoM Change */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-2xl p-6 border border-white/5 relative overflow-hidden group hover:border-amber-500/30 transition-all shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-on-surface-variant text-sm">vs Last Month</span>
                    <span className="material-symbols-outlined text-amber-400">trending_up</span>
                  </div>
                  <div className={`text-3xl font-bold ${momChange > 0 ? 'text-red-400' : momChange < 0 ? 'text-emerald-400' : 'text-white'}`}>
                    {momChange > 0 ? '+' : ''}{momChange.toFixed(1)}%
                  </div>
                  <div className="text-xs text-on-surface-variant mt-2">
                    {prevTotalSpent > 0 ? `Last month: ₹${prevTotalSpent.toLocaleString()}` : 'No data last month'}
                  </div>
                </div>
              </motion.div>

              {/* Daily Average */}
              <motion.div variants={itemVariants} className="bg-[#13131A] rounded-2xl p-6 border border-white/5 relative overflow-hidden group hover:border-emerald-500/30 transition-all shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-on-surface-variant text-sm">Daily Average</span>
                    <span className="material-symbols-outlined text-emerald-400">avg_pace</span>
                  </div>
                  <div className="text-3xl font-bold text-white">
                    ₹<NumberTicker value={Math.round(dailyAvg)} />
                  </div>
                  <div className="text-xs text-on-surface-variant mt-2">
                    Limit: ₹{dailyLimit}/day
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Category Breakdown */}
              <motion.div variants={itemVariants} className="lg:col-span-7 bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-violet-400">donut_large</span>
                  Category Breakdown
                </h2>

                {sortedCategories.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
                    <span className="material-symbols-outlined text-4xl mb-3 opacity-50">receipt_long</span>
                    <p>No expenses this month</p>
                  </div>
                ) : (
                  <div className="flex gap-8 items-start">
                    {/* Pie Chart */}
                    <div className="w-40 h-40 rounded-full flex-shrink-0 relative" style={{ background: pieBackground, boxShadow: '0 0 30px rgba(124,58,237,0.15)' }}>
                      <div className="absolute inset-4 bg-[#13131A] rounded-full flex items-center justify-center flex-col">
                        <span className="text-xs text-on-surface-variant">Total</span>
                        <span className="text-lg font-bold text-white">₹{totalSpent.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Category Table */}
                    <div className="flex-1 space-y-3">
                      {sortedCategories.map((cat, i) => {
                        const percentage = totalSpent > 0 ? (cat[1] / totalSpent * 100) : 0;
                        return (
                          <motion.div
                            key={cat[0]}
                            className="flex items-center gap-3 group"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 * i }}
                          >
                            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: categoryColors[i] || '#6366F1' }}></div>
                            <span className="text-xl flex-shrink-0">{CATEGORY_ICONS[cat[0]] || "📦"}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-sm text-on-surface truncate">{cat[0]}</span>
                                <span className="text-sm font-medium text-white ml-2">₹{cat[1].toLocaleString()}</span>
                              </div>
                              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                                <motion.div
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: categoryColors[i] || '#6366F1' }}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${percentage}%` }}
                                  transition={{ type: "spring", stiffness: 80, damping: 15, delay: 0.2 + i * 0.05 }}
                                ></motion.div>
                              </div>
                            </div>
                            <span className="text-xs text-on-surface-variant w-10 text-right">{percentage.toFixed(0)}%</span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Right Column */}
              <motion.div variants={itemVariants} className="lg:col-span-5 flex flex-col gap-6">
                {/* Best Saving Day */}
                <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                  <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-400">savings</span>
                    Best Saving Day
                  </h2>
                  {bestSavingDay ? (
                    <div className="flex items-center gap-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-emerald-400">star</span>
                      </div>
                      <div>
                        <div className="text-white font-medium">
                          {new Date(bestSavingDay[0]).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </div>
                        <div className="text-emerald-400 text-sm font-bold">
                          Only ₹{bestSavingDay[1].toFixed(0)} spent
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-on-surface-variant text-sm text-center py-4">No expenses this month</div>
                  )}
                </div>

                {/* Highest Spending Day */}
                {daysWithSpending.length > 0 && (
                  <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                    <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-red-400">local_fire_department</span>
                      Highest Spend Day
                    </h2>
                    {(() => {
                      const worstDay = daysWithSpending.reduce((max, curr) => curr[1] > max[1] ? curr : max);
                      return (
                        <div className="flex items-center gap-4 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                          <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                            <span className="material-symbols-outlined text-red-400">warning</span>
                          </div>
                          <div>
                            <div className="text-white font-medium">
                              {new Date(worstDay[0]).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                            </div>
                            <div className="text-red-400 text-sm font-bold">
                              ₹{worstDay[1].toFixed(0)} spent
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Monthly Comparison */}
                <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                  <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-400">compare_arrows</span>
                    Month Comparison
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-on-surface-variant">{MONTHS[selectedMonth]}</span>
                        <span className="text-white font-medium">₹{totalSpent.toLocaleString()}</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-violet-500 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(budgetUsed, 100)}%` }}
                          transition={{ type: "spring", stiffness: 50, damping: 15 }}
                        ></motion.div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-on-surface-variant">
                          {MONTHS[selectedMonth === 0 ? 11 : selectedMonth - 1]}
                        </span>
                        <span className="text-white font-medium">₹{prevTotalSpent.toLocaleString()}</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-white/30 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${monthlyBudget > 0 ? Math.min((prevTotalSpent / monthlyBudget) * 100, 100) : 0}%` }}
                          transition={{ type: "spring", stiffness: 50, damping: 15, delay: 0.1 }}
                        ></motion.div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Daily Spending Chart */}
            <motion.div variants={itemVariants} className="bg-[#13131A] rounded-2xl border border-white/5 p-6 mt-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-cyan-400">show_chart</span>
                Daily Spending Heatmap
              </h2>
              {expenses.length === 0 ? (
                <div className="text-center text-on-surface-variant py-8">No expenses this month</div>
              ) : (
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dayStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                    const amount = dailyTotals[dayStr] || 0;
                    const intensity = amount > 0 ? Math.min(amount / (dailyLimit * 1.5), 1) : 0;
                    const isToday = dayStr === today;
                    return (
                      <motion.div
                        key={i}
                        className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs cursor-default relative group ${isToday ? 'ring-2 ring-violet-500' : ''}`}
                        style={{
                          backgroundColor: amount > dailyLimit
                            ? `rgba(239, 68, 68, ${0.3 + intensity * 0.5})`
                            : amount > 0
                              ? `rgba(124, 58, 237, ${0.1 + intensity * 0.5})`
                              : 'rgba(255,255,255,0.03)'
                        }}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.01 }}
                        whileHover={{ scale: 1.15, zIndex: 10 }}
                      >
                        <span className="text-on-surface-variant font-medium">{i + 1}</span>
                        {amount > 0 && <span className="text-[8px] text-white/70 font-medium">₹{amount.toFixed(0)}</span>}
                        {/* Tooltip */}
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[#1F1F2E] border border-white/10 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none shadow-lg">
                          {new Date(dayStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: ₹{amount.toFixed(0)}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>

          </motion.div>
        </div>
      </main>
    </div>
  );
}
