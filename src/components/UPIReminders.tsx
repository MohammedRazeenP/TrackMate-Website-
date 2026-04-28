"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

type RecurringExpense = {
  id: string;
  name: string;
  amount: number;
  due_day: number;
  is_paid: boolean;
};

export default function UPIReminders({ userId }: { userId: string }) {
  const [items, setItems] = useState<RecurringExpense[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");

  const supabase = createClient();
  const todayDay = new Date().getDate();

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("recurring_expenses").select("*").eq("user_id", userId).order("due_day", { ascending: true });
      if (data) setItems(data);
    };
    fetch();
  }, [userId, supabase]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount || !dueDay || Number(amount) <= 0) return;
    const { data } = await supabase.from("recurring_expenses").insert({
      user_id: userId, name, amount: Number(amount), due_day: Number(dueDay), is_paid: false
    }).select().single();
    if (data) { setItems([...items, data].sort((a, b) => a.due_day - b.due_day)); setName(""); setAmount(""); setDueDay(""); setShowForm(false); }
  };

  const handleTogglePaid = async (id: string, currentStatus: boolean) => {
    await supabase.from("recurring_expenses").update({ is_paid: !currentStatus }).eq("id", id);
    setItems(items.map(i => i.id === id ? { ...i, is_paid: !currentStatus } : i));
  };

  const handleDelete = async (id: string) => {
    await supabase.from("recurring_expenses").delete().eq("id", id);
    setItems(items.filter(i => i.id !== id));
  };

  const getDaysRemaining = (dueDay: number) => {
    if (dueDay >= todayDay) return dueDay - todayDay;
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    return daysInMonth - todayDay + dueDay;
  };

  const unpaidCount = items.filter(i => !i.is_paid).length;
  const dueTodayCount = items.filter(i => !i.is_paid && i.due_day === todayDay).length;

  return (
    <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-h2 text-h2 text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-amber-400">schedule_send</span>
          UPI Reminders
          {dueTodayCount > 0 && (
            <span className="ml-2 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/30 animate-pulse">
              {dueTodayCount} due today!
            </span>
          )}
        </h2>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => setShowForm(!showForm)}
          className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium hover:bg-amber-500/30 transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">add</span> Add
        </motion.button>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            onSubmit={handleCreate} className="space-y-3 mb-6 overflow-hidden">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Payment name (e.g., Netflix, Spotify)"
              className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-amber-500/50" required />
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 text-xs font-bold">₹</span>
                <input value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="Amount"
                  className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg pl-7 pr-4 py-3 text-white text-sm outline-none focus:border-amber-500/50" required />
              </div>
              <input value={dueDay} onChange={e => setDueDay(e.target.value)} type="number" min="1" max="31" placeholder="Due day (1-31)"
                className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-amber-500/50" required />
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} type="submit"
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl text-sm font-medium transition-colors">
              Add Recurring Payment 📅
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Reminders List */}
      {items.length === 0 ? (
        <div className="text-center py-8 text-on-surface-variant text-sm">
          <span className="material-symbols-outlined text-3xl mb-2 opacity-50 block">notifications_none</span>
          No recurring payments added yet.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const daysLeft = getDaysRemaining(item.due_day);
            const isDueToday = item.due_day === todayDay;
            const isOverdue = !item.is_paid && daysLeft === 0;
            return (
              <motion.div key={item.id} layout
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  item.is_paid ? 'border-white/5 bg-white/[0.01] opacity-60' :
                  isDueToday ? 'border-red-500/30 bg-red-500/5' :
                  daysLeft <= 3 ? 'border-amber-500/20 bg-amber-500/5' :
                  'border-white/5 bg-white/[0.02]'
                }`}>
                {/* Paid Toggle */}
                <motion.button whileTap={{ scale: 0.8 }}
                  onClick={() => handleTogglePaid(item.id, item.is_paid)}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                    item.is_paid ? 'border-emerald-500 bg-emerald-500/20' : 'border-white/20 hover:border-white/40'
                  }`}>
                  {item.is_paid && <span className="material-symbols-outlined text-emerald-400 text-sm">check</span>}
                </motion.button>

                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium ${item.is_paid ? 'text-on-surface-variant line-through' : 'text-white'}`}>{item.name}</div>
                  <div className="text-xs text-on-surface-variant">Due: {item.due_day}{item.due_day === 1 ? 'st' : item.due_day === 2 ? 'nd' : item.due_day === 3 ? 'rd' : 'th'} of every month</div>
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-bold text-white">₹{item.amount.toLocaleString()}</div>
                  {!item.is_paid && (
                    <span className={`text-[10px] font-medium ${isDueToday ? 'text-red-400' : daysLeft <= 3 ? 'text-amber-400' : 'text-on-surface-variant'}`}>
                      {isDueToday ? '⚠️ Due today!' : `${daysLeft}d left`}
                    </span>
                  )}
                  {item.is_paid && <span className="text-[10px] text-emerald-400">✓ Paid</span>}
                </div>

                <motion.button whileTap={{ scale: 0.9 }}
                  onClick={() => handleDelete(item.id)}
                  className="p-1 rounded-lg hover:bg-red-500/20 text-red-400/50 hover:text-red-400 transition-colors flex-shrink-0">
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
