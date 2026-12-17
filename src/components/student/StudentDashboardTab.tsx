"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronRight,
  Dumbbell,
  History,
  Play,
  Trophy,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  TargetMusclesCard,
  summarizeTargetMuscles,
} from "@/components/shared/MuscleGroupGraphic";
import { PortalHeader } from "@/components/shared/PortalHeader";
import { DayCardCarousel } from "@/components/student/DayCardCarousel";
import { DayPillCarousel } from "@/components/student/DayPillCarousel";
import { StudentStreakCard } from "@/components/student/StudentStreakCard";
import { getRoutineDayImage } from "@/lib/routineImages";
import {
  calculateSessionVolume,
  formatDateShort,
  getSortedStudentSessions,
  getStudentPersonalRecords,
  getSuggestedNextDayId,
} from "@/lib/workoutStats";

export type StudentTabKey =
  | "home"
  | "routine"
  | "progress"
  | "history"
  | "profile";

interface StudentDashboardTabProps {
  onNavigateTab: (tab: StudentTabKey) => void;
}

const WEEK_BARS = [
  { day: "L", height: 42, active: false },
  { day: "M", height: 78, active: true },
  { day: "X", height: 34, active: false },
  { day: "J", height: 66, active: true },
  { day: "V", height: 50, active: false },
  { day: "S", height: 92, active: true },
  { day: "D", height: 24, active: false },
];

