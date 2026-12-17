"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Link2,
  Pencil,
  RefreshCw,
  Trash2,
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
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { WorkoutHistoryList } from "@/components/shared/WorkoutHistoryList";
import {
  buildFeeReminderWhatsAppMessage,
  buildInviteWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";
import {
  ExerciseProgressPoint,
  calculateSessionVolume,
  formatDateShort,
  getExerciseProgressPoints,
  getSortedStudentSessions,
  getStudentPersonalRecords,
} from "@/lib/workoutStats";
import { FeeStatus } from "@/types";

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
    <div className="rounded-xl border border-white/[0.12] bg-[#141919] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-[#ACB7B4]">{pt.label}</p>
      <p className="tabular-nums mt-0.5 text-sm font-bold text-[#C8F542]">
        {val} kg{" "}
        <span className="text-[11px] font-normal text-[#F7F9F5]">
          ({metric === "maxWeight" ? `× ${pt.bestReps} reps` : "1RM est."})
        </span>
      </p>
      <p className="tabular-nums mt-0.5 text-[11px] text-[#85928E]">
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
    activeTrainer,
    students,
    routines,
    workoutSessions,
    exercises,
    toggleStudentStatus,
    deleteStudent,
    markStudentFeePaid,
    updateStudentFee,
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
  const [feeRenewedNotice, setFeeRenewedNotice] = useState(false);
  const [isFeeEditOpen, setIsFeeEditOpen] = useState(false);
  const [editFeeAmount, setEditFeeAmount] = useState("35000");
  const [editFeeDate, setEditFeeDate] = useState("");
  const [editFeeStatus, setEditFeeStatus] = useState<FeeStatus>("paid");
  const [activeKpiModal, setActiveKpiModal] = useState<KpiModalKey | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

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
      <div className="rounded-2xl border border-white/[0.12] bg-[#1E2424] p-8 text-center">
        <p className="text-sm text-[#ACB7B4]">Alumno no encontrado.</p>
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

  const inviteUrl = `${
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000"
  }/?code=${student.inviteCode}`;

  const whatsappHref = buildWhatsAppUrl(
    student.phone,
    student.feeStatus === "overdue" || student.feeStatus === "due_soon"
      ? buildFeeReminderWhatsAppMessage(
          student.name,
          student.monthlyFee,
          activeTrainer?.paymentAlias,
          student.feeStatus
        )
      : buildInviteWhatsAppMessage(
          student.name,
          student.inviteCode,
          inviteUrl,
          activeTrainer?.name
        )
  );

  const handleCopyInvite = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  const handleRenewFee = () => {
    markStudentFeePaid(student.id);
    setIsFeeEditOpen(false);
    setFeeRenewedNotice(true);
    window.setTimeout(() => setFeeRenewedNotice(false), 2200);
  };

  const handleToggleFeeEditor = () => {
    if (!isFeeEditOpen) {
      setEditFeeAmount(String(student.monthlyFee ?? 35000));
      setEditFeeDate(student.feeDueDate ?? "");
      setEditFeeStatus(student.feeStatus ?? "paid");
    }
    setIsFeeEditOpen((prev) => !prev);
  };

  const handleSaveFeeEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(editFeeAmount);
    updateStudentFee(student.id, {
      monthlyFee: Number.isFinite(parsed) && parsed >= 0 ? parsed : 35000,
      feeStatus: editFeeStatus,
      feeDueDate: editFeeDate.trim() || undefined,
    });
    setIsFeeEditOpen(false);
    setFeeRenewedNotice(true);
    window.setTimeout(() => setFeeRenewedNotice(false), 2200);
  };

  return (
    <div className="space-y-6">
      {/* Fila de navegación superior separada */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#1E2424] px-3.5 py-2 text-xs font-semibold text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Mis Alumnos
        </button>

        <div className="flex items-center gap-2">
          {student.onboardingCompleted === false ? (
            <span
              title="Pendiente de primer ingreso con código"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Pendiente
            </span>
          ) : (
            <button
              type="button"
              onClick={() => toggleStudentStatus(student.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                student.status === "active"
                  ? "border-[#C8F542]/35 bg-[#C8F542]/12 text-[#C8F542]"
                  : "border-white/[0.12] bg-[#1E2424] text-[#ACB7B4]"
              }`}
              title="Clic para cambiar estado"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  student.status === "active" ? "bg-[#C8F542]" : "bg-[#85928E]"
                }`}
              />
              {student.status === "active" ? "Alumno Activo" : "Inactivo"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            aria-label="Eliminar alumno"
            title="Eliminar alumno"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tarjeta de Ficha del Alumno con 3 niveles claros */}
      <section className="rounded-[26px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-lg">
        {/* Nivel 1: Identidad protagonista */}
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-base font-extrabold text-[#0A0C0A]">
            {student.avatarInitials}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {student.name}
            </h1>
            {student.experienceLevel ? (
              <p className="mt-0.5 truncate text-xs font-semibold text-[#C8F542] sm:text-sm">
                {student.experienceLevel}
              </p>
            ) : student.onboardingCompleted === false ? (
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Pendiente de primer ingreso
              </p>
            ) : (
              <p className="mt-0.5 text-xs font-medium text-[#85928E]">
                Nivel sin especificar
              </p>
            )}
          </div>
        </div>

        {/* Acciones con prioridad clara */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onEditRoutine(student.id)}
            className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#C8F542] px-4 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.18)] transition-colors hover:bg-[#B7E632] sm:col-span-1"
          >
            <Dumbbell className="h-4 w-4 shrink-0" />
            Editar Rutina
          </button>

          <button
            type="button"
            onClick={handleCopyInvite}
            title={`Copiar invitación · ${student.inviteCode}`}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-semibold transition-colors ${
              copiedInvite
                ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                : "border-white/10 bg-[#0A0C0A] text-white hover:border-[#C8F542]/50"
            }`}
          >
            {copiedInvite ? (
              <>
                <Check className="h-4 w-4 shrink-0 text-[#C8F542]" />
                <span>¡Copiado!</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 shrink-0 text-[#C8F542]" />
                <span className="truncate">{student.inviteCode}</span>
              </>
            )}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#25D366]/35 bg-[#25D366]/10 px-3 text-xs font-bold text-white transition-colors hover:bg-[#25D366]/20"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
            <span>WhatsApp</span>
          </a>
        </div>
      </section>

      {/* Ficha completa con los datos del registro + gestión rápida de cuota */}
      <StudentRegistrationInfo
        student={student}
        title="Datos de Registro del Alumno"
        footer={
          <div className="space-y-3 border-t border-white/[0.08] pt-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleRenewFee}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-full text-xs font-extrabold transition-all active:scale-[0.98] ${
                  feeRenewedNotice
                    ? "animate-kilo-pop border border-[#C8F542] bg-[#C8F542]/20 text-[#C8F542]"
                    : "bg-[#C8F542] text-[#0A0C0A] hover:bg-[#B7E632]"
                }`}
              >
                {feeRenewedNotice ? (
                  <>
                    <Check className="h-4 w-4" />
                    ¡Cuota actualizada! ✓
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Renovar cuota (+30 días)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleFeeEditor}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#141919] text-xs font-bold text-[#F7F9F5] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#C8F542]" />
                {isFeeEditOpen ? "Cerrar ajuste" : "Ajustar monto / fecha"}
              </button>
            </div>

            {isFeeEditOpen && (
              <form
                onSubmit={handleSaveFeeEdit}
                className="animate-kilo-slide-down grid grid-cols-1 gap-2.5 rounded-2xl border border-[#C8F542]/30 bg-[#141919] p-3.5 sm:grid-cols-4"
              >
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ACB7B4]">
                    Cuota ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={editFeeAmount}
                    onChange={(e) => setEditFeeAmount(e.target.value)}
                    className="tabular-nums w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#C8F542]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ACB7B4]">
                    Vigencia
                  </label>
                  <input
                    type="date"
                    value={editFeeDate}
                    onChange={(e) => setEditFeeDate(e.target.value)}
                    className="tabular-nums w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#C8F542]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ACB7B4]">
                    Estado
                  </label>
                  <select
                    value={editFeeStatus}
                    onChange={(e) =>
                      setEditFeeStatus(e.target.value as FeeStatus)
                    }
                    className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#C8F542]"
                  >
                    <option value="paid">Al día</option>
                    <option value="due_soon">Por vencer</option>
                    <option value="overdue">Vencida</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="h-9 w-full rounded-xl bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] hover:bg-[#B7E632]"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            )}
          </div>
        }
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
              className="group flex flex-col justify-between rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 text-left transition-all hover:border-[#C8F542]/45 hover:bg-[#191D19] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542]">
                  <Icon className="h-4 w-4" />
                </span>
                <ChevronRight className="h-4 w-4 text-[#85928E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C8F542]" />
              </div>

              <div className="mt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#ACB7B4]">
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

              <p className="tabular-nums mt-2 truncate text-[11px] font-medium text-[#85928E]">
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
          <section className="rounded-2xl border border-white/[0.12] bg-[#1E2424] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <TrendingUp className="h-4 w-4 text-[#C8F542]" />
                Evolución de Cargas
              </div>

              <div className="inline-flex rounded-xl border border-white/[0.12] bg-[#0A0C0A] p-0.5">
                <button
                  type="button"
                  onClick={() => setMetric("maxWeight")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    metric === "maxWeight"
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#ACB7B4]"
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
                      : "text-[#ACB7B4]"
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
                          stroke="#85928E"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#85928E"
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
                    <div className="h-full animate-pulse rounded-xl bg-[#141919]" />
                  )}
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-white/[0.12] bg-[#141919] p-8 text-center text-xs text-[#ACB7B4]">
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
        <section className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Calendar className="h-4 w-4 text-[#C8F542]" />
              Historial de Entrenamientos
            </h2>
            <span className="tabular-nums rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 py-1 text-[11px] font-semibold text-[#ACB7B4]">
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

      {/* Zona de eliminación de alumno */}
      <section className="flex flex-col gap-3 rounded-[24px] border border-red-500/20 bg-[#1E2424] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-white">Eliminar alumno</h2>
          <p className="mt-0.5 text-xs text-[#ACB7B4]">
            Se borrará su ficha, rutina asignada e historial de entrenamientos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsDeleteModalOpen(true)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl border border-red-500/35 bg-red-500/12 px-4 text-xs font-bold text-red-300 transition-colors hover:bg-red-500/25 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eliminar alumno
        </button>
      </section>

      {/* Modal con información ampliada de cada KPI */}
      {activeKpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-kilo-fade-up max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.12] pb-3.5">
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
                className="rounded-full p-1.5 text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {activeKpiModal === "sessions" && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Total
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                        {sessions.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Prom. min
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-[#C8F542]">
                        {kpiStats.avgDurationMin}m
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Series
                      </p>
                      <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                        {kpiStats.totalCompletedSets}
                      </p>
                    </div>
                  </div>

                  {kpiStats.sessionVolumes.length === 0 ? (
                    <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#ACB7B4]">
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
                              <span className="tabular-nums text-xs font-semibold text-[#ACB7B4]">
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
                              <p className="mt-2 border-t border-white/[0.06] pt-2 text-[11px] italic text-[#ACB7B4]">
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
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Acumulado
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-[#C8F542]">
                        {totalVolumeAll.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Prom / ses.
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-white">
                        {kpiStats.avgVolumePerSession.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3 text-center">
                      <p className="text-[10px] font-bold uppercase text-[#85928E]">
                        Máx sesión
                      </p>
                      <p className="tabular-nums mt-1 text-base font-extrabold text-white">
                        {kpiStats.maxSessionVolume.toLocaleString("es-AR")} kg
                      </p>
                    </div>
                  </div>

                  {kpiStats.sessionVolumes.length === 0 ? (
                    <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#ACB7B4]">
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
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1E2424]">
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
                  <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#ACB7B4]">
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
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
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
                          <p className="tabular-nums text-[11px] text-[#ACB7B4]">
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
                      <p className="mt-1 text-xs leading-relaxed text-[#ACB7B4]">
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
                            <span className="tabular-nums text-[11px] font-semibold text-[#85928E]">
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
                                  <span className="tabular-nums shrink-0 font-semibold text-[#ACB7B4]">
                                    {item.sets} × {item.repRange}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1.5 text-[11px] text-[#85928E]">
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
                  <p className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4 text-center text-xs text-[#ACB7B4]">
                    Este alumno no tiene una rutina asignada todavía.
                  </p>
                ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveKpiModal(null)}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-xs font-bold text-[#ACB7B4] hover:text-white"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal de confirmación para eliminar alumno */}
      {isDeleteModalOpen && (
        <div
          onClick={() => setIsDeleteModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-kilo-fade-up w-full max-w-md rounded-[28px] border border-red-500/25 bg-[#1E2424] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/15 text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-white sm:text-lg">
                  ¿Eliminar a {student.name}?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#ACB7B4]">
                  Se eliminará su rutina asignada, su código de acceso (
                  <span className="font-mono font-bold text-white">
                    {student.inviteCode}
                  </span>
                  ) y su historial de entrenamientos. Esta acción no se puede
                  deshacer.
                </p>
              </div>
            </div>

            <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Cancelar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = student.id;
                  setIsDeleteModalOpen(false);
                  deleteStudent(id);
                  onBack();
                }}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-red-500 px-3 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(239,68,68,0.22)] transition-all hover:bg-red-600 active:scale-[0.98] sm:text-sm"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span className="truncate">Sí, eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
