"use client";

import { Flame, Zap, Sparkles, Crown, Gem, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

interface TierIconProps {
  level: number;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

export function TierBadgeIcon({
  level,
  className,
  size = "md",
}: TierIconProps) {
  const sizeClasses = {
    xs: "size-3.5",
    sm: "size-4",
    md: "size-5",
    lg: "size-6",
    xl: "size-7",
  };
  const iconSize = sizeClasses[size];

  switch (level) {
    case 0:
      return <Flame className={cn(iconSize, "text-zinc-600 opacity-60", className)} />;
    case 1:
      return (
        <Flame
          className={cn(
            iconSize,
            "text-amber-400 fill-amber-400/25 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)] animate-pulse",
            className
          )}
        />
      );
    case 2:
      return (
        <Flame
          className={cn(
            iconSize,
            "text-cyan-400 fill-cyan-400/25 drop-shadow-[0_0_8px_rgba(6,182,212,0.7)] animate-pulse",
            className
          )}
        />
      );
    case 3:
      return (
        <Flame
          className={cn(
            iconSize,
            "text-fuchsia-400 fill-fuchsia-400/25 drop-shadow-[0_0_8px_rgba(168,85,247,0.7)] animate-pulse",
            className
          )}
        />
      );
    case 4:
      return (
        <Crown
          className={cn(
            iconSize,
            "text-yellow-300 drop-shadow-[0_0_10px_rgba(234,179,8,0.7)]",
            className
          )}
        />
      );
    case 5:
      return (
        <Gem
          className={cn(
            iconSize,
            "text-teal-200 drop-shadow-[0_0_12px_rgba(45,212,191,0.8)]",
            className
          )}
        />
      );
    default:
      return <Flame className={cn(iconSize, "text-amber-400", className)} />;
  }
}

/**
 * Premium Glowing Container for Tier Level Roadmaps & Cards.
 */
export function TierEmblem({
  level,
  className,
  size = "md",
}: {
  level: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const containerSizes = {
    sm: "size-8 rounded-lg",
    md: "size-10 rounded-xl",
    lg: "size-12 rounded-2xl",
  };

  const styleByLevel: Record<number, string> = {
    0: "border-zinc-700/60 bg-zinc-900/90 text-zinc-500 shadow-inner",
    1: "border-amber-500/40 bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-rose-500/20 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.25)]",
    2: "border-cyan-500/40 bg-gradient-to-tr from-sky-500/20 via-cyan-500/20 to-blue-500/20 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.25)]",
    3: "border-purple-500/40 bg-gradient-to-tr from-fuchsia-500/20 via-purple-500/20 to-indigo-500/20 text-purple-300 shadow-[0_0_18px_rgba(168,85,247,0.25)]",
    4: "border-yellow-500/50 bg-gradient-to-tr from-yellow-500/20 via-amber-500/20 to-yellow-600/20 text-yellow-300 shadow-[0_0_20px_rgba(234,179,8,0.3)]",
    5: "border-teal-400/50 bg-gradient-to-tr from-emerald-400/20 via-cyan-400/20 to-violet-400/20 text-teal-200 shadow-[0_0_25px_rgba(45,212,191,0.35)]",
  };

  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center border transition-transform duration-300",
        containerSizes[size],
        styleByLevel[level] || styleByLevel[1],
        className
      )}
    >
      <TierBadgeIcon level={level} size={size === "lg" ? "lg" : size === "sm" ? "xs" : "md"} />
    </div>
  );
}
