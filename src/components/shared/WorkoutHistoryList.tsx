"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  calculateSessionVolume,
  countCompletedSets,
  formatDateShort,
} from "@/lib/workoutStats";
import { Exercise, WorkoutSession } from "@/types";

interface WorkoutHistoryListProps {
  sessions: WorkoutSession[];
  exercises: Exercise[];
  compact?: boolean;
}

function getDateBadgeParts(isoDate: string): { day: string; month: string } {
  const formatted = formatDateShort(isoDate); // ej: "15 dic"
  const [day, month] = formatted.split(" ");
  return {
    day: day ?? isoDate,
    month: (month ?? "").toUpperCase(),
  };
}

export function WorkoutHistoryList({
  sessions,
  exercises,
  compact = false,
}: WorkoutHistoryListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (sessions.length === 0) {
    return (
      <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-6 text-center text-xs text-[#9CA39B]">
        Todavía no hay sesiones registradas.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const isExpanded = Boolean(expandedIds[session.id]);
        const vol = calculateSessionVolume(session);
        const completedSets = countCompletedSets(session);
        const dateParts = getDateBadgeParts(session.date);

        return (
          <article
            key={session.id}
            className={`overflow-hidden rounded-[24px] border border-white/[0.08] transition-colors ${
              compact ? "bg-[#0F120F]" : "bg-[#151815]"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleExpand(session.id)}
              className="w-full p-4 text-left transition-colors hover:bg-[#1D211D]/45"
            >
              {/* Nivel 1: Fecha tipo calendario + Título protagonista + Chevron */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#C8F542]/25 bg-[#C8F542]/12">
                    <span className="tabular-nums text-base font-extrabold leading-none text-[#C8F542]">
                      {dateParts.day}
                    </span>
                    <span className="mt-0.5 text-[10px] font-bold tracking-wider text-[#C8F542]/90">
                      {dateParts.month}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold leading-snug text-white sm:text-base">
                      {session.routineDayName}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#9CA39B]">
                      {session.exercises.length}{" "}
                      {session.exercises.length === 1
                        ? "ejercicio completado"
                        : "ejercicios completados"}
                    </p>
                  </div>
                </div>

                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] transition-colors ${
                    isExpanded
                      ? "border-[#C8F542]/50 bg-[#C8F542]/15 text-[#C8F542]"
                      : "bg-[#0A0C0A] text-[#9CA39B]"
                  }`}
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </span>
              </div>

              {/* Nivel 2: Franja estructurada de 3 métricas */}
              <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-2 py-2 text-center">
                <div className="px-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                    Duración
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs font-bold text-white sm:text-sm">
                    {session.durationMinutes} min
                  </p>
                </div>

                <div className="px-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                    Series
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs font-bold text-white sm:text-sm">
                    {completedSets}
                  </p>
                </div>

                <div className="px-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                    Volumen
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs font-extrabold text-[#C8F542] sm:text-sm">
                    {vol.toLocaleString("es-AR")} kg
                  </p>
                </div>
              </div>
            </button>

            {/* Nivel 3: Detalle expandido con tabla alineada de series */}
            {isExpanded && (
              <div className="space-y-3 border-t border-white/[0.08] bg-[#0A0C0A] p-4">
                {session.notes && (
                  <div className="rounded-r-xl border-l-2 border-[#C8F542]/70 bg-[#151815] px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                      Nota de sesión
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#D0D5CE]">
                      {session.notes}
                    </p>
                  </div>
                )}

                <div className="space-y-2.5">
                  {session.exercises.map((logged) => {
                    const meta = exerciseMap.get(logged.exerciseId);
                    const completedList = logged.sets.filter(
                      (s) => s.completed
                    );
                    const maxWeight = completedList.length
                      ? Math.max(...completedList.map((s) => s.weightKg))
                      : 0;

                    return (
                      <div
                        key={logged.exerciseId}
                        className="rounded-2xl border border-white/[0.07] bg-[#151815] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-white">
                              {meta?.name ?? "Ejercicio"}
                            </h3>
                            {meta?.muscleGroup && (
                              <p className="text-[11px] text-[#9CA39B]">
                                {meta.muscleGroup}
                              </p>
                            )}
                          </div>

                          <span className="tabular-nums shrink-0 rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
                            {maxWeight > 0
                              ? `Máx: ${maxWeight} kg`
                              : "Peso corporal"}
                          </span>
                        </div>

                        {/* Tabla alineada de series */}
                        <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.06] bg-[#0A0C0A]">
                          <div className="grid grid-cols-4 border-b border-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                            <span>Serie</span>
                            <span className="text-right">Carga</span>
                            <span className="text-right">Reps</span>
                            <span className="text-right">Vol.</span>
                          </div>
                          <div className="divide-y divide-white/[0.05]">
                            {logged.sets.map((s) => {
                              const isTopSet =
                                maxWeight > 0 && s.weightKg === maxWeight;
                              const setVol = Math.round(s.weightKg * s.reps);
                              return (
                                <div
                                  key={s.setNumber}
                                  className={`tabular-nums grid grid-cols-4 items-center px-3 py-1.5 text-xs ${
                                    s.completed
                                      ? "text-[#F7F9F5]"
                                      : "text-[#697068] line-through"
                                  }`}
                                >
                                  <span className="font-bold text-[#9CA39B]">
                                    #{s.setNumber}
                                  </span>
                                  <span
                                    className={`text-right font-bold ${
                                      isTopSet ? "text-[#C8F542]" : "text-white"
                                    }`}
                                  >
                                    {s.weightKg > 0
                                      ? `${s.weightKg} kg`
                                      : "Corp."}
                                  </span>
                                  <span className="text-right font-semibold">
                                    × {s.reps}
                                  </span>
                                  <span className="text-right text-[#9CA39B]">
                                    {setVol > 0 ? `${setVol} kg` : "—"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
