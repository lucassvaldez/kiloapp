"use client";

import React, { useRef } from "react";
import { RoutineDay } from "@/types";

interface DayPillCarouselProps {
  days: RoutineDay[];
  activeDayId?: string;
  onSelectDay: (dayId: string) => void;
  variant?: "surface" | "overlay";
  showDots?: boolean;
  className?: string;
}

const VARIANT_CONFIG = {
  surface: { pillWidth: 84, gap: 10, padX: 16 },
  overlay: { pillWidth: 78, gap: 8, padX: 12 },
} as const;

export function DayPillCarousel({
  days,
  activeDayId,
  onSelectDay,
  variant = "surface",
  showDots = false,
  className = "",
}: DayPillCarouselProps) {
  const touchStartXRef = useRef<number | null>(null);

  if (days.length === 0) return null;

  const { pillWidth, gap, padX } = VARIANT_CONFIG[variant];
  const visibleCount = Math.min(3, days.length);
  const foundIndex = days.findIndex((d) => d.id === activeDayId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const maxStart = Math.max(0, days.length - visibleCount);
  const startIndex = Math.min(Math.max(activeIndex - 1, 0), maxStart);

  const viewportWidth =
    visibleCount * pillWidth +
    Math.max(0, visibleCount - 1) * gap +
    padX * 2;
  const translateX = startIndex * (pillWidth + gap);

  const edgeMask =
    days.length > 3
      ? "linear-gradient(to right, transparent 0px, black 12px, black calc(100% - 12px), transparent 100%)"
      : undefined;

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (touchStartXRef.current === null || days.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(diff) < 35) return;
    const nextIndex =
      diff < 0
        ? Math.min(days.length - 1, activeIndex + 1)
        : Math.max(0, activeIndex - 1);

    if (nextIndex !== activeIndex) {
      onSelectDay(days[nextIndex].id);
    }
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative max-w-full overflow-x-hidden py-4 -my-3 select-none"
        style={{
          width: `${viewportWidth}px`,
          maskImage: edgeMask,
          WebkitMaskImage: edgeMask,
        }}
      >
        <div
          className="flex items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{
            gap: `${gap}px`,
            paddingLeft: `${padX}px`,
            paddingRight: `${padX}px`,
            transform: `translate3d(-${translateX}px, 0, 0)`,
          }}
        >
          {days.map((day, idx) => {
            const isActive = idx === activeIndex;
            const isVisible =
              idx >= startIndex && idx < startIndex + visibleCount;

            const toneClass =
              variant === "surface"
                ? isActive
                  ? "bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_16px_rgba(200,245,66,0.28)]"
                  : "border border-white/[0.08] bg-[#151815] text-[#9CA39B] hover:border-white/20 hover:text-white"
                : isActive
                ? "bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_14px_rgba(200,245,66,0.25)]"
                : "border border-white/15 bg-[#0A0C0A]/75 text-[#D0D5CE] backdrop-blur-md hover:border-white/30 hover:text-white";

            return (
              <button
                key={day.id}
                type="button"
                onClick={() => onSelectDay(day.id)}
                tabIndex={isVisible ? 0 : -1}
                aria-hidden={!isVisible}
                aria-pressed={isActive}
                style={{ width: `${pillWidth}px` }}
                className={`h-10 shrink-0 rounded-full text-xs font-extrabold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isVisible
                    ? "opacity-100 scale-100 active:scale-95"
                    : "pointer-events-none opacity-0 scale-75"
                } ${toneClass}`}
              >
                Día {day.dayNumber}
              </button>
            );
          })}
        </div>
      </div>

      {showDots && days.length > 1 && (
        <div
          aria-hidden="true"
          className="mt-1 flex items-center justify-center gap-1.5"
        >
          {days.map((day, idx) => (
            <span
              key={day.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex ? "w-4 bg-[#C8F542]" : "w-1.5 bg-white/25"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
