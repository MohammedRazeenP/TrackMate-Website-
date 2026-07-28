"use client";

import { useState, useCallback } from "react";
import AIChatbot from "@/components/AIChatbot";
import LoadingScreen from "@/components/LoadingScreen";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  // Show loading screen only ONCE per browser session (not on every navigation).
  // Lazy initializer reads sessionStorage during the first render so we avoid a
  // synchronous setState-in-effect (which would trigger a cascading render).
  const [showLoading, setShowLoading] = useState(() => {
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem("tm_loaded");
  });

  const handleLoadingComplete = useCallback(() => {
    sessionStorage.setItem("tm_loaded", "1");
    setShowLoading(false);
  }, []);

  return (
    <>
      {showLoading && <LoadingScreen onComplete={handleLoadingComplete} />}
      {children}
      <AIChatbot />
    </>
  );
}
