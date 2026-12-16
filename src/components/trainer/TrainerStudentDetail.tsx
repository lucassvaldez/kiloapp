"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Link2,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { ExerciseChartPicker } from "@/components/shared/ExerciseChartPicker";
import { PersonalRecordsSection } from "@/components/shared/PersonalRecordsSection";
import { StudentRegistrationInfo } from "@/components/shared/StudentRegistrationInfo";
import { WorkoutHistoryList } from "@/components/shared/WorkoutHistoryList";
import {
  ExerciseProgressPoint,
  calculateSessionVolume,
  formatDateShort,
  getExerciseProgressPoints,
  getSortedStudentSessions,
  getStudentPersonalRecords,
} from "@/lib/workoutStats";

interface TrainerStudentDetailProps {
  studentId: string;
  onBack: () => void;
  onEditRoutine: (studentId: string) => void;
}

type MetricKey = "maxWeight" | "estimated1RM";
type KpiModalKey = "sessions" | "volume" | "prs" | "plan";

interface TooltipPayloadItem {
  payload: ExerciseProgressPoint;
}

function CoachProgressTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  metric: MetricKey;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const val = metric === "maxWeight" ? pt.maxWeight : pt.estimated1RM;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0F120F] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-[#9CA39B]">{pt.label}</p>
      <p className="tabular-nums mt-0.5 text-sm font-bold text-[#C8F542]">
        {val} kg{" "}
        <span className="text-[11px] font-normal text-[#F7F9F5]">
          ({metric === "maxWeight" ? `× ${pt.bestReps} reps` : "1RM est."})
        </span>
      </p>
      <p className="tabular-nums mt-0.5 text-[11px] text-[#697068]">
        Volumen: {pt.totalVolume} kg
      </p>
    </div>
  );
}

