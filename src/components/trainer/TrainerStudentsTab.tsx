"use client";

import React, { useMemo, useState } from "react";
import {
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
import {
  formatDateShort,
  getSortedStudentSessions,
} from "@/lib/workoutStats";
import { Student } from "@/types";

interface TrainerStudentsTabProps {
  onSelectStudent: (studentId: string) => void;
  onEditRoutine: (studentId: string) => void;
}

type StatusFilter = "all" | "active" | "inactive";

export function TrainerStudentsTab({
  onSelectStudent,
  onEditRoutine,
}: TrainerStudentsTabProps) {
  const {
    activeTrainer,
    students,
    routines,
    workoutSessions,
    addStudent,
    toggleStudentStatus,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal de Alta de Alumno
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdStudent, setCreatedStudent] = useState<Student | null>(null);
  const [modalCopiedKey, setModalCopiedKey] = useState<
    "link" | "creds" | null
  >(null);

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainerStudents.filter((student) => {
      if (statusFilter !== "all" && student.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.goal.toLowerCase().includes(q)
      );
    });
  }, [trainerStudents, searchQuery, statusFilter]);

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
    setFormError(null);
    setCreatedStudent(null);
    setModalCopiedKey(null);
    setIsModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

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

    const created = addStudent({
      name: newName,
      email: trimmedEmail || undefined,
      phone: newPhone,
      goal: newGoal || "Hipertrofia y Fuerza",
    });
    setCreatedStudent(created);
  };

  const activeRatioPct =
    metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Encabezado con jerarquía clara + botones 50%-50% */}
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            {activeTrainer?.studioName ?? "KiloApp Coach"}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Mis Alumnos
          </h1>
          <p className="mt-1 text-xs text-[#9CA39B] sm:text-sm">
            Administrá accesos, invitaciones y evolución de tus alumnos.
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

      {/* 2 Tarjetas KPI ejecutivas bien jerarquizadas */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Alumnos Activos
            </span>
            <UserCheck className="h-4 w-4 shrink-0 text-[#C8F542]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-nums text-3xl font-extrabold leading-none text-[#C8F542]">
              {metrics.active}
            </span>
            <span className="tabular-nums text-xs font-semibold text-[#697068]">
              / {metrics.total} total
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0C0A]">
            <div
              className="h-full rounded-full bg-[#C8F542]"
              style={{ width: `${activeRatioPct}%` }}
            />
          </div>
          <p className="tabular-nums mt-1.5 text-[11px] text-[#697068]">
            {metrics.inactive}{" "}
            {metrics.inactive === 1 ? "inactivo" : "inactivos"}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[24px] border border-white/[0.08] bg-[#151815] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA39B]">
                Sesiones Totales
              </span>
              <TrendingUp className="h-4 w-4 shrink-0 text-[#C8F542]" />
            </div>
            <p className="tabular-nums mt-2 text-3xl font-extrabold leading-none text-white">
              {metrics.sessionsCount}
            </p>
          </div>
          <p className="mt-3 text-[11px] text-[#697068]">
            Registradas en tu estudio
          </p>
        </div>
      </div>

      {/* Buscador y Filtros balanceados */}
      <div className="space-y-2.5 rounded-[24px] border border-white/[0.08] bg-[#151815] p-3.5 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#697068]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, email u objetivo..."
            className="w-full rounded-full border border-white/[0.08] bg-[#0A0C0A] py-2.5 pl-10 pr-4 text-xs text-white placeholder-[#52525B] outline-none focus:border-[#C8F542] sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.08] bg-[#0A0C0A] p-1 sm:flex sm:items-center">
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
              className={`rounded-full px-2.5 py-1.5 text-center text-[11px] font-bold transition-colors sm:px-3 sm:text-xs ${
                statusFilter === f.key
                  ? "bg-[#C8F542] text-[#0A0C0A]"
                  : "text-[#9CA39B] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado Desktop (Tabla) */}
      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-10 text-center">
          <Users className="mx-auto mb-2 h-8 w-8 text-[#697068]" />
          <p className="text-sm font-semibold text-white">
            No encontramos alumnos con ese criterio
          </p>
          <p className="mt-1 text-xs text-[#9CA39B]">
            Probá limpiando el buscador o registrá un nuevo alumno.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151815] md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0F120F] text-xs uppercase tracking-wider text-[#697068]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Alumno</th>
                  <th className="px-4 py-3.5 font-semibold">Objetivo / Plan</th>
                  <th className="px-4 py-3.5 font-semibold">Actividad</th>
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
                      className="transition-colors hover:bg-[#1D211D]/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C8F542]/15 text-xs font-bold text-[#C8F542]">
                            {student.avatarInitials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onSelectStudent(student.id)}
                                className="font-semibold text-white hover:text-[#C8F542]"
                              >
                                {student.name}
                              </button>
                              {student.onboardingCompleted === false && (
                                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                  Pendiente
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#9CA39B]">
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
                        <p className="text-xs text-[#697068]">
                          {routine?.name ?? "Sin rutina"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="tabular-nums text-xs font-semibold text-white">
                          {sessions.length}{" "}
                          {sessions.length === 1 ? "sesión" : "sesiones"}
                        </p>
                        <p className="text-xs text-[#697068]">
                          {lastSession
                            ? `Última: ${formatDateShort(lastSession.date)}`
                            : "Sin entrenamientos"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(student.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                            student.status === "active"
                              ? "bg-[#C8F542]/15 text-[#C8F542] hover:bg-[#C8F542]/25"
                              : "bg-zinc-800 text-[#9CA39B] hover:bg-zinc-700"
                          }`}
                          title="Clic para cambiar estado"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              student.status === "active"
                                ? "bg-[#C8F542]"
                                : "bg-[#697068]"
                            }`}
                          />
                          {student.status === "active" ? "Activo" : "Inactivo"}
                        </button>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(student)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              isCopied
                                ? "border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                                : "border-white/[0.08] bg-[#0F120F] text-[#9CA39B] hover:text-white"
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
                            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0F120F] px-2.5 py-1.5 text-xs font-medium text-[#F7F9F5] hover:border-[#C8F542]/50 hover:text-[#C8F542]"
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
              return (
                <div
                  key={student.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#151815] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8F542]/15 text-xs font-bold text-[#C8F542]">
                        {student.avatarInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-white">{student.name}</h3>
                          {student.onboardingCompleted === false && (
                            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Pendiente
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9CA39B]">
                          {student.goal || "Sin objetivo"} · {sessions.length}{" "}
                          ses.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleStudentStatus(student.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        student.status === "active"
                          ? "bg-[#C8F542]/15 text-[#C8F542]"
                          : "bg-zinc-800 text-[#9CA39B]"
                      }`}
                    >
                      {student.status === "active" ? "Activo" : "Inactivo"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(student)}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#0F120F] py-2 text-xs font-medium text-[#F7F9F5]"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-[#C8F542]" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 text-[#C8F542]" />
                      )}
                      {isCopied ? "Copiado" : "Link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRoutine(student.id)}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#0F120F] py-2 text-xs font-medium text-[#F7F9F5]"
                    >
                      <Dumbbell className="h-3.5 w-3.5 text-[#C8F542]" />
                      Rutina
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStudent(student.id)}
                      className="flex items-center justify-center gap-1 rounded-xl bg-[#C8F542] py-2 text-xs font-bold text-[#0A0C0A]"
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

      {/* Modal Alta de Nuevo Alumno + Invitación */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-white/[0.08] bg-[#151815] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {createdStudent
                    ? "¡Alumno dado de alta!"
                    : "Alta de Nuevo Alumno"}
                </h2>
                <p className="text-xs text-[#9CA39B]">
                  {createdStudent
                    ? "Compartí el código o el link directo. Al entrar completará sus datos básicos."
                    : "El alumno completará su edad, teléfono y datos básicos en su primer ingreso."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl p-1.5 text-[#9CA39B] hover:bg-[#1D211D] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!createdStudent ? (
              <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#9CA39B]">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ej: Mateo Benítez"
                      className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#9CA39B]">
                      Correo electrónico (opcional)
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="mateo@email.com"
                      className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#9CA39B]">
                      WhatsApp / Teléfono
                    </label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+54 9 11 ..."
                      className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#9CA39B]">
                      Objetivo principal
                    </label>
                    <input
                      type="text"
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      placeholder="Ej: Fuerza e Hipertrofia"
                      className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-white/[0.08] bg-[#0F120F] px-4 py-2.5 text-xs font-semibold text-[#9CA39B] hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8F542] px-5 py-2.5 text-xs font-bold text-[#0A0C0A] hover:bg-[#B7E632]"
                  >
                    <Plus className="h-4 w-4" />
                    Generar Acceso
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-[#C8F542]/40 bg-[#C8F542]/10 p-4 space-y-3">
                  <div className="rounded-xl border border-[#C8F542]/30 bg-[#0A0C0A] px-4 py-3 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA39B]">
                      Código de Invitación
                    </p>
                    <p className="mt-1 inline-flex items-center gap-2 font-mono text-2xl font-extrabold tracking-[0.16em] text-[#C8F542]">
                      <KeyRound className="h-5 w-5" />
                      {createdStudent.inviteCode}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CA39B]">Alumno:</span>
                    <strong className="text-white">{createdStudent.name}</strong>
                  </div>
                  {createdStudent.email && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9CA39B]">Email registrado:</span>
                      <span className="font-mono text-white">
                        {createdStudent.email}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-[#C8F542]/20 pt-2">
                    <p className="text-[11px] text-[#9CA39B]">
                      Link directo con código precargado:
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-white">
                      {getInviteUrl(createdStudent.inviteCode)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        createdStudent.inviteCode,
                        () => setModalCopiedKey("creds")
                      )
                    }
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#C8F542]/40 bg-[#0F120F] py-2.5 text-xs font-semibold text-white hover:border-[#C8F542]"
                  >
                    {modalCopiedKey === "creds" ? (
                      <>
                        <Check className="h-4 w-4 text-[#C8F542]" />
                        ¡Código copiado!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-4 w-4 text-[#C8F542]" />
                        Copiar Código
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
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0F120F] py-2.5 text-xs font-semibold text-white hover:border-[#C8F542]/50"
                  >
                    {modalCopiedKey === "link" ? (
                      <>
                        <Check className="h-4 w-4 text-[#C8F542]" />
                        ¡Link copiado!
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 text-[#C8F542]" />
                        Copiar Link Directo
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-between gap-2 border-t border-white/[0.08] pt-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-white/[0.08] bg-[#0F120F] px-4 py-2.5 text-xs font-semibold text-[#9CA39B] hover:text-white"
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = createdStudent.id;
                      setIsModalOpen(false);
                      onEditRoutine(id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8F542] px-4 py-2.5 text-xs font-bold text-[#0A0C0A] hover:bg-[#B7E632]"
                  >
                    <Dumbbell className="h-4 w-4" />
                    Armar Rutina Ahora
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
