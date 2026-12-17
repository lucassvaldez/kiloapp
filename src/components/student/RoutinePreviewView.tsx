"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  MuscleGroupGraphic,
  TargetMusclesCard,
  summarizeTargetMuscles,
} from "@/components/shared/MuscleGroupGraphic";
import { DayCardCarousel } from "@/components/student/DayCardCarousel";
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

function formatStudentRoutineName(
  routineName: string,
  studentName?: string
): string {
  const trimmed = routineName.trim();
  if (!studentName) return trimmed;
  const fullName = studentName.trim();
  const firstName = fullName.split(/\s+/)[0] ?? "";
  for (const candidate of [fullName, firstName]) {
    if (!candidate) continue;
    const suffix = `· ${candidate}`.toLowerCase();
    if (trimmed.toLowerCase().endsWith(suffix)) {
      const cleaned = trimmed.slice(0, trimmed.length - suffix.length).trim();
      return cleaned || trimmed;
    }
  }
  return trimmed;
}

export function RoutinePreviewView({
  mode,
  initialRoutineId,
  initialDayId,
}: RoutinePreviewViewProps) {
  const { activeStudent, routines, workoutSessions, exercises, isHydrated } =
    useApp();

  const [selectedDayId, setSelectedDayId] = useState<string | null>(
    () => initialDayId ?? null
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});

  const selectedRoutine = useMemo(() => {
    if (!activeStudent) return undefined;
    if (initialRoutineId) {
      const explicit = routines.find(
        (r) =>
          r.id === initialRoutineId &&
          (r.studentId === activeStudent.id ||
            r.id === activeStudent.currentRoutineId)
      );
      if (explicit) return explicit;
    }
    return (
      routines.find((r) => r.id === activeStudent.currentRoutineId) ??
      routines.find((r) => r.studentId === activeStudent.id)
    );
  }, [routines, activeStudent, initialRoutineId]);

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

  const activeDayMuscles = useMemo(
    () => summarizeTargetMuscles(activeDay?.exercises ?? [], exerciseMap),
    [activeDay, exerciseMap]
  );

  const studentSessions = useMemo(
    () =>
      activeStudent
        ? getSortedStudentSessions(workoutSessions, activeStudent.id)
        : [],
    [workoutSessions, activeStudent]
  );

  const lastTimeByDayId = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of studentSessions) {
      if (!map.has(s.routineDayId)) {
        map.set(s.routineDayId, formatDateShort(s.date));
      }
    }
    return map;
  }, [studentSessions]);

  const goToRelativeDay = (delta: -1 | 1) => {
    if (!selectedRoutine || selectedRoutine.days.length <= 1) return;
    const total = selectedRoutine.days.length;
    const nextIdx = (activeDayIndex + delta + total) % total;
    setSelectedDayId(selectedRoutine.days[nextIdx].id);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-full bg-[#1E2424]" />
        <div className="h-56 animate-pulse rounded-[28px] bg-[#1E2424]" />
        <div className="h-32 animate-pulse rounded-[24px] bg-[#1E2424]" />
      </div>
    );
  }

  if (!selectedRoutine) {
    return (
      <div className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-6 text-center">
        <Dumbbell className="mx-auto mb-2 h-8 w-8 text-[#C8F542]" />
        <h2 className="text-base font-bold text-white">
          Sin rutinas disponibles
        </h2>
        <p className="mt-1 text-xs text-[#ACB7B4]">
          Cuando tu entrenador asigne un plan aparecerá aquí.
        </p>
      </div>
    );
  }

  const displayRoutineName = formatStudentRoutineName(
    selectedRoutine.name,
    activeStudent?.name
  );

  const startHref = activeDay
    ? `/student/workout?routine=${selectedRoutine.id}&day=${activeDay.id}`
    : "/student/workout";

  return (
    <div
      className={
        mode === "standalone"
          ? "mx-auto flex min-h-screen max-w-md flex-col bg-[#1E2424] text-[#F7F9F5] sm:border-x sm:border-white/[0.08]"
          : "space-y-4"
      }
    >
      {/* Header superior solo en modo standalone */}
      {mode === "standalone" && (
        <header className="sticky top-0 z-30 grid h-[88px] grid-cols-[44px_1fr_44px] items-center gap-2 bg-[#1E2424]/95 px-4 backdrop-blur-xl">
          <Link
            href="/student"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#272F2F] text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <div className="min-w-0 text-center">
            <span className="inline-block rounded-full bg-[#C8F542] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0C0A]">
              Vista Previa de Rutina
            </span>
            <h1 className="mt-0.5 truncate text-sm font-extrabold text-white">
              {displayRoutineName}
            </h1>
          </div>

          <div aria-hidden="true" className="h-11 w-11 shrink-0" />
        </header>
      )}

      <div
        className={
          mode === "standalone"
            ? "flex-1 space-y-4 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-32 pt-5 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)]"
            : "space-y-4"
        }
      >
        {/* Tarjeta Hero Deslizable entre Días + carrusel de días debajo */}
        {activeDay && (
          <div className="space-y-3.5">
            <DayCardCarousel
              key={selectedRoutine.id}
              days={selectedRoutine.days}
              activeDayId={activeDay.id}
              onSelectDay={(dayId) => setSelectedDayId(dayId)}
              renderCard={(day) => {
                const totalSets = day.exercises.reduce(
                  (acc, e) => acc + e.sets,
                  0
                );
                const estimatedMin = estimateDayDurationMinutes(day);
                const lastTime = lastTimeByDayId.get(day.id) ?? null;

                return (
                  <section className="relative h-[275px] overflow-hidden rounded-[28px] border border-white/10 bg-[#1E2424] p-5 shadow-2xl select-none">
                    <img
                      src={getRoutineDayImage(day)}
                      alt={day.name}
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
                            Día {day.dayNumber} de {selectedRoutine.days.length}
                          </span>
                          {day.id === suggestedDayId && (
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
                            {day.name}
                          </h2>
                          <p className="mt-1 line-clamp-1 text-xs text-[#D0D5CE]">
                            {day.focus}
                          </p>
                        </div>

                        {/* 4 Métricas estilo referencia 3 (Class Details) */}
                        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-[#0A0C0A]/75 p-3 text-center backdrop-blur-md">
                          <div>
                            <p className="tabular-nums text-sm font-extrabold text-white">
                              ~{estimatedMin}m
                            </p>
                            <p className="text-[10px] text-[#ACB7B4]">
                              Duración
                            </p>
                          </div>
                          <div>
                            <p className="tabular-nums text-sm font-extrabold text-[#C8F542]">
                              {day.exercises.length}
                            </p>
                            <p className="text-[10px] text-[#ACB7B4]">Ejerc.</p>
                          </div>
                          <div>
                            <p className="tabular-nums text-sm font-extrabold text-white">
                              {totalSets}
                            </p>
                            <p className="text-[10px] text-[#ACB7B4]">Series</p>
                          </div>
                          <div>
                            <p className="truncate text-sm font-extrabold text-white">
                              {lastTime ?? "Nuevo"}
                            </p>
                            <p className="text-[10px] text-[#ACB7B4]">
                              Última vez
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                );
              }}
            />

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

        {/* Músculos objetivo del día */}
        {activeDay && (
          <TargetMusclesCard
            muscles={activeDayMuscles}
            title="Músculos objetivo"
          />
        )}

        {/* Listado de Ejercicios: Qué hay para hacer hoy */}
        {activeDay && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Flame className="h-4 w-4 text-[#C8F542]" />
                Qué hay para hacer hoy
              </h3>
              <span className="tabular-nums text-xs text-[#ACB7B4]">
                {activeDay.exercises.length} ejercicios
              </span>
            </div>

            {activeDay.exercises.length === 0 ? (
              <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-6 text-center text-xs text-[#ACB7B4]">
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
                      className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-4"
                    >
                      {/* Nivel 1: Identidad del ejercicio + Botón Video */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative shrink-0">
                            <MuscleGroupGraphic
                              muscleGroup={ex?.muscleGroup ?? "Pecho"}
                              size="sm"
                            />
                            <span className="tabular-nums absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-md border border-[#C8F542]/40 bg-[#0A0C0A] px-1 text-[10px] font-extrabold text-[#C8F542]">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-base font-extrabold leading-snug text-white">
                              {ex?.name ?? "Ejercicio"}
                            </h4>
                            <p className="mt-0.5 truncate text-xs text-[#ACB7B4]">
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
                          aria-label={isVideoOpen ? "Cerrar video" : "Ver video"}
                          title={isVideoOpen ? "Cerrar video" : "Ver video"}
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-95 ${
                            isVideoOpen
                              ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                              : "border-white/[0.12] bg-[#0A0C0A] text-[#C8F542] hover:border-[#C8F542]/50 hover:bg-[#272F2F]"
                          }`}
                        >
                          <PlayCircle className="h-5 w-5" />
                        </button>
                      </div>

                      {/* Nivel 2: Franja estructurada de 3 métricas */}
                      <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-2 py-2.5 text-center">
                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                            Objetivo
                          </p>
                          <p className="tabular-nums mt-0.5 text-sm font-extrabold text-white">
                            {item.sets} × {item.repRange}
                          </p>
                        </div>

                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                            Descanso
                          </p>
                          <p className="tabular-nums mt-0.5 text-sm font-bold text-[#F7F9F5]">
                            {formatDurationSeconds(item.restSeconds)}
                          </p>
                        </div>

                        <div className="px-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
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
                        <div className="mt-3 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                            Nota del coach
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#D0D5CE]">
                            {item.notes ?? ex?.notes}
                          </p>
                        </div>
                      )}

                      {isVideoOpen && embedUrl && (
                        <div className="animate-kilo-slide-down mt-3 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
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
        <footer className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-white/[0.12] bg-[#0A0C0A]/95 px-4 py-3 backdrop-blur-xl">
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
