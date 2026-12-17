"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ClipboardCopy,
  Dumbbell,
  KeyRound,
  Link2,
  Plus,
  Search,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { buildInviteWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatDateShort, getSortedStudentSessions } from "@/lib/workoutStats";
import { FeeStatus, Student } from "@/types";

interface TrainerStudentsTabProps {
  onSelectStudent: (studentId: string) => void;
  onEditRoutine: (studentId: string) => void;
}

type StatusFilter = "all" | "active" | "inactive";
type FeeFilter = "all" | FeeStatus;
type SortOption = "fee_priority" | "name_asc" | "name_desc" | "due_date";

const FEE_ORDER: Record<FeeStatus, number> = {
  overdue: 0,
  due_soon: 1,
  paid: 2,
};

const FEE_META: Record<
  FeeStatus,
  {
    label: string;
    dotClass: string;
    ringClass?: string;
    glowClass: string;
  }
> = {
  paid: {
    label: "Al día",
    dotClass: "animate-kilo-glow bg-[#C8F542]",
    glowClass: "shadow-[0_0_8px_rgba(200,245,66,0.55)]",
  },
  due_soon: {
    label: "Por vencer",
    dotClass: "bg-amber-400",
    ringClass: "animate-ping bg-amber-400/60",
    glowClass: "shadow-[0_0_8px_rgba(251,191,36,0.55)]",
  },
  overdue: {
    label: "Vencida",
    dotClass: "bg-red-500",
    ringClass: "animate-ping bg-red-400/75",
    glowClass: "shadow-[0_0_10px_rgba(239,68,68,0.65)]",
  },
};

