"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

type Friend = { name: string; amount: number; paid: boolean };
type Split = {
  id: string;
  description: string;
  total_amount: number;
  friends: Friend[];
  created_at: string;
};

export default function BillSplit({ userId }: { userId: string }) {
  const supabase = createClient();
  const [splits, setSplits] = useState<Split[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state
  const [description, setDescription] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [friendNames, setFriendNames] = useState<string[]>(["", ""]);
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [customAmounts, setCustomAmounts] = useState<string[]>(["", ""]);

  const fetchSplits = async () => {
    const { data } = await supabase
      .from("bill_splits")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (data) setSplits(data as Split[]);
  };

  useEffect(() => {
    const load = async () => {
      await fetchSplits();
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const addFriendField = () => {
    setFriendNames([...friendNames, ""]);
    setCustomAmounts([...customAmounts, ""]);
  };

  const removeFriendField = (i: number) => {
    setFriendNames(friendNames.filter((_, idx) => idx !== i));
    setCustomAmounts(customAmounts.filter((_, idx) => idx !== i));
  };

  const updateFriendName = (i: number, val: string) => {
    const arr = [...friendNames];
    arr[i] = val;
    setFriendNames(arr);
  };

  const updateCustomAmount = (i: number, val: string) => {
    const arr = [...customAmounts];
    arr[i] = val;
    setCustomAmounts(arr);
  };

  const validNames = friendNames.filter((n) => n.trim() !== "");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(totalAmount);
    if (!description || isNaN(total) || total <= 0 || validNames.length === 0) return;
    setLoading(true);

    let friends: Friend[] = [];
    if (splitMode === "equal") {
      const perPerson = total / (validNames.length + 1); // +1 for yourself
      friends = validNames.map((name) => ({ name: name.trim(), amount: parseFloat(perPerson.toFixed(2)), paid: false }));
    } else {
      friends = validNames.map((name, i) => ({
        name: name.trim(),
        amount: parseFloat(customAmounts[i] || "0"),
        paid: false,
      }));
    }

    const { data, error } = await supabase
      .from("bill_splits")
      .insert({ user_id: userId, description, total_amount: total, friends })
      .select()
      .single();

    if (data && !error) {
      setSplits([data as Split, ...splits]);
      setDescription("");
      setTotalAmount("");
      setFriendNames(["", ""]);
      setCustomAmounts(["", ""]);
      setSplitMode("equal");
      setShowForm(false);
    }
    setLoading(false);
  };

  const togglePaid = async (splitId: string, friendIdx: number) => {
    const split = splits.find((s) => s.id === splitId);
    if (!split) return;
    const updatedFriends = split.friends.map((f, i) =>
      i === friendIdx ? { ...f, paid: !f.paid } : f
    );
    await supabase.from("bill_splits").update({ friends: updatedFriends }).eq("id", splitId);
    setSplits(splits.map((s) => (s.id === splitId ? { ...s, friends: updatedFriends } : s)));
  };

  const deleteSplit = async (id: string) => {
    await supabase.from("bill_splits").delete().eq("id", id);
    setSplits(splits.filter((s) => s.id !== id));
  };

  const myShare = (split: Split) => {
    const friendsTotal = split.friends.reduce((s, f) => s + f.amount, 0);
    return Math.max(0, split.total_amount - friendsTotal);
  };

  const allPaid = (split: Split) => split.friends.every((f) => f.paid);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400" style={{ fontVariationSettings: "'FILL' 1" }}>call_split</span>
            Split Bills
          </h2>
          <p className="text-white/40 text-sm mt-0.5">Split expenses with friends, track who paid</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/15 text-cyan-400 text-sm font-semibold hover:bg-cyan-500/25 transition-colors border border-cyan-500/20"
        >
          <span className="material-symbols-outlined text-[18px]">{showForm ? "close" : "add"}</span>
          {showForm ? "Cancel" : "New Split"}
        </motion.button>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={handleCreate}
            className="bg-[#13131A] rounded-2xl border border-cyan-500/15 p-6 space-y-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Dinner at Pizza Hut"
                  className="w-full bg-[#0A0A0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-cyan-500/50 placeholder:text-white/20"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Total Amount (₹)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400 font-bold text-sm">₹</span>
                  <input
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full bg-[#0A0A0F] border border-white/10 rounded-xl pl-8 pr-4 py-3 text-white text-sm outline-none focus:border-cyan-500/50"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Split mode */}
            <div>
              <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Split Mode</label>
              <div className="flex gap-2">
                {(["equal", "custom"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSplitMode(mode)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all capitalize ${
                      splitMode === mode
                        ? "bg-cyan-500/20 border border-cyan-500/40 text-cyan-400"
                        : "bg-white/[0.03] border border-white/10 text-white/40 hover:text-white/70"
                    }`}
                  >
                    {mode === "equal" ? "⚖️ Equal Split" : "✏️ Custom Amounts"}
                  </button>
                ))}
              </div>
            </div>

            {/* Friends list */}
            <div>
              <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">
                Friends ({validNames.length} added)
              </label>
              <div className="space-y-2">
                {friendNames.map((name, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={name}
                      onChange={(e) => updateFriendName(i, e.target.value)}
                      placeholder={`Friend ${i + 1} name`}
                      className="flex-1 bg-[#0A0A0F] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-cyan-500/50 placeholder:text-white/20"
                    />
                    {splitMode === "custom" && (
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-xs">₹</span>
                        <input
                          value={customAmounts[i]}
                          onChange={(e) => updateCustomAmount(i, e.target.value)}
                          type="number"
                          placeholder="Amount"
                          className="w-28 bg-[#0A0A0F] border border-white/10 rounded-xl pl-7 pr-3 py-2.5 text-white text-sm outline-none focus:border-cyan-500/50"
                        />
                      </div>
                    )}
                    {friendNames.length > 1 && (
                      <button type="button" onClick={() => removeFriendField(i)}
                        className="p-2.5 rounded-xl text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                        <span className="material-symbols-outlined text-[18px]">remove</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" onClick={addFriendField}
                className="mt-2 text-xs text-cyan-400/70 hover:text-cyan-400 flex items-center gap-1 transition-colors">
                <span className="material-symbols-outlined text-[14px]">add</span>
                Add another friend
              </button>
            </div>

            {/* Preview */}
            {totalAmount && validNames.length > 0 && splitMode === "equal" && (
              <div className="bg-cyan-500/5 border border-cyan-500/15 rounded-xl p-3 text-sm text-white/60">
                Each person pays:{" "}
                <span className="text-cyan-400 font-bold">
                  ₹{(parseFloat(totalAmount || "0") / (validNames.length + 1)).toFixed(2)}
                </span>
                {" "}(you + {validNames.length} friend{validNames.length > 1 ? "s" : ""})
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">call_split</span>
              {loading ? "Creating..." : "Create Split"}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Splits List */}
      {splits.length === 0 ? (
        <div className="text-center py-12 text-white/30">
          <span className="material-symbols-outlined text-4xl mb-3 block">receipt_long</span>
          <p className="text-sm">No bill splits yet. Create your first one!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {splits.map((split) => {
            const paid = allPaid(split);
            const myAmt = myShare(split);
            return (
              <motion.div
                key={split.id}
                layout
                className={`bg-[#13131A] rounded-2xl border p-5 ${paid ? "border-emerald-500/25" : "border-white/[0.06]"}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-white font-semibold">{split.description}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-white/40 text-xs">
                        {new Date(split.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </span>
                      <span className="text-white/60 text-xs font-bold">Total: ₹{split.total_amount.toLocaleString()}</span>
                      {paid && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/25">
                          ✓ All Settled
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => deleteSplit(split.id)}
                    className="text-white/20 hover:text-red-400 transition-colors p-1">
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>

                {/* Your share */}
                <div className="flex items-center justify-between bg-violet-500/5 border border-violet-500/15 rounded-xl px-4 py-2.5 mb-3">
                  <span className="text-xs text-white/50">Your share</span>
                  <span className="text-violet-400 font-bold text-sm">₹{myAmt.toFixed(2)}</span>
                </div>

                {/* Friends */}
                <div className="space-y-2">
                  {split.friends.map((friend, fi) => (
                    <div key={fi} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                          friend.paid ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400" : "bg-white/5 border-white/10 text-white/60"
                        }`}>
                          {friend.name.charAt(0).toUpperCase()}
                        </div>
                        <span className={`text-sm ${friend.paid ? "text-white/40 line-through" : "text-white/80"}`}>
                          {friend.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-white/60 font-medium">₹{friend.amount.toFixed(2)}</span>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => togglePaid(split.id, fi)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            friend.paid
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20"
                              : "bg-white/5 text-white/40 border border-white/10 hover:bg-emerald-500/15 hover:text-emerald-400 hover:border-emerald-500/25"
                          }`}
                        >
                          {friend.paid ? "✓ Paid" : "Mark Paid"}
                        </motion.button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
