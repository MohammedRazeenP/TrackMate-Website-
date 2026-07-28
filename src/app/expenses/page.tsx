"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Sidebar from "@/components/Sidebar";
import SavingsGoals from "@/components/SavingsGoals";
import UPIReminders from "@/components/UPIReminders";
import BillSplit from "@/components/BillSplit";
import { motion, AnimatePresence } from "framer-motion";

type Expense = {
  id: string;
  amount: number;
  category: string;
  note: string;
  date: string;
};

const CATEGORIES = [
  { id: "Breakfast", icon: "🍳" },
  { id: "Lunch", icon: "🍱" },
  { id: "Dinner", icon: "🍽" },
  { id: "Petrol", icon: "⛽" },
  { id: "College Fees", icon: "🎓" },
  { id: "Stationery", icon: "📚" },
  { id: "Snacks", icon: "🍿" },
  { id: "Entertainment", icon: "🎮" },
  { id: "Other", icon: "📦" },
];

const TABS = [
  { id: "expenses", label: "Expenses", icon: "receipt_long" },
  { id: "split", label: "Split Bill", icon: "call_split" },
  { id: "savings", label: "Savings Goals", icon: "savings" },
  { id: "upi", label: "UPI Reminders", icon: "schedule_send" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ExpensesPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("expenses");

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dailyLimit, setDailyLimit] = useState(300);
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [tempLimit, setTempLimit] = useState("300");

  // Form State
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setUserId(user.id);

      const { data: limitData } = await supabase
        .from("daily_limits")
        .select("*")
        .eq("user_id", user.id)
        .single();
      if (limitData) {
        setDailyLimit(limitData.amount);
        setTempLimit(limitData.amount.toString());
      } else {
        await supabase.from("daily_limits").insert({ user_id: user.id, amount: 300 });
      }

      const today = new Date().toISOString().split("T")[0];
      const { data: expData } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .eq("date", today)
        .order("created_at", { ascending: false });
      if (expData) setExpenses(expData);

      setLoading(false);
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0 || !userId) return;
    const newExpense = { user_id: userId, amount: Number(amount), category, note, date };
    const { data } = await supabase.from("expenses").insert(newExpense).select().single();
    if (data) {
      if (data.date === new Date().toISOString().split("T")[0]) setExpenses([data, ...expenses]);
      setAmount("");
      setNote("");
    }
  };

  const handleDeleteExpense = async (id: string) => {
    await supabase.from("expenses").delete().eq("id", id);
    setExpenses(expenses.filter((e) => e.id !== id));
  };

  const handleSaveLimit = async () => {
    if (isNaN(Number(tempLimit)) || Number(tempLimit) <= 0 || !userId) return;
    await supabase.from("daily_limits").update({ amount: Number(tempLimit) }).eq("user_id", userId);
    setDailyLimit(Number(tempLimit));
    setIsEditingLimit(false);
  };

  const todaySpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const pct = Math.min((todaySpent / dailyLimit) * 100, 100);
  const statusColor = pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-violet-500";
  const statusText = pct >= 100 ? "text-red-400" : pct >= 80 ? "text-amber-400" : "text-violet-400";

  const categoriesSpent = expenses.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);
  const sortedCategories = Object.entries(categoriesSpent).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const colors = ["#a78bfa", "#22d3ee", "#fb923c"];
  let cum = 0;
  const conicStops = sortedCategories.map((cat, i) => {
    const p = (cat[1] / todaySpent) * 100;
    const start = cum;
    cum += p;
    return `${colors[i]} ${start}% ${cum}%`;
  });
  const pieBackground = todaySpent > 0 ? `conic-gradient(${conicStops.join(", ")})` : "#1f1a28";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F] text-white/40">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-sm">Loading expenses...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] text-white min-h-screen flex w-full">
      <Sidebar />
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden w-full">
        {/* Header */}
        <header className="flex justify-between items-center px-6 py-5 md:px-8 sticky top-0 z-30 bg-[#0A0A0F]/90 backdrop-blur-md border-b border-white/[0.06]">
          <div>
            <h1 className="text-2xl font-black tracking-tighter text-white">Expense Tracker</h1>
            <p className="text-white/40 text-sm mt-0.5">Manage your student budget effectively</p>
          </div>
        </header>

        {/* Tab Bar */}
        <div className="px-6 md:px-8 pt-6 pb-0 border-b border-white/[0.06]">
          <div className="flex gap-1 max-w-[600px]">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? "text-violet-400 bg-[#13131A]"
                    : "text-white/40 hover:text-white/70 hover:bg-white/[0.03]"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" style={activeTab === tab.id ? { fontVariationSettings: "'FILL' 1" } : {}}>
                  {tab.icon}
                </span>
                <span className="hidden sm:inline">{tab.label}</span>
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="active-tab"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 to-fuchsia-500"
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-[1280px] mx-auto">
            <AnimatePresence mode="wait">
              {/* ── Expenses Tab ── */}
              {activeTab === "expenses" && (
                <motion.div
                  key="expenses"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Left: Log Form */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[#13131A] rounded-2xl p-6 border border-white/[0.06]">
                      <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                        <span className="material-symbols-outlined text-violet-400" style={{ fontVariationSettings: "'FILL' 1" }}>add_circle</span>
                        Log Expense
                      </h2>
                      <form onSubmit={handleAddExpense} className="space-y-4">
                        <div>
                          <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Amount</label>
                          <div className="relative flex items-center rounded-xl border border-white/10 bg-[#0A0A0F] focus-within:border-violet-500/50 transition-colors">
                            <span className="pl-4 text-violet-400 font-bold">₹</span>
                            <input
                              className="w-full bg-transparent text-white text-lg font-bold focus:outline-none py-3 px-3 placeholder:text-white/20"
                              placeholder="0.00"
                              type="number"
                              step="0.01"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Category</label>
                          <div className="grid grid-cols-3 gap-2">
                            {CATEGORIES.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setCategory(cat.id)}
                                className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs transition-all ${
                                  category === cat.id
                                    ? "border-violet-500/40 bg-violet-500/10 text-violet-400"
                                    : "border-white/[0.06] bg-white/[0.02] text-white/40 hover:text-white/70 hover:border-white/15"
                                }`}
                              >
                                <span className="text-xl mb-1">{cat.icon}</span>
                                <span className="text-[9px] text-center leading-tight">{cat.id}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Note (Optional)</label>
                          <input
                            className="w-full bg-[#0A0A0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500/50 placeholder:text-white/20"
                            placeholder="What was this for?"
                            type="text"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Date</label>
                          <input
                            className="w-full bg-[#0A0A0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500/50"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            style={{ colorScheme: "dark" }}
                            required
                          />
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          type="submit"
                          className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3.5 rounded-xl transition-colors shadow-[0_0_20px_rgba(124,58,237,0.2)] flex justify-center items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]">add</span>
                          Add Expense
                        </motion.button>
                      </form>
                    </div>

                    {/* Alert */}
                    {pct >= 80 && (
                      <div className={`rounded-2xl p-4 flex items-start gap-3 ${pct >= 100 ? "bg-red-500/10 border border-red-500/25" : "bg-amber-500/10 border border-amber-500/25"}`}>
                        <span className={`material-symbols-outlined text-lg ${pct >= 100 ? "text-red-400" : "text-amber-400"}`} style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                        <div>
                          <h4 className={`font-bold text-sm ${pct >= 100 ? "text-red-400" : "text-amber-400"}`}>
                            {pct >= 100 ? "Limit Exceeded!" : "Nearing Limit"}
                          </h4>
                          <p className="text-white/40 text-xs mt-0.5">
                            {pct >= 100
                              ? `Over by ₹${(todaySpent - dailyLimit).toFixed(0)}`
                              : `₹${(dailyLimit - todaySpent).toFixed(0)} remaining`}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Overview */}
                  <div className="lg:col-span-8 flex flex-col gap-6">
                    {/* Daily overview + category */}
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Daily overview */}
                      <div className="bg-[#13131A] border border-white/[0.06] rounded-2xl p-6 relative overflow-hidden">
                        <div className={`absolute -right-8 -top-8 w-32 h-32 rounded-full blur-3xl ${pct >= 100 ? "bg-red-500/15" : pct >= 80 ? "bg-amber-500/15" : "bg-violet-500/10"}`} />
                        <div className="relative">
                          <div className="flex justify-between items-start mb-4">
                            <h3 className="text-sm font-semibold text-white/60">Today&apos;s Spend</h3>
                            {pct >= 100 && <span className="px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 text-[10px] font-bold border border-red-500/25">EXCEEDED</span>}
                            {pct >= 80 && pct < 100 && <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-bold border border-amber-500/25">WARNING</span>}
                          </div>
                          <div className="flex items-baseline gap-2 mb-6">
                            <span className={`text-4xl font-black tracking-tighter ${statusText}`}>₹{todaySpent.toFixed(0)}</span>
                            {isEditingLimit ? (
                              <div className="flex items-center gap-1">
                                <span className="text-white/40 text-sm">/ ₹</span>
                                <input type="number" value={tempLimit} onChange={(e) => setTempLimit(e.target.value)}
                                  className="w-20 bg-white/5 border border-white/10 rounded-lg px-2 py-0.5 text-white text-sm outline-none" />
                                <button onClick={handleSaveLimit} className="text-violet-400 hover:text-violet-300">
                                  <span className="material-symbols-outlined text-[16px]">check</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-white/30 text-sm flex items-center gap-1">
                                / ₹{dailyLimit}
                                <button onClick={() => setIsEditingLimit(true)} className="hover:text-white/60 transition-colors">
                                  <span className="material-symbols-outlined text-[14px]">edit</span>
                                </button>
                              </span>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-xs text-white/30">
                              <span>{pct.toFixed(0)}% used</span>
                              <span>₹{Math.max(0, dailyLimit - todaySpent).toFixed(0)} left</span>
                            </div>
                            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                              <motion.div
                                className={`h-full rounded-full ${statusColor} shadow-[0_0_8px_rgba(124,58,237,0.4)]`}
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ type: "spring", stiffness: 60, damping: 15 }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Category breakdown */}
                      <div className="bg-[#13131A] border border-white/[0.06] rounded-2xl p-6">
                        <h3 className="text-sm font-semibold text-white/60 mb-4">Category Breakdown</h3>
                        {todaySpent === 0 ? (
                          <div className="flex items-center justify-center h-24 text-white/25 text-sm">No expenses today</div>
                        ) : (
                          <div className="flex items-center gap-6">
                            <div className="w-24 h-24 rounded-full flex-shrink-0 relative"
                              style={{ background: pieBackground, boxShadow: "inset 0 0 0 6px #13131A" }}>
                              <div className="absolute inset-3 bg-[#13131A] rounded-full flex items-center justify-center">
                                <span className="text-[10px] text-white/30">Today</span>
                              </div>
                            </div>
                            <div className="flex-1 space-y-2">
                              {sortedCategories.map((cat, i) => (
                                <div key={cat[0]} className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors[i] }} />
                                    <span className="text-white/50 text-xs truncate max-w-[90px]">{cat[0]}</span>
                                  </div>
                                  <span className="text-white/70 text-xs font-semibold">
                                    {Math.round((cat[1] / todaySpent) * 100)}%
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Transactions List */}
                    <div className="bg-[#13131A] border border-white/[0.06] rounded-2xl flex flex-col min-h-[300px]">
                      <div className="px-6 py-4 border-b border-white/[0.06] flex justify-between items-center">
                        <h3 className="font-bold text-white">Today&apos;s Transactions</h3>
                        <span className="text-white/30 text-xs">{expenses.length} items</span>
                      </div>
                      <div className="p-2 flex-1 overflow-y-auto">
                        {expenses.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-white/25 py-12">
                            <span className="material-symbols-outlined text-4xl mb-2">receipt_long</span>
                            <p className="text-sm">No expenses logged today</p>
                          </div>
                        ) : (
                          expenses.map((exp) => {
                            const catObj = CATEGORIES.find((c) => c.id === exp.category);
                            return (
                              <div key={exp.id} className="group flex items-center justify-between px-4 py-3 rounded-xl hover:bg-white/[0.03] transition-colors">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/15 flex items-center justify-center text-lg">
                                    {catObj?.icon ?? "📦"}
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-white">{exp.note || exp.category}</p>
                                    <span className="text-[10px] text-cyan-400/70 border border-cyan-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider">{exp.category}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-bold text-white">₹{exp.amount.toFixed(2)}</span>
                                  <button
                                    onClick={() => handleDeleteExpense(exp.id)}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/15 text-red-400 transition-all"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">delete</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── Split Bill Tab ── */}
              {activeTab === "split" && (
                <motion.div
                  key="split"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  {userId && <BillSplit userId={userId} />}
                </motion.div>
              )}

              {/* ── Savings Tab ── */}
              {activeTab === "savings" && (
                <motion.div
                  key="savings"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  {userId && <SavingsGoals userId={userId} />}
                </motion.div>
              )}

              {/* ── UPI Tab ── */}
              {activeTab === "upi" && (
                <motion.div
                  key="upi"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  {userId && <UPIReminders userId={userId} />}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