export function TrainerStudentDetail({
  studentId,
  onBack,
  onEditRoutine,
}: TrainerStudentDetailProps) {
  const {
    students,
    routines,
    workoutSessions,
    exercises,
    toggleStudentStatus,
    isHydrated,
  } = useApp();

  const student = useMemo(
    () => students.find((s) => s.id === studentId),
    [students, studentId]
  );

  const routine = useMemo(
    () => routines.find((r) => r.id === student?.currentRoutineId),
    [routines, student]
  );

  const sessions = useMemo(
    () => getSortedStudentSessions(workoutSessions, studentId),
    [workoutSessions, studentId]
  );

  const personalRecords = useMemo(
    () => getStudentPersonalRecords(workoutSessions, studentId, exercises),
    [workoutSessions, studentId, exercises]
  );

  const trackedExercises = useMemo(() => {
    return exercises
      .map((ex) => ({
        exercise: ex,
        points: getExerciseProgressPoints(workoutSessions, studentId, ex.id),
      }))
      .filter((item) => item.points.length > 0)
      .sort((a, b) => b.points.length - a.points.length);
  }, [exercises, workoutSessions, studentId]);

  const [selectedExId, setSelectedExId] = useState<string | null>(null);
  const [metric, setMetric] = useState<MetricKey>("maxWeight");
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [activeKpiModal, setActiveKpiModal] = useState<KpiModalKey | null>(null);

  const activeTracked = useMemo(() => {
    if (trackedExercises.length === 0) return undefined;
    return (
      trackedExercises.find((t) => t.exercise.id === selectedExId) ??
      trackedExercises[0]
    );
  }, [trackedExercises, selectedExId]);

  const totalVolumeAll = useMemo(
    () => sessions.reduce((acc, s) => acc + calculateSessionVolume(s), 0),
    [sessions]
  );

  const kpiStats = useMemo(() => {
    const sessionVolumes = sessions.map((s) => ({
      session: s,
      volume: calculateSessionVolume(s),
      completedSets: s.exercises.reduce(
        (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
        0
      ),
    }));

    const totalCompletedSets = sessionVolumes.reduce(
      (acc, item) => acc + item.completedSets,
      0
    );
    const totalDuration = sessions.reduce(
      (acc, s) => acc + s.durationMinutes,
      0
    );
    const maxSessionVolume = sessionVolumes.reduce(
      (max, item) => (item.volume > max ? item.volume : max),
      0
    );

    const avgDurationMin =
      sessions.length > 0 ? Math.round(totalDuration / sessions.length) : 0;
    const avgVolumePerSession =
      sessions.length > 0 ? Math.round(totalVolumeAll / sessions.length) : 0;

    return {
      totalCompletedSets,
      avgDurationMin,
      avgVolumePerSession,
      maxSessionVolume,
      sessionVolumes,
    };
  }, [sessions, totalVolumeAll]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const deltaKg = useMemo(() => {
    if (!activeTracked || activeTracked.points.length < 2) return null;
    const pts = activeTracked.points;
    const first =
      metric === "maxWeight" ? pts[0].maxWeight : pts[0].estimated1RM;
    const last =
      metric === "maxWeight"
        ? pts[pts.length - 1].maxWeight
        : pts[pts.length - 1].estimated1RM;
    return Math.round((last - first) * 10) / 10;
  }, [activeTracked, metric]);

  if (!student) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-8 text-center">
        <p className="text-sm text-[#9CA39B]">Alumno no encontrado.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-xl bg-[#C8F542] px-4 py-2 text-xs font-bold text-[#0A0C0A]"
        >
          Volver
        </button>
      </div>
    );
  }

  const handleCopyInvite = () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    const url = `${origin}/?code=${student.inviteCode}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Fila de navegación superior separada */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#151815] px-3.5 py-2 text-xs font-semibold text-[#9CA39B] transition-colors hover:border-[#C8F542]/50 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Mis Alumnos
        </button>

        <button
          type="button"
          onClick={() => toggleStudentStatus(student.id)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
            student.status === "active"
              ? "border-[#C8F542]/35 bg-[#C8F542]/12 text-[#C8F542]"
              : "border-white/[0.08] bg-[#151815] text-[#9CA39B]"
          }`}
          title="Clic para cambiar estado"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              student.status === "active" ? "bg-[#C8F542]" : "bg-[#697068]"
            }`}
          />
          {student.status === "active" ? "Alumno Activo" : "Inactivo"}
        </button>
      </div>

      {/* Tarjeta de Ficha del Alumno con 3 niveles claros */}
      <section className="rounded-[26px] border border-white/[0.08] bg-[#151815] p-5 shadow-lg">
        {/* Nivel 1: Identidad protagonista */}
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-base font-extrabold text-[#0A0C0A]">
            {student.avatarInitials}
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {student.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-[#C8F542]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
                {student.goal || "Entrenamiento General"}
              </span>
              {student.age && (
                <span className="rounded-full border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F9F5]">
                  {student.age} años
                </span>
              )}
              {student.experienceLevel && (
                <span className="rounded-full border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-0.5 text-[11px] font-semibold text-[#9CA39B]">
                  {student.experienceLevel}
                </span>
              )}
              {student.onboardingCompleted === false && (
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  Pendiente de primer ingreso
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Acciones con prioridad clara (Primario vs Secundario) */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onEditRoutine(student.id)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#C8F542] px-5 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.2)] transition-colors hover:bg-[#B7E632]"
          >
            <Dumbbell className="h-4 w-4" />
            Editar Rutina
          </button>

          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-[#0A0C0A] px-4 text-xs font-semibold text-white transition-colors hover:border-[#C8F542]/50"
          >
            {copiedInvite ? (
              <>
                <Check className="h-4 w-4 text-[#C8F542]" />
                ¡Invitación copiada!
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 text-[#C8F542]" />
                Copiar invitación · {student.inviteCode}
              </>
            )}
          </button>
        </div>
      </section>

      {/* Ficha completa con los 7 campos del registro del alumno */}
      <StudentRegistrationInfo
        student={student}
        title="Datos de Registro del Alumno"
      />

      {/* 4 KPIs de Seguimiento interactivos */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            {
              key: "sessions" as KpiModalKey,
              label: "Sesiones",
              value: String(sessions.length),
              sub:
                sessions.length > 0
                  ? `${kpiStats.avgDurationMin} min prom.`
                  : "Sin registros",
              icon: Calendar,
              isAccent: false,
              isPlanTitle: false,
            },
            {
              key: "volume" as KpiModalKey,
              label: "Volumen Total",
              value: `${totalVolumeAll.toLocaleString("es-AR")} kg`,
              sub:
                sessions.length > 0
                  ? `${kpiStats.avgVolumePerSession.toLocaleString("es-AR")} kg / ses.`
                  : "Acumulado",
              icon: Activity,
              isAccent: true,
              isPlanTitle: false,
            },
            {
              key: "prs" as KpiModalKey,
              label: "Récords (PR)",
              value: String(personalRecords.length),
              sub: personalRecords[0]
                ? `Top: ${personalRecords[0].maxWeight} kg`
                : "Sin marcas aún",
              icon: Trophy,
              isAccent: false,
              isPlanTitle: false,
            },
            {
              key: "plan" as KpiModalKey,
              label: "Plan Actual",
              value: routine?.name ?? "Sin rutina",
              sub: routine
                ? `${routine.days.length} días · ${
                    sessions[0]
                      ? `Últ: ${formatDateShort(sessions[0].date)}`
                      : "Nuevo"
                  }`
                : "Asignar plan",
              icon: ClipboardList,
              isAccent: false,
              isPlanTitle: true,
            },
          ] as const
        ).map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveKpiModal(card.key)}
              className="group flex flex-col justify-between rounded-[24px] border border-white/[0.08] bg-[#151815] p-4 text-left transition-all hover:border-[#C8F542]/45 hover:bg-[#191D19] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542]">
                  <Icon className="h-4 w-4" />
                </span>
                <ChevronRight className="h-4 w-4 text-[#697068] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C8F542]" />
              </div>

              <div className="mt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA39B]">
                  {card.label}
                </p>
                <p
                  className={
                    card.isPlanTitle
                      ? "mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-white"
                      : `tabular-nums mt-1 text-2xl font-extrabold leading-none ${
                          card.isAccent ? "text-[#C8F542]" : "text-white"
                        }`
                  }
                >
                  {card.value}
                </p>
              </div>

              <p className="tabular-nums mt-2 truncate text-[11px] font-medium text-[#697068]">
                {card.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Contenido en 2 columnas: Progreso + PRs | Historial */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Gráfico de Progreso de Cargas */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#151815] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <TrendingUp className="h-4 w-4 text-[#C8F542]" />
                Evolución de Cargas
              </div>

              <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0A0C0A] p-0.5">
                <button
                  type="button"
                  onClick={() => setMetric("maxWeight")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    metric === "maxWeight"
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#9CA39B]"
                  }`}
                >
                  Peso Máx
                </button>
                <button
                  type="button"
                  onClick={() => setMetric("estimated1RM")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    metric === "estimated1RM"
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#9CA39B]"
                  }`}
                >
                  1RM Est.
                </button>
              </div>
            </div>

            {trackedExercises.length > 0 && activeTracked ? (
              <>
                <div className="mt-3">
                  <ExerciseChartPicker
                    options={trackedExercises}
                    selectedExerciseId={activeTracked.exercise.id}
                    onSelect={setSelectedExId}
                  />
                </div>

                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="tabular-nums text-2xl font-bold text-white">
                    {metric === "maxWeight"
                      ? `${
                          activeTracked.points[activeTracked.points.length - 1]
                            .maxWeight
                        } kg`
                      : `${
                          activeTracked.points[activeTracked.points.length - 1]
                            .estimated1RM
                        } kg`}
                  </span>
                  {deltaKg !== null && (
                    <span
                      className={`tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        deltaKg >= 0
                          ? "bg-[#C8F542]/15 text-[#C8F542]"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      {deltaKg >= 0 ? `+${deltaKg}` : deltaKg} kg desde el
                      inicio
                    </span>
                  )}
                </div>

                <div className="mt-4 h-64 w-full">
                  {isHydrated ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={activeTracked.points}
                        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.06)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          stroke="#697068"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#697068"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          domain={["dataMin - 5", "dataMax + 5"]}
                        />
                        <Tooltip
                          content={<CoachProgressTooltip metric={metric} />}
                        />
                        <Line
                          type="monotone"
                          dataKey={metric}
                          stroke="#C8F542"
                          strokeWidth={3}
                          dot={{
                            r: 4,
                            fill: "#C8F542",
                            stroke: "#0A0C0A",
                            strokeWidth: 2,
                          }}
                          activeDot={{
                            r: 6,
                            fill: "#C8F542",
                            stroke: "#F7F9F5",
                            strokeWidth: 2,
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full animate-pulse rounded-xl bg-[#0F120F]" />
                  )}
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0F120F] p-8 text-center text-xs text-[#9CA39B]">
                Este alumno aún no registró sesiones para graficar evolución.
              </div>
            )}
          </section>

          {/* Tarjetas de Récords Personales */}
          <PersonalRecordsSection
            records={personalRecords}
            activeExerciseId={activeTracked?.exercise.id}
            onSelectExercise={setSelectedExId}
          />
        </div>

        {/* Columna derecha: Historial de sesiones del alumno */}
        <section className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Calendar className="h-4 w-4 text-[#C8F542]" />
              Historial de Entrenamientos
            </h2>
            <span className="tabular-nums rounded-full border border-white/[0.08] bg-[#0A0C0A] px-3 py-1 text-[11px] font-semibold text-[#9CA39B]">
              {sessions.length} sesiones
            </span>
          </div>

          <WorkoutHistoryList
            sessions={sessions}
            exercises={exercises}
            compact
          />
        </section>
      </div>

      {/* Modal con información ampliada de cada KPI */}
      {activeKpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-white/[0.08] bg-[#151815] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                  {student.name}
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-white">
                  {activeKpiModal === "sessions" && "Detalle de Sesiones"}
                  {activeKpiModal === "volume" && "Desglose de Volumen"}
                  {activeKpiModal === "prs" && "Récords Personales (PR)"}
                  {activeKpiModal === "plan" && "Detalle del Plan Actual"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveKpiModal(null)}
                aria-label="Cerrar modal"
                className="rounded-full p-1.5 text-[#9CA39B] hover:bg-[#1D211D] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {activeKpiModal === "sessions" && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Total
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                        {sessions.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Prom. min
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-[#C8F542]">
                        {kpiStats.avgDurationMin}m
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Series
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                        {kpiStats.totalCompletedSets}
                      </p>
                    </div>
                  </div>

                  {kpiStats.sessionVolumes.length === 0 ? (
                    <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#9CA39B]">
                      Este alumno todavía no completó sesiones.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {kpiStats.sessionVolumes.map(
                        ({ session, volume, completedSets }) => (
                          <div
                            key={session.id}
                            className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#C8F542]">
                                {formatDateShort(session.date)}
                              </span>
                              <span className="tabular-nums text-xs font-semibold text-[#9CA39B]">
                                {session.durationMinutes} min · {completedSets}{" "}
                                series
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-white">
                              {session.routineDayName}
                            </p>
                            <p className="tabular-nums mt-1 text-xs font-semibold text-[#D0D5CE]">
                              Volumen: {volume.toLocaleString("es-AR")} kg
                            </p>
                            {session.notes && (
                              <p className="mt-2 border-t border-white/[0.06] pt-2 text-[11px] italic text-[#9CA39B]">
                                &ldquo;{session.notes}&rdquo;
                              </p>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )}
                </>
              )}

              {activeKpiModal === "volume" && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Acumulado
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-[#C8F542]">
                        {totalVolumeAll.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Prom / ses.
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-white">
                        {kpiStats.avgVolumePerSession.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#697068]">
                        Máx sesión
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-white">
                        {kpiStats.maxSessionVolume.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                  </div>

                  {kpiStats.sessionVolumes.length === 0 ? (
                    <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#9CA39B]">
                      Sin registros de volumen todavía.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {kpiStats.sessionVolumes.map(({ session, volume }) => {
                        const pct =
                          kpiStats.maxSessionVolume > 0
                            ? Math.round(
                                (volume / kpiStats.maxSessionVolume) * 100
                              )
                            : 0;
                        return (
                          <div
                            key={session.id}
                            className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-bold text-white">
                                {formatDateShort(session.date)} ·{" "}
                                {session.routineDayName}
                              </span>
                              <span className="tabular-nums shrink-0 font-extrabold text-[#C8F542]">
                                {volume.toLocaleString("es-AR")} kg
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#151815]">
                              <div
                                className="h-full rounded-full bg-[#C8F542]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {activeKpiModal === "prs" &&
                (personalRecords.length === 0 ? (
                  <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#9CA39B]">
                    Sin récords personales registrados aún.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {personalRecords.map((pr) => (
                      <div
                        key={pr.exerciseId}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                            {pr.muscleGroup} · {formatDateShort(pr.date)}
                          </span>
                          <p className="truncate text-sm font-bold text-white">
                            {pr.exerciseName}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-sm font-extrabold text-[#C8F542]">
                            {pr.maxWeight} kg × {pr.repsAtMax}
                          </p>
                          <p className="tabular-nums text-[11px] text-[#9CA39B]">
                            1RM est: {pr.estimated1RM} kg
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}

              {activeKpiModal === "plan" &&
                (routine ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-[#C8F542]/25 bg-[#0A0C0A] p-3.5">
                      <p className="text-sm font-extrabold text-white">
                        {routine.name}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9CA39B]">
                        {routine.description}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {routine.days.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-extrabold text-[#C8F542]">
                              {d.name}
                            </p>
                            <span className="tabular-nums text-[11px] font-semibold text-[#697068]">
                              {d.exercises.length} ejercicios
                            </span>
                          </div>
                          {d.exercises.length > 0 ? (
                            <ul className="mt-2 space-y-1 border-t border-white/[0.06] pt-2">
                              {d.exercises.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="truncate text-[#F7F9F5]">
                                    {exerciseMap.get(item.exerciseId)?.name ??
                                      "Ejercicio"}
                                  </span>
                                  <span className="tabular-nums shrink-0 font-semibold text-[#9CA39B]">
                                    {item.sets} × {item.repRange}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1.5 text-[11px] text-[#697068]">
                              Sin ejercicios cargados aún.
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveKpiModal(null);
                        onEditRoutine(student.id);
                      }}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A] hover:bg-[#B7E632]"
                    >
                      <Dumbbell className="h-4 w-4" />
                      Editar Rutina
                    </button>
                  </div>
                ) : (
                  <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#9CA39B]">
                    Este alumno no tiene una rutina asignada todavía.
                  </p>
                ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveKpiModal(null)}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-full border border-white/[0.08] bg-[#0A0C0A] text-xs font-bold text-[#9CA39B] hover:text-white"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