export function StudentDashboardTab({
  onNavigateTab,
}: StudentDashboardTabProps) {
  const { activeStudent, trainers, routines, workoutSessions, exercises } =
    useApp();

  const studentRoutine = useMemo(
    () => routines.find((r) => r.id === activeStudent?.currentRoutineId),
    [routines, activeStudent]
  );

  const studentTrainer = useMemo(
    () => trainers.find((t) => t.id === activeStudent?.trainerId),
    [trainers, activeStudent]
  );

  const sortedSessions = useMemo(
    () =>
      activeStudent
        ? getSortedStudentSessions(workoutSessions, activeStudent.id)
        : [],
    [workoutSessions, activeStudent]
  );

  const personalRecords = useMemo(
    () =>
      activeStudent
        ? getStudentPersonalRecords(workoutSessions, activeStudent.id, exercises)
        : [],
    [workoutSessions, activeStudent, exercises]
  );

  const suggestedDayId = useMemo(
    () =>
      getSuggestedNextDayId(
        studentRoutine,
        workoutSessions,
        activeStudent?.id ?? ""
      ),
    [studentRoutine, workoutSessions, activeStudent]
  );

  const [manualDayId, setManualDayId] = useState<string | null>(null);

  const selectedDay = useMemo(() => {
    if (!studentRoutine || studentRoutine.days.length === 0) return undefined;
    const targetId = manualDayId ?? suggestedDayId;
    return (
      studentRoutine.days.find((d) => d.id === targetId) ??
      studentRoutine.days[0]
    );
  }, [studentRoutine, manualDayId, suggestedDayId]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const selectedDayMuscles = useMemo(
    () => summarizeTargetMuscles(selectedDay?.exercises ?? [], exerciseMap),
    [selectedDay, exerciseMap]
  );

  const totalVolume = useMemo(
    () =>
      sortedSessions.reduce((acc, s) => acc + calculateSessionVolume(s), 0),
    [sortedSessions]
  );

  const lastSession = sortedSessions[0];
  const firstName = activeStudent?.name.split(" ")[0] ?? "Alumno";
  const weeklyTargetPct = Math.min(
    100,
    Math.round(
      (sortedSessions.length / Math.max(1, (studentRoutine?.days.length ?? 3) * 2)) *
        100
    )
  );

  return (
    <div className="space-y-5">
      <PortalHeader
        initials={activeStudent?.avatarInitials ?? "KA"}
        eyebrow="Buenos días"
        title={`Hola, ${firstName}`}
        primaryBadge={{
          label: studentTrainer?.studioName ?? "KiloApp",
          icon: Dumbbell,
        }}
        accentBadge={activeStudent?.goal || "Entrenamiento General"}
      />

      {/* Tarjeta de Racha Actual (L, M, X, J, V, S, D) */}
      <StudentStreakCard />

      {/* Tarjeta Hero deslizable con vista previa lateral + selector de días debajo */}
      <div className="space-y-3.5">
        {studentRoutine && studentRoutine.days.length > 0 ? (
          <DayCardCarousel
            key={studentRoutine.id}
            days={studentRoutine.days}
            activeDayId={selectedDay?.id}
            onSelectDay={(dayId) => setManualDayId(dayId)}
            renderCard={(day) => (
              <section className="relative h-[255px] overflow-hidden rounded-[28px] border border-white/10 bg-[#1E2424] p-5 shadow-2xl">
                <img
                  src={getRoutineDayImage(day)}
                  alt={day.name}
                  className="absolute inset-0 h-full w-full object-cover object-right opacity-85 transition-opacity duration-300"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#0A0C0A]/95 via-[#18210A]/80 to-[#0A0C0A]/30"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0C0A]/90 via-transparent to-transparent"
                />

                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#C8F542] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0C0A]">
                      {day.id === suggestedDayId
                        ? "Plan de Hoy"
                        : `Día ${day.dayNumber}`}
                    </span>
                    <Link
                      href={`/student/routine?day=${day.id}`}
                      className="tabular-nums inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0A0C0A]/75 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md transition-colors hover:border-[#C8F542] hover:text-[#C8F542]"
                    >
                      {day.exercises.length} ejercicios
                      <ChevronRight className="h-3.5 w-3.5 text-[#C8F542]" />
                    </Link>
                  </div>

                  <div>
                    <Link
                      href={`/student/routine?day=${day.id}`}
                      className="group block"
                    >
                      <h2 className="line-clamp-2 max-w-[85%] text-2xl font-extrabold leading-tight tracking-tight text-white transition-colors group-hover:text-[#C8F542]">
                        {day.name}
                      </h2>
                      <p className="mt-1 line-clamp-1 max-w-[80%] text-xs text-[#D0D5CE]">
                        {day.focus}
                      </p>
                    </Link>

                    <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
                      <Link
                        href={`/student/workout?day=${day.id}`}
                        className="group flex h-12 w-full items-center justify-between rounded-full border border-white/15 bg-[#0A0C0A]/85 pl-4 pr-1.5 text-xs font-bold text-white backdrop-blur-md transition-all hover:border-[#C8F542]/60 active:scale-[0.98] sm:text-sm"
                      >
                        <span className="truncate">Entrenar Hoy</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] transition-transform group-hover:scale-105">
                          <Play className="h-4 w-4 fill-[#0A0C0A]" />
                        </span>
                      </Link>

                      <Link
                        href={`/student/routine?day=${day.id}`}
                        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-[#0A0C0A]/75 px-3 text-xs font-bold text-[#F7F9F5] backdrop-blur-md transition-colors hover:border-[#C8F542]/60 hover:text-[#C8F542] sm:text-sm"
                      >
                        <span className="truncate">Ver rutina</span>
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            )}
          />
        ) : (
          <section className="relative flex h-[255px] items-center justify-center overflow-hidden rounded-[28px] border border-white/10 bg-[#1E2424] p-5 shadow-2xl">
            <p className="text-xs text-[#ACB7B4]">
              Aún no tenés días asignados en tu rutina.
            </p>
          </section>
        )}

        {/* Carrusel de hasta 3 pills centradas debajo de la tarjeta para elegir día */}
        {studentRoutine && studentRoutine.days.length > 0 && (
          <DayPillCarousel
            days={studentRoutine.days}
            activeDayId={selectedDay?.id}
            onSelectDay={(dayId) => setManualDayId(dayId)}
            variant="surface"
            showDots={studentRoutine.days.length > 3}
          />
        )}
      </div>

      {/* Músculos objetivo del día seleccionado */}
      <TargetMusclesCard
        muscles={selectedDayMuscles}
        title="Músculos objetivo"
        actionLabel="Ver detalle de rutina"
        onAction={() => onNavigateTab("routine")}
      />

      {/* Tarjeta Destacada Volt-Lime "Esta Semana" con barras cápsula gruesas */}
      <section className="rounded-[28px] bg-[#C8F542] p-5 text-[#0A0C0A] shadow-[0_12px_32px_rgba(200,245,66,0.18)]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0A0C0A]/70">
            Volumen Acumulado
          </p>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542] shadow-sm">
            <Dumbbell className="h-4 w-4 stroke-[2.4]" />
          </span>
        </div>

        <div className="mt-2 flex items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums text-[34px] font-extrabold leading-none tracking-tight">
                {totalVolume.toLocaleString("es-AR")}
              </span>
              <span className="text-sm font-extrabold">kg</span>
            </div>
            <p className="tabular-nums mt-1.5 text-xs font-semibold text-[#0A0C0A]/75">
              {sortedSessions.length} sesiones · {personalRecords.length} PRs
            </p>
          </div>

          {/* Mini gráfico de barras cápsula gruesas */}
          <div className="flex items-end gap-1.5">
            {WEEK_BARS.map((bar) => (
              <div
                key={bar.day}
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-16 w-3.5 items-end rounded-full bg-[#0A0C0A]/12 p-0.5">
                  <div
                    className={`w-full rounded-full transition-all ${
                      bar.active ? "bg-[#0A0C0A]" : "bg-[#0A0C0A]/30"
                    }`}
                    style={{ height: `${bar.height}%` }}
                  />
                </div>
                <span className="text-[10px] font-extrabold text-[#0A0C0A]/75">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Resumen y Accesos (grid 2x2 de contraste Off-White + Obsidian) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-white">Resumen y Accesos</h3>
          <button
            type="button"
            onClick={() => onNavigateTab("progress")}
            className="text-xs font-semibold text-[#C8F542] hover:underline"
          >
            Ver todo
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Card 1: Mi Rutina */}
          <button
            type="button"
            onClick={() => onNavigateTab("routine")}
            className="flex flex-col justify-between rounded-[26px] border border-white/[0.12] bg-[#1E2424] p-4 text-left text-white shadow-lg transition-colors hover:border-[#C8F542]/45 active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#ACB7B4]">
                Mi Rutina
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#272F2F] text-[#C8F542]">
                <Calendar className="h-4 w-4" />
              </span>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-white">
              {studentRoutine?.days.length ?? 0}{" "}
              <span className="text-xs font-medium text-[#ACB7B4]">días</span>
            </p>
            <svg
              viewBox="0 0 100 24"
              className="mt-2 h-6 w-full"
              aria-hidden="true"
            >
              <path
                d="M2 18 L18 14 L34 19 L52 8 L70 13 L86 5 L98 9"
                fill="none"
                stroke="#C8F542"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Card 2: Progreso & PR */}
          <button
            type="button"
            onClick={() => onNavigateTab("progress")}
            className="flex flex-col justify-between rounded-[26px] border border-white/[0.08] bg-[#161A19] p-4 text-left transition-colors hover:border-[#C8F542]/45 active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#ACB7B4]">
                Progreso y PR
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#222726] text-[#C8F542]">
                <Trophy className="h-4 w-4" />
              </span>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-white">
              {personalRecords.length}{" "}
              <span className="text-xs font-medium text-[#ACB7B4]">PRs</span>
            </p>
            <svg
              viewBox="0 0 100 24"
              className="mt-2 h-6 w-full"
              aria-hidden="true"
            >
              <path
                d="M2 20 L22 17 L40 12 L58 14 L76 6 L98 3"
                fill="none"
                stroke="#C8F542"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Card 3: Historial */}
          <button
            type="button"
            onClick={() => onNavigateTab("history")}
            className="flex flex-col justify-between rounded-[26px] border border-white/[0.08] bg-[#161A19] p-4 text-left transition-colors hover:border-[#C8F542]/45 active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#ACB7B4]">
                Historial
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#222726] text-[#C8F542]">
                <History className="h-4 w-4" />
              </span>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-white">
              {sortedSessions.length}{" "}
              <span className="text-xs font-medium text-[#ACB7B4]">ses.</span>
            </p>
            <p className="mt-2 truncate text-[11px] text-[#ACB7B4]">
              {lastSession
                ? `Última: ${formatDateShort(lastSession.date)}`
                : "Sin registros"}
            </p>
          </button>

          {/* Card 4: Mi Perfil con anillo de progreso */}
          <button
            type="button"
            onClick={() => onNavigateTab("profile")}
            className="flex items-center justify-between rounded-[26px] border border-white/[0.08] bg-[#161A19] p-4 text-left transition-colors hover:border-[#C8F542]/45 active:scale-[0.98]"
          >
            <div>
              <span className="text-xs font-medium text-[#ACB7B4]">
                Constancia
              </span>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                {weeklyTargetPct}%
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C8F542]">
                <User className="h-3 w-3" />
                Mi Perfil
              </span>
            </div>

            <div className="relative h-12 w-12 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#2D3535"
                  strokeWidth="4"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#C8F542"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${(weeklyTargetPct / 100) * 88} 88`}
                />
              </svg>
            </div>
          </button>
        </div>
      </section>

      {/* Actividad Reciente Compacta */}
      {lastSession && (
        <button
          type="button"
          onClick={() => onNavigateTab("history")}
          className="flex w-full items-center justify-between gap-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 text-left transition-colors hover:border-[#C8F542]/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C8F542]/15 text-[#C8F542]">
              <Dumbbell className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">
                {lastSession.routineDayName}
              </p>
              <p className="tabular-nums text-xs text-[#ACB7B4]">
                {formatDateShort(lastSession.date)} ·{" "}
                {calculateSessionVolume(lastSession)} kg ·{" "}
                {lastSession.durationMinutes} min
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#ACB7B4]" />
        </button>
      )}
    </div>
  );
}
