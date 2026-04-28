"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";

export default function NumberTicker({ value, format = (v: number) => Math.round(v).toString() }: { value: number, format?: (v: number) => string }) {
  const springValue = useSpring(0, { stiffness: 100, damping: 30, duration: 1500 });
  
  useEffect(() => {
    springValue.set(value);
  }, [value, springValue]);

  const display = useTransform(springValue, (current) => format(current));

  return <motion.span>{display}</motion.span>;
}
