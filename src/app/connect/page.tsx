"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";

type Profile = {
  id: string;
  full_name: string | null;
  college: string | null;
  connectionStatus?: "none" | "pending" | "accepted" | "incoming";
  connectionId?: string;
};

type Room = {
  id: string;
  name: string;
  subject: string;
  created_by: string;
  max_members: number;
  member_count?: number;
  is_member?: boolean;
};

type LeaderboardEntry = {
  user_id: string;
  full_name: string;
  total_seconds: number;
};

type Notification = {
  id: string;
  user_id: string; // sender
  full_name: string;
  connectionId: string;
};

export default function ConnectPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<Profile[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomSubject, setNewRoomSubject] = useState("");
  const [newRoomMax, setNewRoomMax] = useState("10");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const fetchData = useCallback(async (uid: string) => {
    // 1. Fetch all profiles except self
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, college")
      .neq("id", uid);

    // 2. Fetch connections involving me
    const { data: connsData } = await supabase
      .from("connections")
      .select("*")
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

    // Map profiles with connection status
    const profilesWithStatus: Profile[] = (profilesData || []).map((p) => {
      const conn = (connsData || []).find(
        (c) => (c.user_id === uid && c.friend_id === p.id) || (c.friend_id === uid && c.user_id === p.id)
      );
      let status: Profile["connectionStatus"] = "none";
      if (conn) {
        if (conn.status === "accepted") status = "accepted";
        else if (conn.status === "pending" && conn.user_id === uid) status = "pending";
        else if (conn.status === "pending" && conn.friend_id === uid) status = "incoming";
      }
      return { ...p, connectionStatus: status, connectionId: conn?.id };
    });
    setUsers(profilesWithStatus);

    // Incoming requests = notifications
    const incoming = (profilesData || [])
      .map((p) => {
        const conn = (connsData || []).find(
          (c) => c.user_id === p.id && c.friend_id === uid && c.status === "pending"
        );
        if (!conn) return null;
        return { id: p.id, user_id: p.id, full_name: p.full_name || "Someone", connectionId: conn.id };
      })
      .filter(Boolean) as Notification[];
    setNotifications(incoming);

    // 3. Fetch rooms with member counts
    const { data: roomsData } = await supabase
      .from("study_rooms")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: membersData } = await supabase
      .from("room_members")
      .select("room_id, user_id");

    const enrichedRooms: Room[] = (roomsData || []).map((r) => ({
      ...r,
      member_count: (membersData || []).filter((m) => m.room_id === r.id).length,
      is_member: (membersData || []).some((m) => m.room_id === r.id && m.user_id === uid),
    }));
    setRooms(enrichedRooms);

    // 4. Real leaderboard from study_sessions this week
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    const weekStartStr = weekStart.toISOString().split("T")[0];

    const { data: sessData } = await supabase
      .from("study_sessions")
      .select("user_id, duration")
      .gte("date", weekStartStr);

    // aggregate by user
    const totals: Record<string, number> = {};
    (sessData || []).forEach((s) => {
      totals[s.user_id] = (totals[s.user_id] || 0) + (s.duration || 0);
    });

    // add self user_id to profile lookup
    const allProfileIds = [...new Set([uid, ...(profilesData || []).map((p) => p.id)])];
    const { data: allProfiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", allProfileIds);

    const board: LeaderboardEntry[] = Object.entries(totals)
      .map(([user_id, total_seconds]) => ({
        user_id,
        full_name: allProfiles?.find((p) => p.id === user_id)?.full_name || "Unknown",
        total_seconds,
      }))
      .sort((a, b) => b.total_seconds - a.total_seconds)
      .slice(0, 5);
    setLeaderboard(board);
  }, [supabase]);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      // Upsert own profile so it's visible to others
      const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0]?.replace(/[._]/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "Student";
      await supabase.from("profiles").upsert({ id: user.id, full_name: name, updated_at: new Date().toISOString() });
      setUserId(user.id);
      await fetchData(user.id);
      setLoading(false);
    };
    init();
  }, [router, supabase, fetchData]);

  const handleConnect = async (targetId: string) => {
    if (!userId) return;
    setActionLoading(targetId);
    await supabase.from("connections").insert({ user_id: userId, friend_id: targetId, status: "pending" });
    await fetchData(userId);
    setActionLoading(null);
  };

  const handleAccept = async (connectionId: string) => {
    if (!userId) return;
    setActionLoading(connectionId);
    await supabase.from("connections").update({ status: "accepted" }).eq("id", connectionId);
    await fetchData(userId);
    setActionLoading(null);
  };

  const handleDecline = async (connectionId: string) => {
    if (!userId) return;
    setActionLoading(connectionId);
    await supabase.from("connections").delete().eq("id", connectionId);
    await fetchData(userId);
    setActionLoading(null);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName || !newRoomSubject || !userId) return;
    const { data } = await supabase.from("study_rooms").insert({
      name: newRoomName, subject: newRoomSubject,
      created_by: userId, max_members: Number(newRoomMax),
    }).select().single();
    if (data) {
      await supabase.from("room_members").insert({ room_id: data.id, user_id: userId });
      setIsCreatingRoom(false);
      setNewRoomName(""); setNewRoomSubject("");
      await fetchData(userId);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    if (!userId) return;
    setActionLoading(roomId);
    await supabase.from("room_members").upsert({ room_id: roomId, user_id: userId });
    await fetchData(userId);
    setActionLoading(null);
  };

  const handleLeaveRoom = async (roomId: string) => {
    if (!userId) return;
    setActionLoading(roomId);
    await supabase.from("room_members").delete().eq("room_id", roomId).eq("user_id", userId);
    await fetchData(userId);
    setActionLoading(null);
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!userId) return;
    await supabase.from("study_rooms").delete().eq("id", roomId);
    await fetchData(userId);
  };

  const filteredUsers = users.filter((u) =>
    (u.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.college || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const initials = (name: string | null) =>
    (name || "?").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-white/40 text-sm">Loading connect...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] text-white min-h-screen flex font-sans w-full">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-y-auto pb-20 md:pb-0 w-full">
        {/* Header */}
        <header className="flex justify-between items-center px-6 py-4 md:px-8 md:py-6 sticky top-0 z-30 bg-[#0A0A0F]/90 backdrop-blur-md border-b border-white/5 w-full">
          <div>
            <h1 className="font-bold text-2xl text-white tracking-tight">Connect</h1>
            <p className="text-sm text-white/50 mt-0.5 hidden md:block">Find study mates and join focus rooms</p>
          </div>
          {/* Notification Bell */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-white/70">notifications</span>
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-violet-500 rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-[#0A0A0F]">
                  {notifications.length}
                </span>
              )}
            </motion.button>

            <AnimatePresence>
              {showNotifs && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute right-0 top-14 w-80 bg-[#13131A] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="p-4 border-b border-white/5">
                    <h3 className="font-semibold text-white text-sm">Connection Requests</h3>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-white/40 text-sm">No pending requests</div>
                  ) : (
                    <div className="p-3 space-y-2">
                      {notifications.map((n) => (
                        <div key={n.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                            {initials(n.full_name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{n.full_name}</p>
                            <p className="text-xs text-white/40">wants to connect</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleAccept(n.connectionId)}
                              disabled={actionLoading === n.connectionId}
                              className="px-2 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-xs font-medium transition-colors"
                            >✅</button>
                            <button
                              onClick={() => handleDecline(n.connectionId)}
                              disabled={actionLoading === n.connectionId}
                              className="px-2 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-xs font-medium transition-colors"
                            >❌</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <div className="p-4 md:p-8 w-full">
          <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">

            {/* Left: Search + Users */}
            <div className="lg:col-span-7 space-y-5">
              {/* Search */}
              <div className="relative flex items-center rounded-xl border border-white/10 bg-[#13131A] overflow-hidden focus-within:border-violet-500/50 transition-all">
                <span className="material-symbols-outlined absolute left-4 text-white/40">search</span>
                <input
                  className="w-full bg-transparent border-none text-white py-4 pl-12 pr-4 focus:ring-0 outline-none placeholder:text-white/30 text-sm"
                  placeholder="Search students by name or college..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* User Cards */}
              <div className="space-y-3">
                {filteredUsers.length === 0 ? (
                  <div className="bg-[#13131A] border border-white/5 rounded-2xl p-10 text-center">
                    <span className="material-symbols-outlined text-4xl text-white/20 mb-3 block">group_off</span>
                    <p className="text-white/50 text-sm">
                      {searchQuery ? "No students match your search." : "No other students yet. Invite friends to join TrackMate!"}
                    </p>
                  </div>
                ) : (
                  filteredUsers.map((user) => (
                    <motion.div
                      key={user.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#13131A] border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center text-white font-bold text-base shadow-[0_0_15px_rgba(124,58,237,0.3)] flex-shrink-0">
                          {initials(user.full_name)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white text-base">{user.full_name || "Unknown Student"}</h3>
                          <p className="text-xs text-white/40 flex items-center gap-1 mt-0.5">
                            <span className="material-symbols-outlined text-[12px]">school</span>
                            {user.college || "TrackMate Student"}
                          </p>
                        </div>
                      </div>

                      {/* Connection Button */}
                      {user.connectionStatus === "accepted" ? (
                        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                          <span className="material-symbols-outlined text-sm">check_circle</span> Connected
                        </span>
                      ) : user.connectionStatus === "pending" ? (
                        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-medium">
                          <span className="material-symbols-outlined text-sm">schedule</span> Pending ⏳
                        </span>
                      ) : user.connectionStatus === "incoming" ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAccept(user.connectionId!)}
                            disabled={actionLoading === user.connectionId}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-xs font-medium transition-colors border border-emerald-500/20"
                          >Accept ✅</button>
                          <button
                            onClick={() => handleDecline(user.connectionId!)}
                            disabled={actionLoading === user.connectionId}
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-xs font-medium transition-colors border border-red-500/20"
                          >Decline ❌</button>
                        </div>
                      ) : (
                        <motion.button
                          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                          onClick={() => handleConnect(user.id)}
                          disabled={actionLoading === user.id}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-violet-400 text-sm font-medium transition-all disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-sm">person_add</span>
                          {actionLoading === user.id ? "..." : "Connect"}
                        </motion.button>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Rooms + Leaderboard */}
            <div className="lg:col-span-5 space-y-5">

              {/* Study Rooms */}
              <div className="bg-[#13131A] border border-white/5 rounded-2xl p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <div className="flex justify-between items-center mb-5">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-cyan-400">meeting_room</span>
                    Study Rooms
                  </h2>
                  <button
                    onClick={() => setIsCreatingRoom(!isCreatingRoom)}
                    className="text-cyan-400 hover:text-cyan-300 text-sm font-medium flex items-center gap-1 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">{isCreatingRoom ? "close" : "add"}</span>
                    {isCreatingRoom ? "Cancel" : "Create"}
                  </button>
                </div>

                <AnimatePresence>
                  {isCreatingRoom && (
                    <motion.form
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      onSubmit={handleCreateRoom}
                      className="mb-5 overflow-hidden"
                    >
                      <div className="space-y-3 pb-3">
                        <input
                          type="text" placeholder="Room Name" required value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-cyan-500/50"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text" placeholder="Subject" required value={newRoomSubject}
                            onChange={(e) => setNewRoomSubject(e.target.value)}
                            className="flex-1 bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-cyan-500/50"
                          />
                          <input
                            type="number" placeholder="Max" min="2" max="50" value={newRoomMax}
                            onChange={(e) => setNewRoomMax(e.target.value)}
                            className="w-20 bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-cyan-500/50"
                          />
                        </div>
                        <button type="submit" className="w-full bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 border border-cyan-500/20 font-medium py-2.5 rounded-lg text-sm transition-all">
                          Create Room
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {rooms.length === 0 ? (
                    <div className="text-center py-6 text-white/30 text-sm">No active rooms. Create one!</div>
                  ) : (
                    rooms.map((room) => (
                      <div key={room.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors group">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-white font-medium text-sm truncate">{room.name}</h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] px-2 py-0.5 rounded border border-violet-500/30 text-violet-400">{room.subject}</span>
                            <span className="text-[10px] text-white/40 flex items-center gap-1">
                              <span className="material-symbols-outlined text-[10px]">group</span>
                              {room.member_count} / {room.max_members}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 ml-2">
                          {room.created_by === userId && (
                            <button
                              onClick={() => handleDeleteRoom(room.id)}
                              className="p-1.5 rounded-lg text-red-400/50 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                              title="Delete room"
                            >
                              <span className="material-symbols-outlined text-[14px]">delete</span>
                            </button>
                          )}
                          {room.is_member ? (
                            <button
                              onClick={() => handleLeaveRoom(room.id)}
                              disabled={actionLoading === room.id}
                              className="px-3 py-1.5 rounded-lg bg-white/5 text-white/40 hover:bg-red-500/10 hover:text-red-400 text-xs font-medium transition-all border border-white/10"
                            >
                              {actionLoading === room.id ? "..." : "Leave"}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleJoinRoom(room.id)}
                              disabled={actionLoading === room.id || (room.member_count || 0) >= room.max_members}
                              className="px-3 py-1.5 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 text-xs font-medium transition-all border border-violet-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {actionLoading === room.id ? "..." : "Join"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Leaderboard */}
              <div className="bg-[#13131A] border border-white/5 rounded-2xl p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
                <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-5">
                  <span className="material-symbols-outlined text-amber-400">emoji_events</span>
                  Weekly Leaderboard
                </h2>
                {leaderboard.length === 0 ? (
                  <div className="text-center py-6 text-white/30 text-sm">
                    No study sessions this week yet!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {leaderboard.map((entry, i) => {
                      const isMe = entry.user_id === userId;
                      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
                      const hours = (entry.total_seconds / 3600).toFixed(1);
                      return (
                        <div
                          key={entry.user_id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${isMe ? "border-violet-500/30 bg-violet-500/5" : "border-transparent hover:border-white/5"}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-base w-7 text-center">{medal}</span>
                            <span className={`text-sm font-medium ${isMe ? "text-violet-300" : "text-white/80"}`}>
                              {isMe ? "You 🙋" : (entry.full_name || "Student")}
                            </span>
                          </div>
                          <span className="text-sm font-bold text-white/70">{hours}h</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
