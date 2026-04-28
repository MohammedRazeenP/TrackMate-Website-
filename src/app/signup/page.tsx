"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const router = useRouter();
  const supabase = createClient();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data: signUpData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      }
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      // Auto-create profile so user is discoverable in Connect
      if (signUpData.user) {
        const fullName = email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
        await supabase.from("profiles").upsert({
          id: signUpData.user.id,
          full_name: fullName,
          updated_at: new Date().toISOString(),
        });
      }
      router.push("/dashboard");
    }
  };

  const handleGoogleSignup = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
    }
  };

  return (
    <div className="flex items-center justify-center relative overflow-hidden flex-1">
      {/* Ambient Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-primary-container/20 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-secondary-container/10 blur-[120px] pointer-events-none"></div>
      
      {/* Main Container */}
      <main className="w-full max-w-md px-gutter relative z-10">
        {/* Glassmorphism Signup Card */}
        <div className="glass-panel rounded-xl shadow-[0_0_40px_rgba(103,80,164,0.08)] p-stack_lg flex flex-col gap-stack_lg border-t-primary/30 border-l-primary/20 border-b-transparent border-r-transparent border">
          
          {/* Header */}
          <header className="flex flex-col items-center text-center gap-stack_sm">
            <Logo size="md" className="justify-center" />
            <p className="text-body-md font-body-md text-on-surface-variant mt-2">Create your free account.</p>
          </header>

          {/* Form */}
          <form className="flex flex-col gap-stack_md" onSubmit={handleSignup}>
            {error && (
              <div className="bg-error-container/20 text-error text-body-sm font-body-sm p-3 rounded-lg border border-error/50">
                {error}
              </div>
            )}
            
            {/* Email Field */}
            <div className="flex flex-col gap-unit">
              <label className="text-caption font-caption text-on-surface-variant" htmlFor="email">Email</label>
              <input 
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 text-body-md font-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors" 
                id="email" 
                placeholder="student@university.edu" 
                required 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            {/* Password Field */}
            <div className="flex flex-col gap-unit">
              <label className="text-caption font-caption text-on-surface-variant" htmlFor="password">Password</label>
              <div className="relative">
                <input 
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 text-body-md font-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors" 
                  id="password" 
                  placeholder="••••••••" 
                  required 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface-variant transition-colors" 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility" : "visibility_off"}
                  </span>
                </button>
              </div>
            </div>
            
            {/* Submit Button */}
            <button 
              className="w-full bg-primary-container text-on-primary-container rounded-lg py-3 mt-2 font-button text-button shadow-[0_0_15px_rgba(103,80,164,0.2)] hover:bg-inverse-primary hover:text-on-primary hover:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:hover:scale-100" 
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>
          
          {/* Divider */}
          <div className="flex items-center gap-4 w-full">
            <div className="h-[1px] flex-1 bg-outline-variant/50"></div>
            <span className="text-caption font-caption text-on-surface-variant uppercase tracking-wider">or continue with</span>
            <div className="h-[1px] flex-1 bg-outline-variant/50"></div>
          </div>
          
          {/* Social Login */}
          <button 
            className="w-full bg-surface-container border border-outline-variant text-on-surface rounded-lg py-3 flex items-center justify-center gap-2 font-button text-button hover:bg-surface-container-high hover:border-outline transition-colors" 
            type="button"
            onClick={handleGoogleSignup}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
            </svg>
            Sign up with Google
          </button>
          
          {/* Footer Links */}
          <p className="text-center text-body-sm font-body-sm text-on-surface-variant mt-2">
            Already have an account? <Link href="/login" className="text-primary hover:text-primary-fixed transition-colors font-medium">Sign In</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
