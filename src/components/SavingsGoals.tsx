"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

type Goal = {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
};

export default function SavingsGoals({ userId }: { userId: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showDeposit, setShowDeposit] = useState<string | null>(null);
  const [depositAmt, setDepositAmt] = useState("");
  const [celebrateId, setCelebrateId] = useState<string | null>(null);

  // Form
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState("");

  const supabase = createClient();

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("savings_goals").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (data) setGoals(data);
    };
    fetch();
  }, [userId, supabase]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !target || Number(target) <= 0) return;
    const { data } = await supabase.from("savings_goals").insert({
      user_id: userId, name, target_amount: Number(target),
      current_amount: 0, target_date: targetDate || null
    }).select().single();
    if (data) { setGoals([data, ...goals]); setName(""); setTarget(""); setTargetDate(""); setShowForm(false); }
  };

  const handleDeposit = async (goalId: string) => {
    if (!depositAmt || Number(depositAmt) <= 0) return;
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;
    const newAmount = goal.current_amount + Number(depositAmt);
    await supabase.from("savings_goals").update({ current_amount: newAmount }).eq("id", goalId);
    setGoals(goals.map(g => g.id === goalId ? { ...g, current_amount: newAmount } : g));
    setDepositAmt("");
    setShowDeposit(null);
    if (newAmount >= goal.target_amount) {
      setCelebrateId(goalId);
      setTimeout(() => setCelebrateId(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from("savings_goals").delete().eq("id", id);
    setGoals(goals.filter(g => g.id !== id));
  };

  return (
    <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-h2 text-h2 text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-emerald-400">savings</span>
          Savings Goals
        </h2>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => setShowForm(!showForm)}
          className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-sm font-medium hover:bg-emerald-500/30 transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">add</span> New Goal
        </motion.button>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            onSubmit={handleCreate} className="space-y-3 mb-6 overflow-hidden">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Goal name (e.g., New Laptop)"
              className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-emerald-500/50" required />
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400 font-bold text-sm">₹</span>
                <input value={target} onChange={e => setTarget(e.target.value)} type="number" placeholder="Target amount"
                  className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg pl-8 pr-4 py-3 text-white text-sm outline-none focus:border-emerald-500/50" required />
              </div>
              <input value={targetDate} onChange={e => setTargetDate(e.target.value)} type="date"
                className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-emerald-500/50"
                style={{ colorScheme: 'dark' }} />
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-sm font-medium transition-colors">
              Create Goal 🎯
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Goals List */}
      {goals.length === 0 ? (
        <div className="text-center py-8 text-on-surface-variant text-sm">
          <span className="material-symbols-outlined text-3xl mb-2 opacity-50 block">flag</span>
          No savings goals yet. Create one!
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map(goal => {
            const pct = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
            const isComplete = pct >= 100;
            return (
              <motion.div key={goal.id} layout
                className={`rounded-xl border p-4 relative overflow-hidden ${isComplete ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/5 bg-white/[0.02]'}`}>
                {/* Celebration */}
                <AnimatePresence>
                  {celebrateId === goal.id && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="absolute inset-0 flex items-center justify-center bg-black/60 z-20 rounded-xl">
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-center">
                        <div className="text-5xl mb-2">🎉</div>
                        <div className="text-emerald-400 font-bold text-lg">Goal Reached!</div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-white font-medium text-sm">{goal.name}</h3>
                    {goal.target_date && (
                      <span className="text-on-surface-variant text-xs">
                        Target: {new Date(goal.target_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    {!isComplete && (
                      <motion.button whileTap={{ scale: 0.9 }}
                        onClick={() => { setShowDeposit(showDeposit === goal.id ? null : goal.id); setDepositAmt(""); }}
                        className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400 transition-colors">
                        <span className="material-symbols-outlined text-[18px]">add_circle</span>
                      </motion.button>
                    )}
                    <motion.button whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </motion.button>
                  </div>
                </div>

                {/* Progress */}
                <div className="flex justify-between text-xs mb-1.5">
                  <span className={isComplete ? 'text-emerald-400 font-bold' : 'text-on-surface-variant'}>
                    ₹{goal.current_amount.toLocaleString()} / ₹{goal.target_amount.toLocaleString()}
                  </span>
                  <span className={isComplete ? 'text-emerald-400 font-bold' : 'text-on-surface-variant'}>{pct.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${isComplete ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-violet-500'}`}
                    initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                    transition={{ type: "spring", stiffness: 50, damping: 15 }}
                  ></motion.div>
                </div>

                {/* Deposit Form */}
                <AnimatePresence>
                  {showDeposit === goal.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="mt-3 flex gap-2 overflow-hidden">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400 text-xs font-bold">₹</span>
                        <input value={depositAmt} onChange={e => setDepositAmt(e.target.value)} type="number" placeholder="Amount"
                          className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg pl-7 pr-3 py-2 text-white text-sm outline-none focus:border-emerald-500/50" />
                      </div>
                      <motion.button whileTap={{ scale: 0.95 }} onClick={() => handleDeposit(goal.id)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">
                        Add
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