function FeeStatusDot({
  status,
  onClick,
}: {
  status: FeeStatus;
  onClick?: () => void;
}) {
  const meta = FEE_META[status];
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Cuota: ${meta.label} (ver detalle)`}
      aria-label={`Cuota: ${meta.label}`}
      className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95"
    >
      {meta.ringClass && (
        <span
          aria-hidden="true"
          className={`absolute h-2.5 w-2.5 rounded-full ${meta.ringClass}`}
        />
      )}
      <span
        className={`relative h-2.5 w-2.5 rounded-full ${meta.dotClass} ${meta.glowClass}`}
      />
    </button>
  );
}

export function TrainerStudentsTab({
  onSelectStudent,
  onEditRoutine,
}: TrainerStudentsTabProps) {
  const {
    activeTrainer,
    students,
    routines,
    routineTemplates,
    workoutSessions,
    addStudent,
    toggleStudentStatus,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [feeFilter, setFeeFilter] = useState<FeeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("fee_priority");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal de Alta de Alumno todo-en-uno
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [newTemplateId, setNewTemplateId] = useState("");
  const [newMonthlyFee, setNewMonthlyFee] = useState("35000");
  const [newFeeStatus, setNewFeeStatus] = useState<FeeStatus>("due_soon");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdStudent, setCreatedStudent] = useState<Student | null>(null);
  const [modalCopiedKey, setModalCopiedKey] = useState<
    "link" | "creds" | null
  >(null);

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const trainerTemplates = useMemo(
    () =>
      routineTemplates.filter(
        (t) => t.trainerId === activeTrainer?.id || t.trainerId === "trainer-1"
      ),
    [routineTemplates, activeTrainer]
  );

  const feeCounts = useMemo(() => {
    return {
      overdue: trainerStudents.filter((s) => (s.feeStatus ?? "paid") === "overdue")
        .length,
      due_soon: trainerStudents.filter(
        (s) => (s.feeStatus ?? "paid") === "due_soon"
      ).length,
      paid: trainerStudents.filter((s) => (s.feeStatus ?? "paid") === "paid")
        .length,
    };
  }, [trainerStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = trainerStudents.filter((student) => {
      if (statusFilter !== "all" && student.status !== statusFilter) {
        return false;
      }
      const studentFee: FeeStatus = student.feeStatus ?? "paid";
      if (feeFilter !== "all" && studentFee !== feeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.goal.toLowerCase().includes(q)
      );
    });

    return list.slice().sort((a, b) => {
      if (sortBy === "name_asc") {
        return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
      }
      if (sortBy === "name_desc") {
        return b.name.localeCompare(a.name, "es", { sensitivity: "base" });
      }
      if (sortBy === "due_date") {
        const da = a.feeDueDate ?? "9999-12-31";
        const db = b.feeDueDate ?? "9999-12-31";
        if (da !== db) return da.localeCompare(db);
        return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
      }
      // fee_priority: vencidas -> por vencer -> al día
      const oa = FEE_ORDER[a.feeStatus ?? "paid"];
      const ob = FEE_ORDER[b.feeStatus ?? "paid"];
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
    });
  }, [trainerStudents, searchQuery, statusFilter, feeFilter, sortBy]);

  const metrics = useMemo(() => {
    const studentIds = new Set(trainerStudents.map((s) => s.id));
    const sessionsCount = workoutSessions.filter((w) =>
      studentIds.has(w.studentId)
    ).length;
    return {
      total: trainerStudents.length,
      active: trainerStudents.filter((s) => s.status === "active").length,
      inactive: trainerStudents.filter((s) => s.status === "inactive").length,
      sessionsCount,
    };
  }, [trainerStudents, workoutSessions]);

  const routineMap = useMemo(
    () => new Map(routines.map((r) => [r.id, r])),
    [routines]
  );

  const copyText = (text: string, onSuccess: () => void) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onSuccess();
  };

  const getInviteUrl = (inviteCode: string) => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    return `${origin}/?code=${inviteCode}`;
  };

  const handleCopyInvite = (student: Student) => {
    const url = getInviteUrl(student.inviteCode);
    copyText(url, () => {
      setCopiedId(student.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === student.id ? null : cur));
      }, 1800);
    });
  };

  const openCreateModal = () => {
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setNewGoal("");
    setNewTemplateId(trainerTemplates[0]?.id ?? "");
    setNewMonthlyFee("35000");
    setNewFeeStatus("due_soon");
    setFormError(null);
    setCreatedStudent(null);
    setModalCopiedKey(null);
    setIsModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if ((activeTrainer?.inviteCredits ?? 0) <= 0) {
      setFormError(
        "No tenés cupos disponibles. Solicitá una recarga al administrador de KiloApp."
      );
      return;
    }

    if (!newName.trim()) {
      setFormError("Completá el nombre del alumno.");
      return;
    }

    const trimmedEmail = newEmail.trim().toLowerCase();
    if (trimmedEmail) {
      const emailExists = students.some(
        (s) => s.email && s.email.toLowerCase() === trimmedEmail
      );
      if (emailExists) {
        setFormError("Ya existe un alumno registrado con ese email.");
        return;
      }
    }

    const parsedFee = Number(newMonthlyFee);
    const created = addStudent({
      name: newName,
      email: trimmedEmail || undefined,
      phone: newPhone,
      goal: newGoal || "Hipertrofia y Fuerza",
      templateId: newTemplateId || undefined,
      monthlyFee:
        Number.isFinite(parsedFee) && parsedFee > 0 ? parsedFee : 35000,
      feeStatus: newFeeStatus,
    });
    setCreatedStudent(created);
  };

  const activeRatioPct =
    metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Encabezado limpio + CTA Nuevo Alumno */}
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            {activeTrainer?.studioName ?? "KiloApp Coach"}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Mis Alumnos
          </h1>
          <p className="mt-1 text-xs text-[#ACB7B4] sm:text-sm">
            Administrá accesos, vigencias de cuota y evolución de tus alumnos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-5 pr-2 text-base font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632] active:scale-[0.99]"
        >
          <span className="inline-flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 shrink-0 stroke-[2.4]" />
            Nuevo Alumno
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:scale-105">
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </span>
        </button>
      </div>

      {/* 2 Tarjetas KPI ejecutivas de alto contraste (Volt-Lime + Gris Contenedor) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col justify-between rounded-[26px] bg-[#C8F542] p-4 text-[#0A0C0A] shadow-[0_10px_28px_rgba(200,245,66,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0A0C0A]/70">
              Alumnos Activos
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542] shadow-sm">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-nums text-3xl font-extrabold leading-none text-[#0A0C0A]">
              {metrics.active}
            </span>
            <span className="tabular-nums text-xs font-bold text-[#0A0C0A]/65">
              / {metrics.total} total
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0C0A]/15">
            <div
              className="h-full rounded-full bg-[#0A0C0A]"
              style={{ width: `${activeRatioPct}%` }}
            />
          </div>
          <p className="tabular-nums mt-1.5 text-[11px] font-semibold text-[#0A0C0A]/75">
            {metrics.inactive}{" "}
            {metrics.inactive === 1 ? "inactivo" : "inactivos"}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[26px] border border-white/[0.12] bg-[#1E2424] p-4 text-white shadow-lg">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ACB7B4]">
                Sesiones Totales
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#272F2F] text-[#C8F542]">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <p className="tabular-nums mt-2 text-3xl font-extrabold leading-none text-white">
              {metrics.sessionsCount}
            </p>
          </div>
          <p className="mt-3 text-[11px] font-medium text-[#85928E]">
            Registradas en tu estudio
          </p>
        </div>
      </div>

      {/* Buscador, Filtros de Estado/Cuota y Ordenamiento */}
      <div className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-3.5">
        <div className="space-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, email u objetivo..."
              className="h-11 w-full rounded-full border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] p-1.5 sm:flex sm:items-center">
            {(
              [
                { key: "all", label: `Todos (${metrics.total})` },
                { key: "active", label: `Activos (${metrics.active})` },
                { key: "inactive", label: `Inactivos (${metrics.inactive})` },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`min-h-10 rounded-full px-3 py-2 text-center text-xs font-bold transition-colors ${
                  statusFilter === f.key
                    ? "bg-[#C8F542] text-[#0A0C0A]"
                    : "text-[#ACB7B4] hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtros de vigencia de cuota + selector A-Z / Z-A / Incumplimiento */}
        <div className="flex flex-col gap-3 border-t border-white/[0.08] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {(
              [
                { key: "all", label: "Todas", count: trainerStudents.length },
                {
                  key: "overdue",
                  label: "Vencidas",
                  count: feeCounts.overdue,
                },
                {
                  key: "due_soon",
                  label: "Por vencer",
                  count: feeCounts.due_soon,
                },
                { key: "paid", label: "Al día", count: feeCounts.paid },
              ] as const
            ).map((item) => {
              const isSelected = feeFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFeeFilter(item.key)}
                  className={`tabular-nums min-h-10 rounded-full border px-3.5 py-2 text-center text-xs font-bold transition-colors ${
                    isSelected
                      ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                      : "border-white/[0.12] bg-[#141919] text-[#ACB7B4] hover:text-white"
                  }`}
                >
                  {item.label} ({item.count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="students-sort-select"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#85928E]"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#C8F542]" />
              Orden:
            </label>
            <select
              id="students-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-11 flex-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 text-xs font-bold text-white outline-none focus:border-[#C8F542] sm:flex-none sm:text-sm"
            >
              <option value="fee_priority">
                Incumplimiento (Vencidas primero)
              </option>
              <option value="due_date">Fecha de vencimiento</option>
              <option value="name_asc">Nombre A - Z</option>
              <option value="name_desc">Nombre Z - A</option>
            </select>
          </div>
        </div>
      </div>

      {/* Listado Desktop (Tabla) */}
      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.12] bg-[#1E2424] p-10 text-center">
          <Users className="mx-auto mb-2 h-8 w-8 text-[#85928E]" />
          <p className="text-sm font-semibold text-white">
            No encontramos alumnos con ese criterio
          </p>
          <p className="mt-1 text-xs text-[#ACB7B4]">
            Probá limpiando el buscador o registrá un nuevo alumno.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/[0.12] bg-[#1E2424] md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.12] bg-[#141919] text-xs uppercase tracking-wider text-[#85928E]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Alumno</th>
                  <th className="px-4 py-3.5 font-semibold">Objetivo / Plan</th>
                  <th className="px-4 py-3.5 font-semibold">Actividad</th>
                  <th className="px-4 py-3.5 font-semibold">Cuota</th>
                  <th className="px-4 py-3.5 font-semibold">Estado</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {filteredStudents.map((student) => {
                  const routine = routineMap.get(student.currentRoutineId);
                  const sessions = getSortedStudentSessions(
                    workoutSessions,
                    student.id
                  );
                  const lastSession = sessions[0];
                  const isCopied = copiedId === student.id;

                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-[#272F2F]/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C8F542]/15 text-xs font-bold text-[#C8F542]">
                            {student.avatarInitials}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectStudent(student.id)}
                              className="font-semibold text-white hover:text-[#C8F542]"
                            >
                              {student.name}
                            </button>
                            <p className="text-xs text-[#ACB7B4]">
                              {student.email || (
                                <span className="font-mono text-[#C8F542]">
                                  {student.inviteCode}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-[#F7F9F5]">
                          {student.goal}
                        </p>
                        <p className="text-xs text-[#85928E]">
                          {routine?.name ?? "Sin rutina"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="tabular-nums text-xs font-semibold text-white">
                          {sessions.length}{" "}
                          {sessions.length === 1 ? "sesión" : "sesiones"}
                        </p>
                        <p className="text-xs text-[#85928E]">
                          {lastSession
                            ? `Última: ${formatDateShort(lastSession.date)}`
                            : "Sin entrenamientos"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <FeeStatusDot
                          status={student.feeStatus ?? "paid"}
                          onClick={() => onSelectStudent(student.id)}
                        />
                      </td>

                      <td className="px-4 py-4">
                        {student.onboardingCompleted === false ? (
                          <span
                            title="Pendiente de primer ingreso con código"
                            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                            Pendiente
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleStudentStatus(student.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                              student.status === "active"
                                ? "bg-[#C8F542]/15 text-[#C8F542] hover:bg-[#C8F542]/25"
                                : "bg-zinc-800 text-[#ACB7B4] hover:bg-zinc-700"
                            }`}
                            title="Clic para cambiar estado"
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                student.status === "active"
                                  ? "bg-[#C8F542]"
                                  : "bg-[#85928E]"
                              }`}
                            />
                            {student.status === "active" ? "Activo" : "Inactivo"}
                          </button>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(student)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              isCopied
                                ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                                : "border-white/[0.12] bg-[#141919] text-[#ACB7B4] hover:text-white"
                            }`}
                            title={`Copiar link (${student.inviteCode})`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Link2 className="h-3.5 w-3.5" />
                                Invitar
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditRoutine(student.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.12] bg-[#141919] px-2.5 py-1.5 text-xs font-medium text-[#F7F9F5] hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                          >
                            <Dumbbell className="h-3.5 w-3.5" />
                            Rutina
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectStudent(student.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#C8F542]/15 px-3 py-1.5 text-xs font-semibold text-[#C8F542] hover:bg-[#C8F542] hover:text-[#0A0C0A]"
                          >
                            <TrendingUp className="h-3.5 w-3.5" />
                            Seguimiento
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tarjetas para Tablet/Mobile */}
          <div className="space-y-3 md:hidden">
            {filteredStudents.map((student) => {
              const sessions = getSortedStudentSessions(
                workoutSessions,
                student.id
              );
              const isCopied = copiedId === student.id;
              const feeStatus: FeeStatus = student.feeStatus ?? "paid";

              return (
                <div
                  key={student.id}
                  className="rounded-2xl border border-white/[0.12] bg-[#1E2424] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C8F542]/15 text-xs font-bold text-[#C8F542]">
                        {student.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-bold text-white">
                            {student.name}
                          </h3>
                          <FeeStatusDot
                            status={feeStatus}
                            onClick={() => onSelectStudent(student.id)}
                          />
                        </div>
                        <p className="truncate text-xs text-[#ACB7B4]">
                          {student.goal || "Sin objetivo"} · {sessions.length}{" "}
                          ses.
                        </p>
                      </div>
                    </div>
                    {student.onboardingCompleted === false ? (
                      <span
                        title="Pendiente de primer ingreso con código"
                        className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300"
                      >
                        Pendiente
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleStudentStatus(student.id)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                          student.status === "active"
                            ? "bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-zinc-800 text-[#ACB7B4]"
                        }`}
                      >
                        {student.status === "active" ? "Activo" : "Inactivo"}
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(student)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                        isCopied
                          ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                          : "border-white/[0.12] bg-[#141919] text-[#F7F9F5]"
                      }`}
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 text-[#C8F542]" />
                      )}
                      {isCopied ? "Copiado" : "Link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRoutine(student.id)}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#141919] py-2.5 text-xs font-bold text-[#F7F9F5]"
                    >
                      <Dumbbell className="h-3.5 w-3.5 text-[#C8F542]" />
                      Rutina
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStudent(student.id)}
                      className="flex h-10 items-center justify-center gap-1 rounded-xl bg-[#C8F542] py-2.5 text-xs font-bold text-[#0A0C0A]"
                    >
                      Detalle
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal Alta de Nuevo Alumno + Plantilla + WhatsApp */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-kilo-fade-up flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#1E2424] p-4 shadow-2xl sm:p-6"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.12] pb-3 sm:pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {createdStudent
                    ? "¡Alumno dado de alta!"
                    : "Alta de Nuevo Alumno"}
                </h2>
                <p className="text-xs text-[#ACB7B4]">
                  {createdStudent
                    ? "Compartí el código o el link directo. Al entrar completará sus datos básicos."
                    : "El alumno completará su edad, teléfono y datos básicos en su primer ingreso."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl p-1.5 text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
              {!createdStudent ? (
                <form
                  onSubmit={handleCreateSubmit}
                  className="mt-3.5 space-y-3 sm:mt-5 sm:space-y-4"
                >
                <div
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs sm:py-2.5 ${
                    (activeTrainer?.inviteCredits ?? 0) <= 0
                      ? "border-amber-400/35 bg-amber-400/10"
                      : "border-white/[0.12] bg-[#141919]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-[#ACB7B4]">
                    <KeyRound
                      className={`h-3.5 w-3.5 ${
                        (activeTrainer?.inviteCredits ?? 0) <= 0
                          ? "text-amber-300"
                          : "text-[#C8F542]"
                      }`}
                    />
                    Cupos disponibles:{" "}
                    <strong className="tabular-nums text-white">
                      {activeTrainer?.inviteCredits ?? 0}
                    </strong>
                  </span>
                  {(activeTrainer?.inviteCredits ?? 0) <= 0 && activeTrainer && (
                    <a
                      href={buildWhatsAppUrl(
                        "",
                        `Hola! Soy ${activeTrainer.name} (${activeTrainer.studioName}). Necesito recargar cupos de códigos para alumnos en KiloApp.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-[#25D366]/45 bg-[#25D366]/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#25D366]/25"
                    >
                      <WhatsAppIcon className="h-3 w-3 text-[#25D366]" />
                      Pedir al admin
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ej: Mateo Benítez"
                      className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542] sm:py-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Correo electrónico (opcional)
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="mateo@email.com"
                      className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542] sm:py-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      WhatsApp / Teléfono
                    </label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+54 9 11 ..."
                      className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542] sm:py-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Objetivo principal
                    </label>
                    <input
                      type="text"
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      placeholder="Ej: Fuerza e Hipertrofia"
                      className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542] sm:py-2.5"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Plantilla de rutina inicial (opcional)
                  </label>
                  <select
                    value={newTemplateId}
                    onChange={(e) => setNewTemplateId(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-[#C8F542] sm:py-2.5"
                  >
                    <option value="">Empezar rutina vacía (1 día base)</option>
                    {trainerTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.days.length} días)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Cuota mensual ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={newMonthlyFee}
                      onChange={(e) => setNewMonthlyFee(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2 text-sm text-white outline-none focus:border-[#C8F542] sm:py-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Estado cuota
                    </label>
                    <select
                      value={newFeeStatus}
                      onChange={(e) =>
                        setNewFeeStatus(e.target.value as FeeStatus)
                      }
                      className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-[#C8F542] sm:py-2.5"
                    >
                      <option value="due_soon">Pendiente / A cobrar</option>
                      <option value="paid">Ya abonada (Al día)</option>
                    </select>
                  </div>
                </div>

                {formError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {formError}
                  </p>
                )}

                <div className="grid w-full grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
                  >
                    <span className="truncate">Cancelar</span>
                  </button>
                  <button
                    type="submit"
                    disabled={(activeTrainer?.inviteCredits ?? 0) <= 0}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span className="truncate">Generar Acceso</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-3.5 space-y-3 sm:mt-5 sm:space-y-4">
                <div className="rounded-2xl border border-[#C8F542]/40 bg-[#C8F542]/10 p-4 space-y-3">
                  <div className="rounded-xl border border-[#C8F542]/30 bg-[#0A0C0A] px-4 py-3 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#ACB7B4]">
                      Código de Invitación
                    </p>
                    <p className="mt-1 inline-flex items-center gap-2 font-mono text-2xl font-extrabold tracking-[0.16em] text-[#C8F542]">
                      <KeyRound className="h-5 w-5" />
                      {createdStudent.inviteCode}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#ACB7B4]">Alumno:</span>
                    <strong className="text-white">{createdStudent.name}</strong>
                  </div>
                  {createdStudent.email && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#ACB7B4]">Email registrado:</span>
                      <span className="font-mono text-white">
                        {createdStudent.email}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-[#C8F542]/20 pt-2">
                    <p className="text-[11px] text-[#ACB7B4]">
                      Link directo con código precargado:
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-white">
                      {getInviteUrl(createdStudent.inviteCode)}
                    </p>
                  </div>
                </div>

                <a
                  href={buildWhatsAppUrl(
                    createdStudent.phone,
                    buildInviteWhatsAppMessage(
                      createdStudent.name,
                      createdStudent.inviteCode,
                      getInviteUrl(createdStudent.inviteCode),
                      activeTrainer?.name
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] px-4 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] sm:text-sm"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0" />
                  Enviar código por WhatsApp
                </a>

                <div className="grid w-full grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        createdStudent.inviteCode,
                        () => setModalCopiedKey("creds")
                      )
                    }
                    className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                      modalCopiedKey === "creds"
                        ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                        : "border-[#C8F542]/40 bg-[#0A0C0A] text-white hover:border-[#C8F542]"
                    }`}
                  >
                    {modalCopiedKey === "creds" ? (
                      <>
                        <Check className="h-4 w-4 shrink-0 text-[#C8F542]" />
                        <span className="truncate">¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-4 w-4 shrink-0 text-[#C8F542]" />
                        <span className="truncate">Copiar Código</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        getInviteUrl(createdStudent.inviteCode),
                        () => setModalCopiedKey("link")
                      )
                    }
                    className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                      modalCopiedKey === "link"
                        ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                        : "border-white/[0.12] bg-[#0A0C0A] text-white hover:border-[#C8F542]/50"
                    }`}
                  >
                    {modalCopiedKey === "link" ? (
                      <>
                        <Check className="h-4 w-4 shrink-0 text-[#C8F542]" />
                        <span className="truncate">¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 shrink-0 text-[#C8F542]" />
                        <span className="truncate">Copiar Link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid w-full grid-cols-2 gap-2.5 border-t border-white/[0.12] pt-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
                  >
                    <span className="truncate">Cerrar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = createdStudent.id;
                      setIsModalOpen(false);
                      onEditRoutine(id);
                    }}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] sm:text-sm"
                  >
                    <Dumbbell className="h-4 w-4 shrink-0" />
                    <span className="truncate">Armar Rutina</span>
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
