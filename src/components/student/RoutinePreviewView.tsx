"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Layers,
  Play,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { DayPillCarousel } from "@/components/student/DayPillCarousel";
import { getRoutineDayImage } from "@/lib/routineImages";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import {
  formatDateShort,
  formatDurationSeconds,
  getLastExerciseLog,
  getSortedStudentSessions,
  getSuggestedNextDayId,
} from "@/lib/workoutStats";
import { RoutineDay } from "@/types";

interface RoutinePreviewViewProps {
  mode: "standalone" | "tab";
  initialRoutineId?: string;
  initialDayId?: string;
}

function estimateDayDurationMinutes(day: RoutineDay): number {
  const totalSeconds = day.exercises.reduce((acc, item) => {
    const workSeconds = item.sets * 45;
    const restSeconds = Math.max(0, item.sets - 1) * item.restSeconds;
    return acc + workSeconds + restSeconds + 60;
  }, 0);
  return Math.max(15, Math.round(totalSeconds / 60));
}

export function RoutinePreviewView({
  mode,
  initialRoutineId,
  initialDayId,
}: RoutinePreviewViewProps) {
  const { activeStudent, routines, workoutSessions, exercises, isHydrated } =
    useApp();

  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    () => initialRoutineId ?? null
  );
  const [selectedDayId, setSelectedDayId] = useState<string | null>(
    () => initialDayId ?? null
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});

  // Soporte swipe táctil horizontal en la tarjeta hero
  const touchStartXRef = useRef<number | null>(null);

  const assignedRoutineId = activeStudent?.currentRoutineId;

  const selectedRoutine = useMemo(() => {
    if (routines.length === 0) return undefined;
    const targetId = selectedRoutineId ?? assignedRoutineId;
    return routines.find((r) => r.id === targetId) ?? routines[0];
  }, [routines, selectedRoutineId, assignedRoutineId]);

  const suggestedDayId = useMemo(
    () =>
      getSuggestedNextDayId(
        selectedRoutine,
        workoutSessions,
        activeStudent?.id ?? ""
      ),
    [selectedRoutine, workoutSessions, activeStudent]
  );

  const activeDayIndex = useMemo(() => {
    if (!selectedRoutine || selectedRoutine.days.length === 0) return 0;
    if (selectedDayId) {
      const idx = selectedRoutine.days.findIndex((d) => d.id === selectedDayId);
      if (idx !== -1) return idx;
    }
    if (suggestedDayId) {
      const idx = selectedRoutine.days.findIndex(
        (d) => d.id === suggestedDayId
      );
      if (idx !== -1) return idx;
    }
    return 0;
  }, [selectedRoutine, selectedDayId, suggestedDayId]);

  const activeDay = selectedRoutine?.days[activeDayIndex];

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const studentSessions = useMemo(
    () =>
      activeStudent
        ? getSortedStudentSessions(workoutSessions, activeStudent.id)
        : [],
    [workoutSessions, activeStudent]
  );

  const lastTimeForDay = useMemo(() => {
    if (!activeDay) return null;
    const match = studentSessions.find((s) => s.routineDayId === activeDay.id);
    return match ? formatDateShort(match.date) : null;
  }, [studentSessions, activeDay]);

  const dayStats = useMemo(() => {
    if (!activeDay) return { totalSets: 0, estimatedMin: 0 };
    const totalSets = activeDay.exercises.reduce((acc, e) => acc + e.sets, 0);
    return {
      totalSets,
      estimatedMin: estimateDayDurationMinutes(activeDay),
    };
  }, [activeDay]);

  const goToRelativeDay = (delta: -1 | 1) => {
    if (!selectedRoutine || selectedRoutine.days.length <= 1) return;
    const total = selectedRoutine.days.length;
    const nextIdx = (activeDayIndex + delta + total) % total;
    setSelectedDayId(selectedRoutine.days[nextIdx].id);
  };

  const handleSelectRoutine = (routineId: string) => {
    setSelectedRoutineId(routineId);
    const nextRoutine = routines.find((r) => r.id === routineId);
    setSelectedDayId(nextRoutine?.days[0]?.id ?? null);
    setOpenVideoIds({});
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 45) return;
    if (diff < 0) {
      goToRelativeDay(1);
    } else {
      goToRelativeDay(-1);
    }
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-full bg-[#151815]" />
        <div className="h-56 animate-pulse rounded-[28px] bg-[#151815]" />
        <div className="h-32 animate-pulse rounded-[24px] bg-[#151815]" />
      </div>
    );
  }

  if (!selectedRoutine) {
    return (
      <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-6 text-center">
        <Dumbbell className="mx-auto mb-2 h-8 w-8 text-[#C8F542]" />
        <h2 className="text-base font-bold text-white">
          Sin rutinas disponibles
        </h2>
        <p className="mt-1 text-xs text-[#9CA39B]">
          Cuando tu entrenador asigne un plan aparecerá aquí.
        </p>
      </div>
    );
  }

  const startHref = activeDay
    ? `/student/workout?routine=${selectedRoutine.id}&day=${activeDay.id}`
    : "/student/workout";

  return (
    <div
      className={
        mode === "standalone"
          ? "mx-auto min-h-screen max-w-md bg-[#0A0C0A] pb-32 text-[#F7F9F5] sm:border-x sm:border-white/[0.06]"
          : "space-y-4"
      }
    >
      {/* Header superior solo en modo standalone */}
      {mode === "standalone" && (
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0A0C0A]/95 px-4 py-3 backdrop-blur-xl">
          <Link
            href="/student"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#151815] text-white hover:border-[#C8F542]/50"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0 flex-1 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
              Vista Previa de Rutina
            </p>
            <h1 className="truncate text-sm font-bold text-white">
              {selectedRoutine.name}
            </h1>
          </div>

          <Link
            href={startHref}
            className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-[#C8F542] px-3.5 text-xs font-extrabold text-[#0A0C0A]"
          >
            <Play className="h-3.5 w-3.5 fill-[#0A0C0A]" />
            Iniciar
          </Link>
        </header>
      )}

      <div className={mode === "standalone" ? "space-y-4 px-4 pt-4" : "space-y-4"}>
        {/* Selector deslizable de Rutinas (para elegir qué rutina hacer) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              <Layers className="h-3.5 w-3.5 text-[#C8F542]" />
              Elegir Rutina ({routines.length})
            </span>
            <span className="text-[11px] text-[#697068]">
              Deslizá para cambiar
            </span>
          </div>

          <div className="no-scrollbar -mx-2 -my-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-2 py-2">
            {routines.map((routine) => {
              const isSelected = routine.id === selectedRoutine.id;
              const isAssigned = routine.id === assignedRoutineId;
              return (
                <button
                  key={routine.id}
                  type="button"
                  onClick={() => handleSelectRoutine(routine.id)}
                  className={`flex shrink-0 snap-start items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                    isSelected
                      ? "border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                      : "border-white/[0.08] bg-[#151815] text-[#9CA39B] hover:text-white"
                  }`}
                >
                  <span className="max-w-[190px] truncate">{routine.name}</span>
                  {isAssigned && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                        isSelected
                          ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                          : "bg-[#C8F542]/15 text-[#C8F542]"
                      }`}
                    >
                      Tu plan
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Tarjeta Hero Deslizable entre Días + carrusel de días debajo */}
        {activeDay && (
          <div className="space-y-3.5">
            <section
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative h-[275px] overflow-hidden rounded-[28px] border border-white/10 bg-[#151815] p-5 shadow-2xl select-none"
            >
            <img
              src={getRoutineDayImage(activeDay)}
              alt={activeDay.name}
              className="absolute inset-0 h-full w-full object-cover object-right opacity-75 transition-opacity duration-300"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0C0A] via-[#18210A]/75 to-[#0A0C0A]/45"
            />

            <div className="relative z-10 flex h-full flex-col justify-between">
              {/* Controles superiores + flechas de navegación entre días */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#C8F542] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0C0A]">
                    Día {activeDay.dayNumber} de {selectedRoutine.days.length}
                  </span>
                  {activeDay.id === suggestedDayId && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#C8F542]/40 bg-[#0A0C0A]/75 px-2.5 py-1 text-[10px] font-bold text-[#C8F542] backdrop-blur-md">
                      <Sparkles className="h-3 w-3" />
                      Toca hoy
                    </span>
                  )}
                </div>

                {selectedRoutine.days.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => goToRelativeDay(-1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0A0C0A]/80 text-white backdrop-blur-md transition-colors hover:border-[#C8F542] active:scale-95"
                      aria-label="Día anterior"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => goToRelativeDay(1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0A0C0A]/80 text-white backdrop-blur-md transition-colors hover:border-[#C8F542] active:scale-95"
                      aria-label="Día siguiente"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bloque inferior anclado abajo para mantener fijas métricas y botones */}
              <div className="mt-auto space-y-3">
                {/* Título y Enfoque */}
                <div>
                  <h2 className="line-clamp-2 text-2xl font-extrabold leading-tight tracking-tight text-white">
                    {activeDay.name}
                  </h2>
                  <p className="mt-1 line-clamp-1 text-xs text-[#D0D5CE]">
                    {activeDay.focus}
                  </p>
                </div>

                {/* 4 Métricas estilo referencia 3 (Class Details) */}
                <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-[#0A0C0A]/75 p-3 text-center backdrop-blur-md">
                <div>
                  <p className="tabular-nums text-sm font-extrabold text-white">
                    ~{dayStats.estimatedMin}m
                  </p>
                  <p className="text-[10px] text-[#9CA39B]">Duración</p>
                </div>
                <div>
                  <p className="tabular-nums text-sm font-extrabold text-[#C8F542]">
                    {activeDay.exercises.length}
                  </p>
                  <p className="text-[10px] text-[#9CA39B]">Ejerc.</p>
                </div>
                <div>
                  <p className="tabular-nums text-sm font-extrabold text-white">
                    {dayStats.totalSets}
                  </p>
                  <p className="text-[10px] text-[#9CA39B]">Series</p>
                </div>
                <div>
                  <p className="truncate text-sm font-extrabold text-white">
                    {lastTimeForDay ?? "Nuevo"}
                  </p>
                  <p className="text-[10px] text-[#9CA39B]">Última vez</p>
                </div>
              </div>
              </div>
            </div>
            </section>

            {/* Carrusel de 3 días + dots debajo de la tarjeta */}
            {selectedRoutine.days.length > 1 && (
              <DayPillCarousel
                days={selectedRoutine.days}
                activeDayId={activeDay.id}
                onSelectDay={(dayId) => setSelectedDayId(dayId)}
                variant="surface"
                showDots
              />
            )}
          </div>
        )}

        {/* Listado de Ejercicios: Qué hay para hacer hoy */}
        {activeDay && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Flame className="h-4 w-4 text-[#C8F542]" />
                Qué hay para hacer hoy
              </h3>
              <span className="tabular-nums text-xs text-[#9CA39B]">
                {activeDay.exercises.length} ejercicios
              </span>
            </div>

            {activeDay.exercises.length === 0 ? (
              <div className="rounded-[22px] border border-white/[0.08] bg-[#151815] p-6 text-center text-xs text-[#9CA39B]">
                Este día todavía no tiene ejercicios asignados.
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeDay.exercises.map((item, idx) => {
                  const ex = exerciseMap.get(item.exerciseId);
                  const isVideoOpen = Boolean(openVideoIds[item.id]);
                  const embedUrl = ex ? getYouTubeEmbedUrl(ex.youtubeUrl) : null;
                  const prevLog = activeStudent
                    ? getLastExerciseLog(
                        workoutSessions,
                        activeStudent.id,
                        item.exerciseId
                      )
                    : null;
                  const prevBestSet = prevLog?.sets[0];

                  return (
                    <article
                      key={item.id}
                      className="rounded-[22px] border border-white/[0.08] bg-[#151815] p-4"
                    >
                      {/* Nivel 1: Identidad del ejercicio + Botón Video */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="tabular-nums mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-[#C8F542]/15 text-xs font-extrabold text-[#C8F542]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <h4 className="text-base font-extrabold leading-snug text-white">
                              {ex?.name ?? "Ejercicio"}
                            </h4>
                            <p className="mt-0.5 truncate text-xs text-[#9CA39B]">
                              {ex?.muscleGroup ?? "General"}
                              {ex?.equipment ? ` · ${ex.equipment}` : ""}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenVideoIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                            isVideoOpen
                              ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                              : "border-white/[0.08] bg-[#0A0C0A] text-[#F7F9F5] hover:bg-[#1D211D]"
                          }`}
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-[#C8F542]" />
                          {isVideoOpen ? "Cerrar" : "Video"}
                        </button>
                      </div>

                      {/* Nivel 2: Franja estructurada de 3 métricas */}
                      <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-2 py-2.5 text-center">
                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                            Objetivo
                          </p>
                          <p className="tabular-nums mt-0.5 text-sm font-extrabold text-white">
                            {item.sets} × {item.repRange}
                          </p>
                        </div>

                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                            Descanso
                          </p>
                          <p className="tabular-nums mt-0.5 text-sm font-bold text-[#F7F9F5]">
                            {formatDurationSeconds(item.restSeconds)}
                          </p>
                        </div>

                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                            Última vez
                          </p>
                          <p className="tabular-nums mt-0.5 truncate text-sm font-extrabold text-[#C8F542]">
                            {prevBestSet
                              ? prevBestSet.weightKg > 0
                                ? `${prevBestSet.weightKg}kg × ${prevBestSet.reps}`
                                : `Corp. × ${prevBestSet.reps}`
                              : "—"}
                          </p>
                        </div>
                      </div>

                      {/* Nivel 3: Nota del entrenador */}
                      {(item.notes || ex?.notes) && (
                        <div className="mt-3 rounded-r-xl border-l-2 border-[#C8F542]/70 bg-[#0A0C0A]/65 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                            Nota del coach
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#D0D5CE]">
                            {item.notes ?? ex?.notes}
                          </p>
                        </div>
                      )}

                      {isVideoOpen && embedUrl && (
                        <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
                          <iframe
                            src={embedUrl}
                            title={ex?.name ?? "Video ejercicio"}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CTA Inline en modo Tab */}
        {mode === "tab" && activeDay && (
          <Link
            href={startHref}
            className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.24)] transition-all hover:bg-[#B7E632]"
          >
            <span>Empezar Día {activeDay.dayNumber}</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        )}
      </div>

      {/* CTA Sticky Inferior en modo Standalone */}
      {mode === "standalone" && activeDay && (
        <footer className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-white/[0.08] bg-[#0A0C0A]/95 px-4 py-3 backdrop-blur-xl">
          <Link
            href={startHref}
            className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-base font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.28)] transition-all hover:bg-[#B7E632] active:scale-[0.99]"
          >
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Empezar Día {activeDay.dayNumber}
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-5 w-5" />
            </span>
          </Link>
        </footer>
      )}
    </div>
  );
}
