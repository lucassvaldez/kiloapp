"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import { Check, Flame } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { getStudentWeeklyStreak } from "@/lib/workoutStats";

const emptySubscribe = () => () => {};
let cachedTodayIso: string | null = null;

function getClientTodayIso(): string {
  if (!cachedTodayIso) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    cachedTodayIso = `${y}-${m}-${d}`;
  }
  return cachedTodayIso;
}

function getServerTodayIso(): string {
  return "2026-12-16";
}

export function StudentStreakCard() {
  const { activeStudent, workoutSessions } = useApp();
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    getClientTodayIso,
    getServerTodayIso
  );

  const streak = useMemo(
    () =>
      activeStudent
        ? getStudentWeeklyStreak(workoutSessions, activeStudent.id, todayIso)
        : { streakDays: 0, weekDays: [] },
    [workoutSessions, activeStudent, todayIso]
  );

  return (
    <section
      aria-label="Racha semanal de entrenamiento"
      className="rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-lg"
    >
      <div className="flex items-center gap-4">
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#C8F542]/10 ${
            streak.streakDays > 0 ? "animate-kilo-glow" : ""
          }`}
        >
          <Flame className="h-9 w-9 fill-[#C8F542] text-[#C8F542] drop-shadow-[0_0_12px_rgba(200,245,66,0.4)]" />
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#ACB7B4]">
            Racha Actual
          </p>
          <p className="tabular-nums text-3xl font-extrabold leading-tight tracking-tight text-[#C8F542]">
            {streak.streakDays} {streak.streakDays === 1 ? "Día" : "Días"}
          </p>
        </div>
      </div>

      {/* Días de la semana en español: L, M, X, J, V, S, D */}
      <div className="mt-5 grid grid-cols-7 gap-2 text-center">
        {streak.weekDays.map((day, idx) => (
          <div
            key={day.isoDate}
            className="flex flex-col items-center gap-2"
          >
            <span
              className={`text-xs font-bold ${
                day.isToday
                  ? "text-[#C8F542]"
                  : day.completed
                  ? "text-white"
                  : "text-[#85928E]"
              }`}
            >
              {day.letter}
            </span>

            {day.completed ? (
              <span
                style={{ animationDelay: `${idx * 45}ms` }}
                className="animate-kilo-pop flex h-7 w-7 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_0_12px_rgba(200,245,66,0.3)]"
              >
                <Check className="h-4 w-4 stroke-[3]" />
              </span>
            ) : (
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  day.isToday
                    ? "border border-[#C8F542]/50 bg-[#202420]"
                    : "bg-[#202420]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    day.isToday ? "bg-[#C8F542]" : "bg-[#3A4039]"
                  }`}
                />
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
