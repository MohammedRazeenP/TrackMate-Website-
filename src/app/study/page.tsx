"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";

type Subject = {
  id: string;
  name: string;
  color: string;
  weekly_goal: number; // in seconds
};

type Session = {
  id: string;
  subject: string;
  duration: number;
  date: string;
};

type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';

const POMODORO_TIME = 25 * 60;
const SHORT_BREAK_TIME = 5 * 60;
const LONG_BREAK_TIME = 15 * 60;

const MOTIVATIONAL_QUOTES = [
  "Focus on the step in front of you, not the whole staircase.",
  "Your future is created by what you do today, not tomorrow.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "Don't stop until you're proud.",
  "The secret of getting ahead is getting started."
];

export default function StudyTrackerPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [streak, setStreak] = useState(0);

  // Analytics State
  const [last7DaysStudy, setLast7DaysStudy] = useState<{date: string, seconds: number}[]>([]);
  const [subjectStatsThisWeek, setSubjectStatsThisWeek] = useState<Record<string, number>>({});

  // Timer State
  const [activeSubject, setActiveSubject] = useState<string>("");
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro');
  const [timeLeft, setTimeLeft] = useState(POMODORO_TIME);
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Focus Mode
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [quote, setQuote] = useState(MOTIVATIONAL_QUOTES[0]);

  // Subject Management State
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubName, setNewSubName] = useState("");
  const [newSubColor, setNewSubColor] = useState("#7C3AED");
  const [newSubGoalHrs, setNewSubGoalHrs] = useState("10");

  const router = useRouter();
  // Memoize supabase client to prevent infinite re-renders
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchUserAndData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        
        const { data: subData } = await supabase.from('subjects').select('*').eq('user_id', user.id);
        if (subData) {
          setSubjects(subData);
          if (subData.length > 0 && !activeSubject) setActiveSubject(subData[0].name);
        }

        const todayStr = new Date().toISOString().split('T')[0];
        
        const last7Days = Array.from({length: 7}).map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - i);
          return d.toISOString().split('T')[0];
        }).reverse();

        const { data: allSess } = await supabase.from('study_sessions').select('*').eq('user_id', user.id).order('date', { ascending: false });
        if (allSess) {
           const todaySess = allSess.filter(s => s.date === todayStr);
           setSessions(todaySess);

           const studyByDate: Record<string, number> = {};
           const subjectStats: Record<string, number> = {};

           allSess.forEach(s => {
              studyByDate[s.date] = (studyByDate[s.date] || 0) + s.duration;
              if (last7Days.includes(s.date)) {
                 subjectStats[s.subject] = (subjectStats[s.subject] || 0) + s.duration;
              }
           });

           const study7Days = last7Days.map(date => ({ date, seconds: studyByDate[date] || 0 }));
           setLast7DaysStudy(study7Days);
           setSubjectStatsThisWeek(subjectStats);

           let currentStreak = 0;
           const yesterday = new Date();
           yesterday.setDate(yesterday.getDate() - 1);
           const yesterdayStr = yesterday.toISOString().split('T')[0];
           
           let checkDate = new Date();
           if (studyByDate[todayStr]) {
             checkDate = new Date();
           } else if (studyByDate[yesterdayStr]) {
             checkDate = new Date(yesterdayStr);
           } else {
             checkDate = new Date('1970-01-01');
           }

           if (checkDate.getFullYear() > 1970) {
             currentStreak = 1;
             for (let i = 1; i < 365; i++) {
                const prev = new Date(checkDate);
                prev.setDate(prev.getDate() - i);
                if (studyByDate[prev.toISOString().split('T')[0]]) {
                   currentStreak++;
                } else {
                   break;
                }
             }
           }
           setStreak(currentStreak);
        }

      } else {
        router.push("/login");
      }
      setLoading(false);
    };

    fetchUserAndData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]);

  const playBeep = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5);
    } catch {
      console.log("Audio play failed");
    }
  }, []);

  const saveSession = useCallback(async (duration: number) => {
    if (!userId || !activeSubject) return;
    const today = new Date().toISOString().split('T')[0];
    const newSession = { user_id: userId, subject: activeSubject, duration, date: today };
    const { data } = await supabase.from('study_sessions').insert(newSession).select().single();
    if (data) {
      setSessions(prev => [data, ...prev]);
      setLast7DaysStudy(prev => {
        const newArr = [...prev];
        if (newArr.length > 0) newArr[6].seconds += duration;
        return newArr;
      });
      setSubjectStatsThisWeek(prev => ({
        ...prev, [activeSubject]: (prev[activeSubject] || 0) + duration
      }));
    }
  }, [userId, activeSubject, supabase]);

  const handleTimerComplete = useCallback(async () => {
    setIsActive(false);
    playBeep();

    if (timerMode === 'pomodoro') {
      await saveSession(POMODORO_TIME);
      const newPomodorosCount = pomodorosCompleted + 1;
      setPomodorosCompleted(newPomodorosCount);
      
      if (newPomodorosCount % 4 === 0) {
        setTimerMode('longBreak');
        setTimeLeft(LONG_BREAK_TIME);
      } else {
        setTimerMode('shortBreak');
        setTimeLeft(SHORT_BREAK_TIME);
      }
    } else {
      setTimerMode('pomodoro');
      setTimeLeft(POMODORO_TIME);
    }
  }, [timerMode, pomodorosCompleted, playBeep, saveSession]);

  // Timer Logic
  useEffect(() => {
    if (isActive && !isPaused) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, handleTimerComplete]);

  const handleStart = async () => {
    if (!activeSubject && timerMode === 'pomodoro') {
      if (subjects.length === 0 && userId) {
         const newSub = { user_id: userId, name: "General", color: "#7C3AED", weekly_goal: 36000 };
         const { data } = await supabase.from('subjects').insert(newSub).select().single();
         if (data) {
           setSubjects([data]);
           setActiveSubject(data.name);
         }
      }
    }
    setIsActive(true);
    setIsPaused(false);
    
    // Pick random quote
    setQuote(MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]);
  };

  const handlePause = () => setIsPaused(true);

  const handleStop = () => {
    setIsActive(false);
    setIsPaused(false);
    setIsFocusMode(false);
    // Reset timer based on current mode
    if (timerMode === 'pomodoro') setTimeLeft(POMODORO_TIME);
    else if (timerMode === 'shortBreak') setTimeLeft(SHORT_BREAK_TIME);
    else setTimeLeft(LONG_BREAK_TIME);
  };

  const switchMode = (mode: TimerMode) => {
    setTimerMode(mode);
    setIsActive(false);
    setIsPaused(false);
    if (mode === 'pomodoro') setTimeLeft(POMODORO_TIME);
    else if (mode === 'shortBreak') setTimeLeft(SHORT_BREAK_TIME);
    else setTimeLeft(LONG_BREAK_TIME);
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName || !userId) return;
    const goalSeconds = Number(newSubGoalHrs) * 3600;
    const { data } = await supabase.from('subjects').insert({ user_id: userId, name: newSubName, color: newSubColor, weekly_goal: goalSeconds }).select().single();
    if (data) {
      setSubjects([...subjects, data]);
      if (!activeSubject) setActiveSubject(data.name);
      setIsAddingSubject(false);
      setNewSubName("");
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    await supabase.from('subjects').delete().eq('id', id);
    setSubjects(subjects.filter(s => s.id !== id));
    if (activeSubject === name) {
      setActiveSubject(subjects.length > 1 ? subjects.find(s => s.id !== id)?.name || "" : "");
    }
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const maxStudySeconds = Math.max(...last7DaysStudy.map(d => d.seconds), 3600);
  
  const totalDurationForMode = timerMode === 'pomodoro' ? POMODORO_TIME : (timerMode === 'shortBreak' ? SHORT_BREAK_TIME : LONG_BREAK_TIME);
  const progressPercent = ((totalDurationForMode - timeLeft) / totalDurationForMode) * 100;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <span className="text-white/40 text-sm">Loading tracker...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] text-on-background min-h-screen flex selection:bg-primary selection:text-on-primary font-sans w-full relative">
      
      {/* Focus Mode Overlay */}
      {isFocusMode && (
        <div className="fixed inset-0 bg-[#0A0A0F]/95 backdrop-blur-sm z-40 transition-all duration-500 flex flex-col items-center justify-between py-24 pointer-events-auto">
           {/* We leave the center empty for the timer to be elevated via z-index */}
           <div className="text-white/60 font-medium tracking-wider text-sm mt-auto absolute bottom-12 animate-pulse">
             &ldquo;{quote}&rdquo;
           </div>
        </div>
      )}

      <div className={isFocusMode ? "hidden" : "block"}>
        <Sidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto relative pb-20 md:pb-0">
        <header className={`flex justify-between items-center px-6 py-4 md:px-8 md:py-6 sticky top-0 bg-[#0A0A0F]/90 backdrop-blur-md border-b border-white/5 ${isFocusMode ? 'z-0 opacity-10 pointer-events-none' : 'z-30'} transition-all duration-300`}>
          <h1 className="font-h1 text-2xl md:text-h1 text-white tracking-tight">Study Tracker</h1>
        </header>

        <div className="p-4 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
          
          <motion.div 
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { staggerChildren: 0.1 } }
            }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            
            {/* Left Col: Timer */}
            <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } } }} className={`lg:col-span-5 bg-[#13131A] border border-white/5 rounded-[24px] p-8 flex flex-col items-center justify-center relative shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)] transition-all duration-500 ${isFocusMode ? 'z-50 scale-105 border-violet-500/30 shadow-[0_0_50px_rgba(124,58,237,0.15)]' : 'z-10'}`}>
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20 overflow-hidden rounded-[24px]">
                <div className="absolute top-[-50%] left-[-10%] w-[60%] h-[150%] bg-[#7C3AED] blur-[120px] rounded-full mix-blend-screen"></div>
                <div className="absolute bottom-[-50%] right-[-10%] w-[40%] h-[120%] bg-[#06B6D4] blur-[100px] rounded-full mix-blend-screen"></div>
              </div>
              
              <div className="z-10 flex flex-col items-center w-full">
                
                {/* Focus Mode Toggle */}
                <div className="flex items-center justify-between w-full mb-6">
                  <div className="flex gap-2 bg-black/40 p-1 rounded-full border border-white/5">
                    <button onClick={() => switchMode('pomodoro')} className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${timerMode === 'pomodoro' ? 'bg-violet-600 text-white shadow-md' : 'text-white/50 hover:text-white'}`}>Pomodoro</button>
                    <button onClick={() => switchMode('shortBreak')} className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${timerMode === 'shortBreak' ? 'bg-[#06B6D4] text-white shadow-md' : 'text-white/50 hover:text-white'}`}>Short Break</button>
                    <button onClick={() => switchMode('longBreak')} className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${timerMode === 'longBreak' ? 'bg-emerald-500 text-white shadow-md' : 'text-white/50 hover:text-white'}`}>Long Break</button>
                  </div>
                  
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsFocusMode(!isFocusMode)} className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${isFocusMode ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.4)]' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10'}`}>
                    <span className="material-symbols-outlined text-[16px]">visibility</span>
                    FOCUS
                  </motion.button>
                </div>

                <div className="flex items-center gap-2 mb-6 bg-white/5 px-4 py-2 rounded-full border border-white/10 relative cursor-pointer">
                  <span className={`w-2 h-2 rounded-full ${isActive && !isPaused ? 'bg-[#06B6D4] animate-pulse' : 'bg-surface-variant'}`}></span>
                  <select className="bg-transparent border-none text-sm text-white focus:ring-0 appearance-none pl-1 pr-6 cursor-pointer outline-none font-medium" value={activeSubject} onChange={(e) => setActiveSubject(e.target.value)} disabled={isActive}>
                    {subjects.length === 0 && <option value="">Select a Subject</option>}
                    {subjects.map(s => <option key={s.id} value={s.name} className="bg-[#13131A]">{s.name}</option>)}
                  </select>
                  <span className="material-symbols-outlined text-[16px] absolute right-3 pointer-events-none text-white/50">expand_more</span>
                </div>

                {/* Pomodoro Cycles */}
                <div className="flex gap-2 mb-4" title="Pomodoros completed">
                   {[...Array(4)].map((_, i) => (
                     <span key={i} className={`text-xl transition-all ${i < (pomodorosCompleted % 4) ? 'opacity-100 scale-110 drop-shadow-md' : 'opacity-20 grayscale'}`}>🍅</span>
                   ))}
                </div>

                <div className="relative w-64 h-64 flex items-center justify-center mb-8">
                  <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" fill="none" r="48" stroke="rgba(255,255,255,0.05)" strokeWidth="2"></circle>
                    <circle cx="50" cy="50" fill="none" r="48" stroke={timerMode === 'pomodoro' ? "#7C3AED" : timerMode === 'shortBreak' ? "#06B6D4" : "#10B981"} strokeDasharray="301.59" strokeDashoffset={(progressPercent / 100) * 301.59} strokeLinecap="round" strokeWidth="2" style={{transition: 'stroke-dashoffset 1s linear'}}></circle>
                  </svg>
                  <div className="text-center">
                    <span className="text-6xl font-bold text-white tracking-tighter tabular-nums">{formatTime(timeLeft)}</span>
                    <p className="text-sm text-white/50 mt-2 capitalize font-medium">{timerMode.replace(/([A-Z])/g, ' $1').trim()}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <button onClick={handleStop} disabled={!isActive && timeLeft === totalDurationForMode} className={`w-14 h-14 rounded-full border flex items-center justify-center transition-all ${isActive || timeLeft < totalDurationForMode ? 'border-white/20 text-white hover:text-error hover:border-error/50 hover:bg-error/10' : 'border-white/5 text-white/20 cursor-not-allowed'}`}>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>stop</span>
                  </button>
                  
                  {!isActive || isPaused ? (
                    <button onClick={handleStart} className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg active:scale-95 transition-all ${timerMode === 'pomodoro' ? 'bg-[#7C3AED] hover:bg-[#861fdc] shadow-[0_0_20px_rgba(124,58,237,0.3)]' : timerMode === 'shortBreak' ? 'bg-[#06B6D4] hover:bg-[#08c0e0] shadow-[0_0_20px_rgba(6,182,212,0.3)]' : 'bg-emerald-500 hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]'}`}>
                      <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                    </button>
                  ) : (
                    <button onClick={handlePause} className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-95 transition-all">
                      <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>pause</span>
                    </button>
                  )}
                  
                  {/* Skip Button for breaks */}
                  {(timerMode === 'shortBreak' || timerMode === 'longBreak') && (
                     <button onClick={handleTimerComplete} className="w-14 h-14 rounded-full border border-white/20 text-white hover:bg-white/10 flex items-center justify-center transition-all">
                       <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>skip_next</span>
                     </button>
                  )}
                  {timerMode === 'pomodoro' && (
                     <div className="w-14 h-14"></div> // Empty placeholder to keep center aligned
                  )}
                </div>
              </div>
            </motion.section>

            {/* Right Col: Charts & Streak */}
            <motion.div variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } } }} className={`lg:col-span-7 flex flex-col gap-6 ${isFocusMode ? 'opacity-10 pointer-events-none' : ''} transition-all duration-300`}>
              
              {/* Top Row: Streak & Subject Chart */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Streak Card */}
                <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 flex flex-col justify-center items-center shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)] relative overflow-hidden group">
                  <div className="absolute inset-0 bg-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <span className={`text-6xl mb-2 transition-transform group-hover:scale-110 ${streak > 0 ? '' : 'grayscale opacity-30'}`}>🔥</span>
                  <h3 className="text-3xl font-black text-white">{streak}</h3>
                  <p className="text-sm text-white/50">Day Study Streak</p>
                </div>

                {/* Subject Progress Chart */}
                <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)] flex flex-col">
                  <h3 className="text-white font-medium mb-4">Subject Goals (This Week)</h3>
                  <div className="flex-1 flex flex-col gap-4 justify-center overflow-y-auto max-h-[150px] pr-2">
                    {subjects.length === 0 && <div className="text-white/50 text-sm">No subjects added.</div>}
                    {subjects.map(sub => {
                      const logged = subjectStatsThisWeek[sub.name] || 0;
                      const goal = sub.weekly_goal;
                      const pct = Math.min((logged / goal) * 100, 100);
                      return (
                        <div key={sub.id}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-white/80">{sub.name}</span>
                            <span className="text-white/50">{(logged/3600).toFixed(1)}h / {(goal/3600).toFixed(1)}h</span>
                          </div>
                          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                            <motion.div 
                              className="h-full rounded-full" 
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ type: "spring", stiffness: 50, damping: 15 }}
                              style={{ backgroundColor: sub.color }}
                            ></motion.div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Row: 7 Day Bar Chart */}
              <div className="bg-[#13131A] rounded-2xl border border-white/5 p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)] flex flex-col flex-1">
                  <h3 className="text-white font-medium mb-6">Last 7 Days &mdash; Study Hours</h3>
                <div className="flex-1 flex items-end justify-between gap-3 pt-4">
                  {last7DaysStudy.map((day, i) => {
                     const heightPercentage = Math.max((day.seconds / maxStudySeconds) * 100, 5); 
                     const displayHours = (day.seconds / 3600).toFixed(1);
                     return (
                        <div key={i} className="w-full flex flex-col justify-end items-center gap-2 group h-full">
                          <motion.div initial={{ height: 0 }} animate={{ height: `${heightPercentage}%` }} transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.3 + i * 0.05 }} className={`w-full rounded-t-md transition-colors relative ${i === 6 ? 'bg-violet-500' : 'bg-violet-500/20 hover:bg-violet-500/60'}`}>
                             <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-1.5 py-0.5 rounded">{displayHours}h</span>
                          </motion.div>
                          <span className={`text-xs ${i === 6 ? 'text-white font-bold' : 'text-white/40'}`}>{new Date(day.date).toLocaleDateString('en-US', {weekday: 'short'})}</span>
                        </div>
                     );
                  })}
                </div>
              </div>
              
            </motion.div>
          </motion.div>

          <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 ${isFocusMode ? 'opacity-10 pointer-events-none' : ''} transition-all duration-300`}>
            {/* Subject Management */}
            <section className="bg-[#13131A] border border-white/5 rounded-2xl p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-lg font-medium text-white flex items-center gap-2">
                   <span className="material-symbols-outlined text-[#06B6D4]">library_books</span>
                   Manage Subjects
                 </h3>
                 <button onClick={() => setIsAddingSubject(!isAddingSubject)} className="text-sm font-medium text-white/50 hover:text-white transition-colors flex items-center">
                   <span className="material-symbols-outlined text-lg">{isAddingSubject ? 'close' : 'add'}</span>
                   {isAddingSubject ? 'Cancel' : 'Add New'}
                 </button>
               </div>

               {isAddingSubject && (
                 <form onSubmit={handleAddSubject} className="mb-6 p-4 bg-white/5 rounded-xl border border-white/10 space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="text-xs text-white/50 mb-1 block">Subject Name</label>
                       <input type="text" required className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-violet-500 text-sm" value={newSubName} onChange={e => setNewSubName(e.target.value)} />
                     </div>
                     <div>
                       <label className="text-xs text-white/50 mb-1 block">Color Code</label>
                       <div className="flex gap-2">
                         <input type="color" className="w-10 h-10 rounded cursor-pointer bg-transparent border-none p-0" value={newSubColor} onChange={e => setNewSubColor(e.target.value)} />
                         <input type="text" className="flex-1 bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-violet-500 text-sm" value={newSubColor} onChange={e => setNewSubColor(e.target.value)} />
                       </div>
                     </div>
                   </div>
                   <div>
                     <label className="text-xs text-white/50 mb-1 block">Weekly Goal (Hours)</label>
                     <input type="number" required min="1" className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-violet-500 text-sm" value={newSubGoalHrs} onChange={e => setNewSubGoalHrs(e.target.value)} />
                   </div>
                   <button type="submit" className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium py-2 rounded-lg text-sm transition-all active:scale-95">Save Subject</button>
                 </form>
               )}

               <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                  {subjects.length === 0 ? <p className="text-white/40 text-sm">No subjects yet.</p> : subjects.map(sub => (
                    <div key={sub.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 hover:border-white/10 group transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: sub.color }}></div>
                        <div>
                          <p className="text-sm font-medium text-white">{sub.name}</p>
                          <p className="text-xs text-white/40">Goal: {sub.weekly_goal / 3600}h/wk</p>
                        </div>
                      </div>
                      <button onClick={() => handleDeleteSubject(sub.id, sub.name)} className="text-white/20 hover:text-error transition-colors p-2 rounded hover:bg-error/10 opacity-0 group-hover:opacity-100">
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    </div>
                  ))}
               </div>
            </section>

            {/* Today's Log */}
            <section className="bg-[#13131A] border border-white/5 rounded-2xl p-6 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.2)]">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-lg font-medium text-white flex items-center gap-2">
                   <span className="material-symbols-outlined text-[#7C3AED]">history</span>
Today&apos;s Log
                 </h3>
               </div>
               
               {sessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-white/30">
                    <span className="material-symbols-outlined text-[32px] mb-2 opacity-50">timer_off</span>
                    <p className="text-sm">No sessions yet today</p>
                  </div>
               ) : (
                  <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-2">
                    {sessions.map((session, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-[#7C3AED]/20 flex items-center justify-center text-[#7C3AED]">
                            <span className="material-symbols-outlined">menu_book</span>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-white">{session.subject}</div>
                            <div className="text-xs text-white/40">{new Date(session.date).toLocaleDateString()}</div>
                          </div>
                        </div>
                        <div className="text-sm font-bold text-white bg-white/10 px-3 py-1 rounded-full">
                          {Math.round(session.duration / 60)} min
                        </div>
                      </div>
                    ))}
                  </div>
               )}
            </section>
          </div>

        </div>
      </main>
    </div>
  );
}
