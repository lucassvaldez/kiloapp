"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { RoutineDay } from "@/types";

interface DayCardCarouselProps {
  days: RoutineDay[];
  activeDayId?: string;
  onSelectDay: (dayId: string) => void;
  renderCard: (
    day: RoutineDay,
    isActive: boolean,
    index: number
  ) => React.ReactNode;
}

/**
 * Carrusel horizontal con scroll-snap que centra la tarjeta del día activo,
 * deja asomar cortadas las tarjetas vecinas y escala/aclara en tiempo real (GPU)
 * a medida que el usuario desliza, actualizando el estado solo al frenar.
 */
export function DayCardCarousel({
  days,
  activeDayId,
  onSelectDay,
  renderCard,
}: DayCardCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hasInitializedRef = useRef(false);
  const programmaticUntilRef = useRef(0);
  const scrollEndTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const daysRef = useRef(days);
  const activeDayIdRef = useRef(activeDayId);
  const onSelectDayRef = useRef(onSelectDay);

  useEffect(() => {
    daysRef.current = days;
    activeDayIdRef.current = activeDayId;
    onSelectDayRef.current = onSelectDay;
  }, [days, activeDayId, onSelectDay]);

  const applyScrollVisuals = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const viewportCenter = scroller.scrollLeft + scroller.clientWidth / 2;
    for (const day of daysRef.current) {
      const el = itemRefs.current[day.id];
      if (!el) continue;
      const cardCenter = el.offsetLeft + el.clientWidth / 2;
      const step = Math.max(1, el.clientWidth + 10);
      const progress = Math.min(
        1,
        Math.abs(cardCenter - viewportCenter) / step
      );
      const scale = 1 - progress * 0.06;
      const opacity = 1 - progress * 0.38;
      el.style.transform = `scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(3);
    }
  }, []);

  const scheduleVisualUpdate = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      applyScrollVisuals();
    });
  }, [applyScrollVisuals]);

  useEffect(() => {
    if (days.length <= 1 || !activeDayId) return;
    const scroller = scrollerRef.current;
    const cardEl = itemRefs.current[activeDayId];
    if (!scroller || !cardEl) return;

    const targetLeft =
      cardEl.offsetLeft - (scroller.clientWidth - cardEl.clientWidth) / 2;

    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      scroller.scrollTo({ left: targetLeft, behavior: "instant" });
      applyScrollVisuals();
      return;
    }

    programmaticUntilRef.current = Date.now() + 450;
    scroller.scrollTo({ left: targetLeft, behavior: "smooth" });
  }, [activeDayId, days.length, applyScrollVisuals]);

  useEffect(() => {
    window.addEventListener("resize", scheduleVisualUpdate);
    return () => {
      window.removeEventListener("resize", scheduleVisualUpdate);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
      if (scrollEndTimerRef.current !== null) {
        window.clearTimeout(scrollEndTimerRef.current);
      }
    };
  }, [scheduleVisualUpdate]);

  if (days.length === 0) return null;

  if (days.length === 1) {
    return <div>{renderCard(days[0], true, 0)}</div>;
  }

  const handleManualTouchStart = () => {
    programmaticUntilRef.current = 0;
  };

  const handleScroll = () => {
    scheduleVisualUpdate();

    if (Date.now() < programmaticUntilRef.current) return;
    if (scrollEndTimerRef.current !== null) {
      window.clearTimeout(scrollEndTimerRef.current);
    }

    scrollEndTimerRef.current = window.setTimeout(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;

      const viewportCenter = scroller.scrollLeft + scroller.clientWidth / 2;
      let closestId: string | null = null;
      let closestDist = Infinity;

      for (const day of daysRef.current) {
        const el = itemRefs.current[day.id];
        if (!el) continue;
        const cardCenter = el.offsetLeft + el.clientWidth / 2;
        const dist = Math.abs(cardCenter - viewportCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = day.id;
        }
      }

      if (closestId && closestId !== activeDayIdRef.current) {
        onSelectDayRef.current(closestId);
      }
    }, 90);
  };

  return (
    <div
      ref={scrollerRef}
      onTouchStart={handleManualTouchStart}
      onPointerDown={handleManualTouchStart}
      onScroll={handleScroll}
      className="no-scrollbar -mx-4 flex snap-x snap-mandatory items-stretch gap-2.5 overflow-x-auto px-[28px] py-1"
    >
      {days.map((day, idx) => {
        const isActive = day.id === activeDayId;
        return (
          <div
            key={day.id}
            ref={(el) => {
              itemRefs.current[day.id] = el;
            }}
            className="relative w-full shrink-0 snap-center will-change-[transform,opacity]"
          >
            <div className={isActive ? "" : "pointer-events-none"}>
              {renderCard(day, isActive, idx)}
            </div>
            {!isActive && (
              <button
                type="button"
                onClick={() => onSelectDay(day.id)}
                aria-label={`Ver ${day.name}`}
                className="absolute inset-0 z-20 cursor-pointer rounded-[28px] bg-transparent"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
