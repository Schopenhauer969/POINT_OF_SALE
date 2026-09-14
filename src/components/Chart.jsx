import React, { useEffect } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";

export default function Chart({ value = 0, percentage }) {
  // Use percentage prop if provided, otherwise fallback to value
  const targetPercent = Math.min(
    100,
    Math.max(0, percentage !== undefined ? percentage : value),
  );

  // Single motion value starting at 0
  const count = useMotionValue(0);

  // 1. Counter text rounded to nearest integer
  const roundedCount = useTransform(count, (latest) => Math.round(latest));

  // 2. Smooth Color Interpolation:
  // 0% - 40%: Red (#ef4444)
  // 50%: Smooth transition through Light Green / Amber (#90EE90)
  // 60% - 100%: Green (#10b981)
  const strokeColor = useTransform(
    count,
    [0, 40, 50, 60, 100],
    ["#ef4444", "#ef4444", "#90EE90", "#10b981", "#10b981"],
  );

  // 3. Dynamic strokeDasharray string format
  const strokeDash = useTransform(count, (latest) => `${latest}, 100`);

  useEffect(() => {
    // Animate count value from current to targetPercent on load or change
    const controls = animate(count, targetPercent, {
      duration: 0.2,
      ease: "easeOut",
    });
    return controls.stop;
  }, [targetPercent, count]);

  return (
    <motion.div
      className="flex justify-center rounded-3xl"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, type: "spring", bounce: 0.3 }}
    >
      <div className="relative h-36 w-36 flex items-center justify-center group">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
          {/* Base Track */}
          <path
            className="text-slate-100"
            strokeWidth="3"
            stroke="currentColor"
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />

          {/* Glow Effect */}
          <motion.path
            className="opacity-25 blur-[2px]"
            strokeWidth="4"
            stroke={strokeColor}
            strokeDasharray={strokeDash}
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />

          {/* Main Animated Progress Ring */}
          <motion.path
            strokeLinecap="round"
            strokeWidth="3.5"
            stroke={strokeColor}
            strokeDasharray={strokeDash}
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
        </svg>

        {/* Center Text Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <motion.div
            className="text-3xl font-extrabold tracking-tight flex items-baseline justify-center leading-none"
            style={{ color: strokeColor }}
          >
            <motion.span>{roundedCount}</motion.span>
            <span className="text-lg opacity-70 ml-0.5">%</span>
          </motion.div>
          <div className="text-xs font-medium text-slate-500 transition mt-1">
            Complete
          </div>
        </div>
      </div>
    </motion.div>
  );
}
