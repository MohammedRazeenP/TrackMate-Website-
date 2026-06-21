"use client";

import { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import AuthBackground from "@/components/AuthBackground";
import { Logo } from "@/components/Logo";
import { Mail, Lock, Eye, EyeOff, ArrowRight, User, CheckCircle2 } from "lucide-react";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [success, setSuccess] = useState(false);

  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const supabase = createClient();

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    if (!password) return { level: 0, label: "", color: "" };
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { level: 1, label: "Weak", color: "#ef4444" };
    if (score <= 2) return { level: 2, label: "Fair", color: "#f59e0b" };
    if (score <= 3) return { level: 3, label: "Strong", color: "#22c55e" };
    return { level: 4, label: "Very Strong", color: "#06b6d4" };
  }, [password]);

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    const { data: signUpData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/profile/setup`,
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      // Auto-create profile
      if (signUpData.user) {
        await supabase.from("profiles").upsert({
          id: signUpData.user.id,
          full_name: fullName,
          updated_at: new Date().toISOString(),
        });
      }
      setSuccess(true);
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback?next=/profile/setup`,
      },
    });

    if (error) {
      setError(error.message);
    }
  };

  const handleRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ripple = document.createElement("span");
    ripple.className = "auth-ripple";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      <AuthBackground />

      <motion.main
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] relative z-10"
      >
        <div className="auth-card">
          <AnimatePresence mode="wait">
            {success ? (
              /* ── Success / Verify Email ── */
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex flex-col items-center text-center gap-5 py-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-[#7C3AED]/20 to-[#06B6D4]/20 flex items-center justify-center"
                >
                  <CheckCircle2 className="w-10 h-10 text-[#22c55e]" />
                </motion.div>

                <div>
                  <h2 className="text-xl font-bold text-white mb-2">Check Your Email</h2>
                  <p className="text-sm text-[#a0a0b0] leading-relaxed max-w-[300px]">
                    We&apos;ve sent a verification link to{" "}
                    <span className="text-[#a78bfa] font-medium">{email}</span>.
                    Click the link to verify your account and set up your profile.
                  </p>
                </div>

                <div className="w-full space-y-3 mt-2">
                  <button
                    onClick={() => router.push("/login")}
                    className="auth-btn-primary w-full"
                  >
                    <span className="flex items-center justify-center gap-2">
                      Go to Sign In
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </button>
                  <button
                    onClick={() => { setSuccess(false); setEmail(""); setPassword(""); setConfirmPassword(""); setFullName(""); }}
                    className="w-full py-2.5 text-sm text-[#a0a0b0] hover:text-white transition-colors"
                  >
                    Use a different email
                  </button>
                </div>
              </motion.div>
            ) : (
              /* ── Signup Form ── */
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Header */}
                <motion.header
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="flex flex-col items-center text-center gap-2 mb-2"
                >
                  <Logo size="lg" className="justify-center" />
                  <p className="text-[#a78bfa] text-sm font-medium tracking-wide mt-1">
                    Create your free account
                  </p>
                </motion.header>

                {/* Form */}
                <form className="flex flex-col gap-4" onSubmit={handleSignup}>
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

                  {/* Full Name Field */}
                  <div className="relative">
                    <label
                      className={`auth-label ${nameFocused || fullName ? "auth-label-float" : "auth-label-rest"}`}
                      htmlFor="signup-fullname"
                    >
                      Full Name
                    </label>
                    <div className={`auth-input-wrapper ${nameFocused ? "auth-input-focused" : ""}`}>
                      <User className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${nameFocused ? "text-[#7C3AED]" : "text-[#6b7280]"}`} />
                      <input
                        className="auth-input"
                        id="signup-fullname"
                        placeholder="John Doe"
                        required
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        onFocus={() => setNameFocused(true)}
                        onBlur={() => setNameFocused(false)}
                      />
                    </div>
                  </div>

                  {/* Email Field */}
                  <div className="relative">
                    <label
                      className={`auth-label ${emailFocused || email ? "auth-label-float" : "auth-label-rest"}`}
                      htmlFor="signup-email"
                    >
                      Email
                    </label>
                    <div className={`auth-input-wrapper ${emailFocused ? "auth-input-focused" : ""}`}>
                      <Mail className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${emailFocused ? "text-[#7C3AED]" : "text-[#6b7280]"}`} />
                      <input
                        className="auth-input"
                        id="signup-email"
                        placeholder="student@university.edu"
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="relative">
                    <label
                      className={`auth-label ${passwordFocused || password ? "auth-label-float" : "auth-label-rest"}`}
                      htmlFor="signup-password"
                    >
                      Password
                    </label>
                    <div className={`auth-input-wrapper ${passwordFocused ? "auth-input-focused" : ""}`}>
                      <Lock className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${passwordFocused ? "text-[#7C3AED]" : "text-[#6b7280]"}`} />
                      <input
                        className="auth-input"
                        id="signup-password"
                        placeholder="Min 8 characters"
                        required
                        minLength={8}
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={() => setPasswordFocused(true)}
                        onBlur={() => setPasswordFocused(false)}
                      />
                      <button
                        className="text-[#6b7280] hover:text-[#a78bfa] transition-colors"
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                      </button>
                    </div>

                    {/* Password Strength Indicator */}
                    {password && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2"
                      >
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className="h-1 flex-1 rounded-full transition-all duration-300"
                              style={{
                                backgroundColor: passwordStrength.level >= level ? passwordStrength.color : "#2d2438",
                              }}
                            />
                          ))}
                        </div>
                        <p
                          className="text-[11px] mt-1 font-medium"
                          style={{ color: passwordStrength.color }}
                        >
                          {passwordStrength.label}
                        </p>
                      </motion.div>
                    )}
                  </div>

                  {/* Confirm Password Field */}
                  <div className="relative">
                    <label
                      className={`auth-label ${confirmFocused || confirmPassword ? "auth-label-float" : "auth-label-rest"}`}
                      htmlFor="signup-confirm-password"
                    >
                      Confirm Password
                    </label>
                    <div className={`auth-input-wrapper ${confirmFocused ? "auth-input-focused" : ""} ${passwordsMismatch ? "!border-red-500/50 !shadow-[0_0_15px_rgba(239,68,68,0.15)]" : ""} ${passwordsMatch ? "!border-green-500/50 !shadow-[0_0_15px_rgba(34,197,94,0.15)]" : ""}`}>
                      <Lock className={`w-[18px] h-[18px] shrink-0 transition-colors duration-300 ${confirmFocused ? "text-[#7C3AED]" : passwordsMismatch ? "text-red-400" : passwordsMatch ? "text-green-400" : "text-[#6b7280]"}`} />
                      <input
                        className="auth-input"
                        id="signup-confirm-password"
                        placeholder="Re-enter password"
                        required
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onFocus={() => setConfirmFocused(true)}
                        onBlur={() => setConfirmFocused(false)}
                      />
                      <button
                        className="text-[#6b7280] hover:text-[#a78bfa] transition-colors"
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showConfirmPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                      </button>
                    </div>
                    {passwordsMismatch && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-red-400 text-[11px] mt-1"
                      >
                        Passwords do not match
                      </motion.p>
                    )}
                    {passwordsMatch && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-green-400 text-[11px] mt-1 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Passwords match
                      </motion.p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    ref={buttonRef}
                    className="auth-btn-primary relative overflow-hidden mt-1"
                    type="submit"
                    disabled={loading || passwordsMismatch}
                    onClick={handleRipple}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="auth-spinner" />
                        Creating account...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Create Account
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    )}
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-4 w-full my-1">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#4b4056] to-transparent" />
                  <span className="text-[11px] text-[#6b7280] uppercase tracking-[0.15em] font-semibold">
                    or continue with
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#4b4056] to-transparent" />
                </div>

                {/* Google Signup */}
                <button
                  className="auth-btn-google"
                  type="button"
                  onClick={handleGoogleSignup}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Sign up with Google
                </button>

                {/* Footer Links */}
                <p className="text-center text-sm text-[#a0a0b0] mt-1">
                  Already have an account?{" "}
                  <Link href="/login" className="text-[#a78bfa] hover:text-[#c4b5fd] transition-colors font-semibold">
                    Sign In
                  </Link>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.main>
    </div>
  );
}
