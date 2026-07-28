"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";

type ClassEvent = {
  id: string;
  subject: string;
  day: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes?: string | null; // Added notes field
  color: string;
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HOURS = Array.from({length: 15}, (_, i) => i + 7); // 7:00 AM to 9:00 PM
const ROW_HEIGHT = 120; // 120px per hour
const MINUTE_HEIGHT = ROW_HEIGHT / 60; // 2px per minute

const PALETTE = ["#7C3AED", "#06B6D4", "#F59E0B", "#10B981", "#EC4899", "#3B82F6", "#EF4444", "#8B5CF6"];

const getColorForSubject = (subject: string) => {
  if (!subject) return PALETTE[0];
  let hash = 0;
  for (let i = 0; i < subject.length; i++) {
    hash = subject.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
};

export default function TimetablePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<ClassEvent[]>([]);
  
  // Add Class Modal State
  const [isAdding, setIsAdding] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newDay, setNewDay] = useState("Monday");
  const [newStart, setNewStart] = useState("09:00");
  const [newEnd, setNewEnd] = useState("10:00");
  const [newLocation, setNewLocation] = useState("");
  const [newNotes, setNewNotes] = useState(""); // Replaced color with notes
  const [saveError, setSaveError] = useState<string | null>(null);

  const [nextClassMsg, setNextClassMsg] = useState("Calculating...");

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchUserAndData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data: timetableData } = await supabase.from('timetable').select('*').eq('user_id', user.id);
        if (timetableData) {
          setClasses(timetableData);
        }
      } else {
        router.push("/login");
      }
      setLoading(false);
    };

    fetchUserAndData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    // Calculate Next Class
    const updateNextClass = () => {
      if (classes.length === 0) {
        setNextClassMsg("No classes scheduled");
        return;
      }

      const now = new Date();
      let currentDayIndex = now.getDay() - 1; // 0 = Monday, 6 = Sunday
      if (currentDayIndex === -1) currentDayIndex = 6; // Sunday fix
      
      const todayStr = DAYS[currentDayIndex];
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const todayClasses = classes.filter(c => c.day === todayStr);
      
      let nextClass = null;
      let minDiff = Infinity;

      todayClasses.forEach(c => {
        const [h, m] = c.start_time.split(':').map(Number);
        const startMins = h * 60 + m;
        if (startMins > currentMinutes) {
          const diff = startMins - currentMinutes;
          if (diff < minDiff) {
            minDiff = diff;
            nextClass = c;
          }
        }
      });

      if (nextClass) {
        const hrs = Math.floor(minDiff / 60);
        const mins = minDiff % 60;
        let timeStr = "";
        if (hrs > 0) timeStr += `${hrs} hr `;
        timeStr += `${mins} min`;
        setNextClassMsg(`Next class in ${timeStr}: ${(nextClass as ClassEvent).subject}`);
      } else {
        setNextClassMsg("No more classes today 🎉");
      }
    };

    updateNextClass();
    const interval = setInterval(updateNextClass, 60000);
    return () => clearInterval(interval);
  }, [classes]);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!userId || !newSubject) return;

    // Time format fix: handle HH:mm properly
    const st = newStart.length === 5 ? newStart + ":00" : newStart;
    const et = newEnd.length === 5 ? newEnd + ":00" : newEnd;

    // Auto-assign color based on subject name
    const autoColor = getColorForSubject(newSubject.trim());

    const newClass = {
      user_id: userId,
      subject: newSubject.trim(),
      day: newDay,
      start_time: st,
      end_time: et,
      location: newLocation.trim() || null,
      notes: newNotes.trim() || null,
      color: autoColor
    };

    const { data, error } = await supabase.from('timetable').insert(newClass).select().single();
    if (error) {
       console.error("Error saving class:", error);
       setSaveError(error.message);
       // Check if it's because 'notes' column doesn't exist yet
       if (error.message.includes("column \"notes\" of relation \"timetable\" does not exist")) {
         setSaveError("Please add a 'notes' column to your timetable table in Supabase (TEXT type).");
       }
    } else if (data) {
      setClasses([...classes, data]);
      setIsAdding(false);
      // Reset form
      setNewSubject("");
      setNewLocation("");
      setNewNotes("");
      setNewStart("09:00");
      setNewEnd("10:00");
      setNewDay("Monday");
    }
  };

  const handleDeleteClass = async (id: string) => {
    await supabase.from('timetable').delete().eq('id', id);
    setClasses(classes.filter(c => c.id !== id));
  };

  const currentDayIndex = (new Date().getDay() + 6) % 7; // 0=Mon, 6=Sun
  const todayStr = DAYS[currentDayIndex];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-white/40 text-sm">Loading timetable...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] text-on-background min-h-screen flex selection:bg-primary selection:text-on-primary font-sans w-full relative">
      
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto relative pb-20 md:pb-0">
        
        {/* Next Class Banner */}
        <div className="w-full bg-violet-600/20 border-b border-violet-500/30 text-violet-300 py-2 px-6 flex items-center justify-center gap-2 text-sm font-medium backdrop-blur-md sticky top-0 z-40">
          <span className="material-symbols-outlined text-[18px]">notifications_active</span>
          {nextClassMsg}
        </div>

        <header className="flex justify-between items-center px-6 py-4 md:px-8 md:py-6 sticky top-10 bg-[#0A0A0F]/90 backdrop-blur-md border-b border-white/5 z-30">
          <h1 className="font-h1 text-2xl md:text-h1 text-white tracking-tight">Class Schedule</h1>
          <motion.button 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.95 }} 
            onClick={() => { setIsAdding(true); setSaveError(null); }} 
            className="bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-[0_0_15px_rgba(124,58,237,0.3)]"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Class
          </motion.button>
        </header>

        <div className="p-4 md:p-8 w-full flex-1 flex flex-col">
          
          {/* Add Class Modal */}
          <AnimatePresence>
          {isAdding && (
            <motion.div 
              initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
              animate={{ opacity: 1, backdropFilter: "blur(4px)" }}
              exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
              className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
            >
               <motion.div 
                 initial={{ opacity: 0, y: 50, scale: 0.9 }}
                 animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }}
                 exit={{ opacity: 0, scale: 0.9, y: 20 }}
                 className="bg-[#13131A] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden"
               >
                 <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500"></div>
                 <div className="flex justify-between items-center mb-6">
                   <h2 className="text-xl font-bold text-white">Add New Class</h2>
                   <button onClick={() => setIsAdding(false)} className="text-white/50 hover:text-white"><span className="material-symbols-outlined">close</span></button>
                 </div>
                 
                 {saveError && (
                   <div className="mb-4 p-3 rounded-lg bg-error/10 border border-error/30 text-error text-sm">
                     {saveError}
                   </div>
                 )}

                 <form onSubmit={handleAddClass} className="space-y-4">
                   <div>
                     <label className="text-xs text-white/50 mb-1 block">Subject Name</label>
                     <input type="text" required value={newSubject} onChange={e => setNewSubject(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm transition-colors" placeholder="e.g. Data Structures" />
                   </div>
                   
                   <div>
                     <label className="text-xs text-white/50 mb-1 block">Day</label>
                     <select value={newDay} onChange={e => setNewDay(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm cursor-pointer appearance-none">
                       {DAYS.map(d => <option key={d} value={d} className="bg-[#0A0A0F]">{d}</option>)}
                     </select>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="text-xs text-white/50 mb-1 block">Start Time</label>
                       <input type="time" required value={newStart} onChange={e => setNewStart(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm" />
                     </div>
                     <div>
                       <label className="text-xs text-white/50 mb-1 block">End Time</label>
                       <input type="time" required value={newEnd} onChange={e => setNewEnd(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm" />
                     </div>
                   </div>

                   <div>
                     <label className="text-xs text-white/50 mb-1 block">Location / Room (Optional)</label>
                     <input type="text" value={newLocation} onChange={e => setNewLocation(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm transition-colors" placeholder="e.g. Room 402" />
                   </div>

                   <div>
                     <label className="text-xs text-white/50 mb-1 block">Notes / Reminder (Optional)</label>
                     <input type="text" value={newNotes} onChange={e => setNewNotes(e.target.value)} className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-white outline-none focus:border-violet-500 text-sm transition-colors" placeholder="e.g. Bring lab coat" />
                   </div>

                   <div className="pt-2">
                     <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium py-3 rounded-lg text-sm shadow-[0_0_20px_rgba(124,58,237,0.3)]">Save Class</motion.button>
                   </div>
                 </form>
               </motion.div>
            </motion.div>
          )}
          </AnimatePresence>

          {/* Timetable Grid */}
          <div className="bg-[#13131A] border border-white/5 rounded-[24px] overflow-hidden shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)] flex-1 flex flex-col">
            <div className="overflow-x-auto overflow-y-auto flex-1">
              <div className="min-w-[1200px] pb-8">
                {/* Header Row (Days) */}
                <div className="grid grid-cols-8 border-b border-white/10 bg-black/20 sticky top-0 z-20 backdrop-blur-md">
                  <div className="p-4 border-r border-white/5 flex items-center justify-center text-white/40 text-sm font-medium">Time</div>
                  {DAYS.map(day => (
                    <div key={day} className={`p-4 border-r border-white/5 text-center text-sm font-semibold transition-colors ${day === todayStr ? 'bg-violet-600/20 text-violet-300 border-b-2 border-b-violet-500' : 'text-white/60'}`}>
                      {day}
                      {day === todayStr && <span className="block text-[10px] text-violet-400 mt-0.5">Today</span>}
                    </div>
                  ))}
                </div>

                {/* Time Slots */}
                <div className="relative">
                  {HOURS.map(hour => (
                    <div key={hour} className="grid grid-cols-8 border-b border-white/5 relative group" style={{ height: `${ROW_HEIGHT}px` }}>
                      {/* Hour Label */}
                      <div className="border-r border-white/5 flex items-start justify-center pt-2 text-sm text-white/30 font-medium">
                        {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                      </div>

                      {/* Day Columns */}
                      {DAYS.map(day => (
                        <div key={`${day}-${hour}`} className={`border-r border-white/5 relative ${day === todayStr ? 'bg-violet-900/5' : 'hover:bg-white/[0.02]'}`}>
                        </div>
                      ))}
                    </div>
                  ))}

                  {/* Render Class Blocks overlay */}
                  <AnimatePresence>
                  {classes.map((c, index) => {
                    const dayIndex = DAYS.indexOf(c.day);
                    if (dayIndex === -1) return null;

                    const [startH, startM] = c.start_time.split(':').map(Number);
                    const [endH, endM] = c.end_time.split(':').map(Number);

                    // Calculations for positioning
                    const startTop = ((startH - 7) * 60 + startM) * MINUTE_HEIGHT;
                    const durationMins = (endH * 60 + endM) - (startH * 60 + startM);
                    const blockHeight = durationMins * MINUTE_HEIGHT;
                    
                    // Filter out bounds
                    if (startTop < 0 || startTop + blockHeight > (15 * 60 * MINUTE_HEIGHT)) return null;

                    return (
                      <motion.div 
                        key={c.id} 
                        initial={{ opacity: 0, scale: 0.8, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 25, delay: index * 0.05 } }}
                        exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                        whileHover={{ y: -2, scale: 1.02, zIndex: 20, boxShadow: `0 0 20px ${c.color}60` }}
                        className="absolute rounded-lg p-2 overflow-hidden shadow-lg border border-white/10 group/class cursor-pointer"
                        style={{
                          top: `${startTop}px`,
                          height: `${blockHeight}px`,
                          left: `calc((100% / 8) * ${dayIndex + 1} + 4px)`,
                          width: `calc((100% / 8) - 8px)`,
                          backgroundColor: `${c.color}30`,
                          borderLeft: `4px solid ${c.color}`
                        }}
                      >
                        <div className="absolute inset-0 opacity-10" style={{ backgroundColor: c.color }}></div>
                        <div className="relative z-10 flex flex-col h-full">
                           <div className="text-sm font-bold text-white drop-shadow-md leading-tight">{c.subject}</div>
                           <div className="text-xs text-white/80 mt-1 drop-shadow-md font-medium">
                             {startH > 12 ? startH - 12 : startH}:{startM.toString().padStart(2, '0')} - {endH > 12 ? endH - 12 : endH}:{endM.toString().padStart(2, '0')}
                           </div>
                           
                           <div className="mt-auto space-y-1">
                             {c.location && (
                               <div className="text-[11px] text-white/70 flex items-center gap-1 drop-shadow-md break-words">
                                 <span className="material-symbols-outlined text-[14px]">location_on</span>
                                 {c.location}
                               </div>
                             )}
                             {c.notes && (
                               <div className="text-[11px] text-violet-200 flex items-start gap-1 drop-shadow-md leading-tight break-words">
                                 <span className="material-symbols-outlined text-[12px] mt-0.5">sticky_note_2</span>
                                 {c.notes}
                               </div>
                             )}
                           </div>
                           
                           {/* Delete Button (visible on hover) */}
                           <button onClick={(e) => { e.stopPropagation(); handleDeleteClass(c.id); }} className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded flex items-center justify-center text-white/50 hover:text-error hover:bg-error/30 opacity-0 group-hover/class:opacity-100 transition-opacity">
                             <span className="material-symbols-outlined text-[16px]">delete</span>
                           </button>
                        </div>
                      </motion.div>
                    );
                  })}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
