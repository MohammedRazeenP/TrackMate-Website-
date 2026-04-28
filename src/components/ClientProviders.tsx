"use client";

import { useState, useCallback, useEffect } from "react";
import AIChatbot from "@/components/AIChatbot";
import LoadingScreen from "@/components/LoadingScreen";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  // Show loading screen only ONCE per browser session (not on every navigation)
  const [showLoading, setShowLoading] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("tm_loaded");
    if (!seen) {
      setShowLoading(true);
    }
  }, []);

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
