"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { motion } from "framer-motion";
import AuthBackground from "@/components/AuthBackground";
import { Logo } from "@/components/Logo";
import { User, GraduationCap, BookOpen, ArrowRight, SkipForward, Sparkles } from "lucide-react";

const COURSES = [
  "B.Tech", "BCA", "BBA", "B.Sc", "B.Com", "B.A",
  "M.Tech", "MCA", "MBA", "M.Sc", "M.Com", "M.A",
  "PhD", "Diploma", "Other"
];

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year+"];

export default function ProfileSetupPage() {
  const [displayName, setDisplayName] = useState("");
  const [college, setCollege] = useState("");
  const [course, setCourse] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [nameFocused, setNameFocused] = useState(false);
  const [collegeFocused, setCollegeFocused] = useState(false);

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUserId(user.id);

      // Pre-fill display name from user metadata
      const meta = user.user_metadata;
      if (meta?.full_name) {
        setDisplayName(meta.full_name);
      }

      // Check if profile already has extended fields filled
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, college, course, year_of_study")
        .eq("id", user.id)
        .single();

      if (profile) {
        if (profile.display_name) setDisplayName(profile.display_name);
        if (profile.college) setCollege(profile.college);
        if (profile.course) setCourse(profile.course);
        if (profile.year_of_study) setYearOfStudy(profile.year_of_study);
      }

      setCheckingAuth(false);
    };
    checkUser();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setLoading(true);
    setError(null);

    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      display_name: displayName || null,
      college: college || null,
      course: course || null,
      year_of_study: yearOfStudy || null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  };

  const handleSkip = () => {
    router.push("/dashboard");
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AuthBackground />
        <div className="auth-spinner !w-8 !h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      <AuthBackground />

      <motion.main
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[480px] relative z-10"
      >
        <div className="auth-card">
          {/* Header */}
          <motion.header
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="flex flex-col items-center text-center gap-3 mb-2"
          >
            <Logo size="md" className="justify-center" />

            <div className="flex items-center gap-2 mt-1">
              <Sparkles className="w-4 h-4 text-[#a78bfa]" />
              <h1 className="text-lg font-bold text-white">Complete Your Profile</h1>
              <Sparkles className="w-4 h-4 text-[#a78bfa]" />
            </div>
            <p className="text-sm text-[#a0a0b0] max-w-[340px]">
              Help us personalize your experience. You can always update this later.
            </p>

            {/* Step indicator */}
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-1">
                <div className="w-8 h-1 rounded-full bg-[#22c55e]" />
                <div className="w-8 h-1 rounded-full bg-[#7C3AED] animate-pulse" />
              </div>
              <span className="text-[11px] text-[#6b7280]">Step 2 of 2</span>
            </div>
          </motion.header>

          {/* Form */}
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 text-red-400 text-sm p-3.5 rounded-xl border border-red-500/20 flex items-center gap-2"
              >
                <span className="shrink-0 w-5 h-5 rounded-full bg-red-500/20 flex items-center justify-center text-xs">!</span>
                {error}
              </motion.div>
            )}

            {/* Display Name */}
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="relative"
            >
              <label
                className={`auth-label ${nameFocused || displayName ? "auth-label-float" : "auth-label-rest"}`}
                htmlFor="profile-displayname"
              >
                Display Name / Nickname
              </label>
              <div className={`auth-input-wrapper ${nameFocused ? "auth-input-focused" : ""}`}>
                <User className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${nameFocused ? "text-[#7C3AED]" : "text-[#6b7280]"}`} />
                <input
                  className="auth-input"
                  id="profile-displayname"
                  placeholder="What should we call you?"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setNameFocused(false)}
                />
              </div>
            </motion.div>

            {/* College */}
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="relative"
            >
              <label
                className={`auth-label ${collegeFocused || college ? "auth-label-float" : "auth-label-rest"}`}
                htmlFor="profile-college"
              >
                College / University
              </label>
              <div className={`auth-input-wrapper ${collegeFocused ? "auth-input-focused" : ""}`}>
                <GraduationCap className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${collegeFocused ? "text-[#7C3AED]" : "text-[#6b7280]"}`} />
                <input
                  className="auth-input"
                  id="profile-college"
                  placeholder="e.g. IIT Delhi, MIT, Stanford..."
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  onFocus={() => setCollegeFocused(true)}
                  onBlur={() => setCollegeFocused(false)}
                />
              </div>
            </motion.div>

            {/* Course/Stream */}
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="relative"
            >
              <label className="block text-[11px] text-[#a0a0b0] font-semibold uppercase tracking-wider mb-1.5" htmlFor="profile-course">
                Course / Stream
              </label>
              <div className="auth-input-wrapper">
                <BookOpen className="w-[18px] h-[18px] shrink-0 text-[#6b7280]" />
                <select
                  className="auth-input bg-transparent appearance-none cursor-pointer"
                  id="profile-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                >
                  <option value="" className="bg-[#1a1225]">Select your course</option>
                  {COURSES.map((c) => (
                    <option key={c} value={c} className="bg-[#1a1225]">{c}</option>
                  ))}
                </select>
                <svg className="w-4 h-4 text-[#6b7280] shrink-0 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </motion.div>

            {/* Year of Study */}
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
              className="relative"
            >
              <label className="block text-[11px] text-[#a0a0b0] font-semibold uppercase tracking-wider mb-1.5" htmlFor="profile-year">
                Year of Study
              </label>
              <div className="flex gap-2 flex-wrap">
                {YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYearOfStudy(y)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border ${
                      yearOfStudy === y
                        ? "bg-[#7C3AED]/20 border-[#7C3AED]/50 text-[#c4b5fd] shadow-[0_0_15px_rgba(124,58,237,0.2)]"
                        : "bg-[#1a1225]/60 border-[#2d2438] text-[#a0a0b0] hover:border-[#4b4056] hover:text-white"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="flex flex-col gap-3 mt-2"
            >
              <button
                className="auth-btn-primary relative overflow-hidden"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="auth-spinner" />
                    Saving...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Complete Profile
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="flex items-center justify-center gap-2 py-2.5 text-sm text-[#a0a0b0] hover:text-white transition-colors"
              >
                <SkipForward className="w-4 h-4" />
                Skip for now
              </button>
            </motion.div>
          </form>
        </div>
      </motion.main>
    </div>
  );
}
