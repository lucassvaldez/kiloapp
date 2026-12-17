"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Database,
  Info,
  KeyRound,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MUSCLE_GROUPS } from "@/data/mockData";
import { formatDateShort } from "@/lib/workoutStats";

interface AdminDashboardTabProps {
  onOpenLibrary: () => void;
}

type TrainerFilter = "all" | "active" | "suspended";

export function AdminDashboardTab({ onOpenLibrary }: AdminDashboardTabProps) {
  const {
    trainers,
    students,
    exercises,
    workoutSessions,
    toggleTrainerStatus,
    addTrainerInviteCredits,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TrainerFilter>("all");
  const [showCoverageDetail, setShowCoverageDetail] = useState(false);
  const [creditInputs, setCreditInputs] = useState<Record<string, string>>({});
  const [creditFlash, setCreditFlash] = useState<{
    trainerId: string;
    amount: number;
  } | null>(null);

  const handleSubmitCustomCredits = (
    e: React.FormEvent,
    trainerId: string
  ) => {
    e.preventDefault();
    const parsed = Math.floor(Number(creditInputs[trainerId] ?? ""));
    if (!Number.isFinite(parsed) || parsed <= 0) return;

    addTrainerInviteCredits(trainerId, parsed);
    setCreditInputs((prev) => ({ ...prev, [trainerId]: "" }));
    setCreditFlash({ trainerId, amount: parsed });
    window.setTimeout(() => {
      setCreditFlash((cur) =>
        cur?.trainerId === trainerId && cur?.amount === parsed ? null : cur
      );
    }, 1600);
  };

  // Conteo real de alumnos por entrenador (si el entrenador tiene alumnos en state.students usa ese valor; si no, studentsCount mock)
  const trainerStudentCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const trainer of trainers) {
      const realStudents = students.filter((s) => s.trainerId === trainer.id);
      map.set(
        trainer.id,
        realStudents.length > 0
          ? realStudents.length
          : trainer.studentsCount ?? 0
      );
    }
    return map;
  }, [trainers, students]);

  const metrics = useMemo(() => {
    const activeTrainers = trainers.filter((t) => t.status === "active").length;
    const suspendedTrainers = trainers.length - activeTrainers;
    let totalStudents = 0;
    trainerStudentCountMap.forEach((count) => {
      totalStudents += count;
    });
    const globalExercises = exercises.filter(
      (e) => e.scope === "global"
    ).length;

    return {
      activeTrainers,
      suspendedTrainers,
      totalTrainers: trainers.length,
      totalStudents,
      globalExercises,
      totalSessions: workoutSessions.length,
    };
  }, [trainers, trainerStudentCountMap, exercises, workoutSessions]);

  const filteredTrainers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainers.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.studioName.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q)
      );
    });
  }, [trainers, searchQuery, statusFilter]);

  const globalCoverage = useMemo(() => {
    const globalList = exercises.filter((e) => e.scope === "global");
    return MUSCLE_GROUPS.map((group) => ({
      group,
      count: globalList.filter((e) => e.muscleGroup === group).length,
    }));
  }, [exercises]);

  const coveredGroupsCount = useMemo(
    () => globalCoverage.filter((item) => item.count > 0).length,
    [globalCoverage]
  );
  const coveragePct =
    globalCoverage.length > 0
      ? Math.round((coveredGroupsCount / globalCoverage.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Dashboard de Plataforma
        </h1>
        <p className="mt-1 text-sm text-[#ACB7B4]">
          Control global de entrenadores B2B, volumen de alumnos y biblioteca
          base.
        </p>
      </div>

      {/* 4 KPIs Generales de alto contraste */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[24px] bg-[#C8F542] p-4 text-[#0A0C0A] shadow-[0_10px_28px_rgba(200,245,66,0.16)]">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0A0C0A]/75">
            <span>Entrenadores Activos</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542] shadow-sm">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-[#0A0C0A]">
            {metrics.activeTrainers}{" "}
            <span className="text-sm font-semibold text-[#0A0C0A]/65">
              / {metrics.totalTrainers}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#0A0C0A]/75">
            {metrics.suspendedTrainers} suspendido(s)
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 text-white shadow-lg">
          <div className="flex items-center justify-between gap-2 text-xs text-[#ACB7B4]">
            <span>Alumnos Totales</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#272F2F] text-[#C8F542]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-[#C8F542]">
            {metrics.totalStudents}
          </p>
          <p className="mt-0.5 text-[11px] text-[#85928E]">
            Distribuido entre estudios
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-[#161A19] p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#ACB7B4]">
            <span>Biblioteca Base Global</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#222726] text-[#C8F542]">
              <Database className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {metrics.globalExercises}
          </p>
          <p className="mt-0.5 text-[11px] text-[#85928E]">
            Ejercicios precargados
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-[#161A19] p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#ACB7B4]">
            <span>Sesiones Registradas</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#222726] text-[#C8F542]">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {metrics.totalSessions}
          </p>
          <p className="mt-0.5 text-[11px] text-[#85928E]">
            Actividad global en vivo
          </p>
        </div>
      </div>

      {/* Tabla de Entrenadores Registrados */}
      <section className="space-y-4">
        {/* Encabezado limpio separado de la barra de controles */}
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
              Gestión B2B
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-white">
              Entrenadores Registrados
            </h2>
            <p className="mt-1 text-xs text-[#ACB7B4]">
              Usá el interruptor para activar o suspender el acceso de cada
              entrenador.
            </p>
          </div>

          <span className="tabular-nums shrink-0 rounded-full border border-white/[0.12] bg-[#1E2424] px-3 py-1.5 text-xs font-bold text-white">
            {filteredTrainers.length}{" "}
            <span className="font-medium text-[#85928E]">
              / {metrics.totalTrainers}
            </span>
          </span>
        </div>

        {/* Buscador + Filtros balanceados en cápsula */}
        <div className="space-y-2.5 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-3.5 lg:flex lg:items-center lg:justify-between lg:gap-3 lg:space-y-0">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar entrenador, email o estudio..."
              className="h-11 w-full rounded-full border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#85928E] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] p-1.5 lg:w-auto lg:shrink-0">
            {(
              [
                {
                  key: "all",
                  label: "Todos",
                  count: metrics.totalTrainers,
                },
                {
                  key: "active",
                  label: "Activos",
                  count: metrics.activeTrainers,
                },
                {
                  key: "suspended",
                  label: "Suspendidos",
                  count: metrics.suspendedTrainers,
                },
              ] as const
            ).map((f) => {
              const isSelected = statusFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-bold transition-colors sm:px-3.5 ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#ACB7B4] hover:text-white"
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      isSelected
                        ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                        : "bg-[#1E2424] text-[#85928E]"
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredTrainers.length === 0 ? (
          <div className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-10 text-center">
            <Users className="mx-auto mb-2.5 h-8 w-8 text-[#85928E]" />
            <p className="text-sm font-bold text-white">
              No hay entrenadores con ese filtro
            </p>
            <p className="mt-1 text-xs text-[#ACB7B4]">
              Probá limpiando el buscador o seleccionando otro estado.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#C8F542] px-4 py-2 text-xs font-bold text-[#0A0C0A] hover:bg-[#B7E632]"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            {/* Tabla Desktop */}
            <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.12] bg-[#1E2424] md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.12] bg-[#141919] text-xs uppercase tracking-wider text-[#85928E]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Entrenador</th>
                    <th className="px-4 py-3.5 font-semibold">
                      Estudio / Especialidad
                    </th>
                    <th className="px-4 py-3.5 font-semibold">Alumnos</th>
                    <th className="px-4 py-3.5 font-semibold">Cupos</th>
                    <th className="px-4 py-3.5 font-semibold">Alta</th>
                    <th className="px-4 py-3.5 font-semibold">Estado</th>
                    <th className="px-5 py-3.5 text-right font-semibold">
                      Activo / Suspendido
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {filteredTrainers.map((trainer) => {
                    const isActive = trainer.status === "active";
                    const count = trainerStudentCountMap.get(trainer.id) ?? 0;

                    return (
                      <tr
                        key={trainer.id}
                        className="transition-colors hover:bg-[#272F2F]/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isActive
                                  ? "bg-[#C8F542]/15 text-[#C8F542]"
                                  : "bg-zinc-800 text-[#85928E]"
                              }`}
                            >
                              {trainer.avatarInitials}
                            </div>
                            <div>
                              <p className="font-semibold text-white">
                                {trainer.name}
                              </p>
                              <p className="text-xs text-[#ACB7B4]">
                                {trainer.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-medium text-[#F7F9F5]">
                            {trainer.studioName}
                          </p>
                          <p className="text-xs text-[#85928E]">
                            {trainer.specialty}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <span className="tabular-nums font-semibold text-white">
                            {count}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          {(() => {
                            const rawCredit = creditInputs[trainer.id] ?? "";
                            const parsedCredit = Math.floor(Number(rawCredit));
                            const isValidCredit =
                              Number.isFinite(parsedCredit) && parsedCredit > 0;
                            const hasFlashed =
                              creditFlash?.trainerId === trainer.id;
                            return (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums inline-flex items-center gap-1 text-xs font-bold text-[#C8F542]">
                                  <KeyRound className="h-3.5 w-3.5" />
                                  {trainer.inviteCredits ?? 0}
                                </span>
                                <form
                                  onSubmit={(e) =>
                                    handleSubmitCustomCredits(e, trainer.id)
                                  }
                                  className="inline-flex items-center gap-1.5"
                                >
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={999}
                                    value={rawCredit}
                                    onChange={(e) =>
                                      setCreditInputs((prev) => ({
                                        ...prev,
                                        [trainer.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Cant."
                                    aria-label={`Cupos a cargar a ${trainer.name}`}
                                    className="tabular-nums h-8 w-16 rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-2 text-center text-xs font-bold text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                                  />
                                  <button
                                    type="submit"
                                    disabled={!isValidCredit}
                                    className="h-8 rounded-xl bg-[#C8F542] px-2.5 text-[11px] font-extrabold text-[#0A0C0A] transition-colors hover:bg-[#B7E632] disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    Cargar
                                  </button>
                                </form>
                                {hasFlashed && creditFlash && (
                                  <span className="animate-kilo-pop rounded-full bg-[#C8F542]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#C8F542]">
                                    +{creditFlash.amount} ✓
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        <td className="px-4 py-4 text-xs text-[#ACB7B4]">
                          {formatDateShort(trainer.joinedAt)}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              isActive
                                ? "bg-[#C8F542]/15 text-[#C8F542]"
                                : "bg-red-500/15 text-red-400"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isActive ? "bg-[#C8F542]" : "bg-red-400"
                              }`}
                            />
                            {isActive ? "Activo" : "Suspendido"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isActive}
                            aria-label={`Cambiar estado de ${trainer.name}`}
                            onClick={() => toggleTrainerStatus(trainer.id)}
                            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                              isActive
                                ? "border-[#C8F542] bg-[#C8F542]"
                                : "border-[#3F3F46] bg-[#0A0C0A]"
                            }`}
                          >
                            <span
                              className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                                isActive
                                  ? "translate-x-6 bg-[#0A0C0A]"
                                  : "translate-x-1 bg-[#85928E]"
                              }`}
                            />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tarjetas Mobile / Tablet con 3 niveles claros */}
            <div className="space-y-3 md:hidden">
              {filteredTrainers.map((trainer) => {
                const isActive = trainer.status === "active";
                const count = trainerStudentCountMap.get(trainer.id) ?? 0;

                return (
                  <div
                    key={trainer.id}
                    className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 space-y-3"
                  >
                    {/* Nivel 1: Identidad */}
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          isActive
                            ? "bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-zinc-800 text-[#85928E]"
                        }`}
                      >
                        {trainer.avatarInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-white">
                          {trainer.name}
                        </p>
                        <p className="truncate text-xs text-[#ACB7B4]">
                          {trainer.studioName} · {trainer.email}
                        </p>
                      </div>
                    </div>

                    {/* Nivel 2: Contexto en franja secundaria */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2.5 text-xs">
                        <span className="truncate font-medium text-[#F7F9F5]">
                          {trainer.specialty}
                        </span>
                        <span className="tabular-nums shrink-0 font-bold text-[#C8F542]">
                          {count} {count === 1 ? "alumno" : "alumnos"}
                        </span>
                      </div>

                      {(() => {
                        const rawCredit = creditInputs[trainer.id] ?? "";
                        const parsedCredit = Math.floor(Number(rawCredit));
                        const isValidCredit =
                          Number.isFinite(parsedCredit) && parsedCredit > 0;
                        const hasFlashed =
                          creditFlash?.trainerId === trainer.id;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#ACB7B4]">
                                <KeyRound className="h-3.5 w-3.5 text-[#C8F542]" />
                                Cupos:{" "}
                                <strong className="tabular-nums text-white">
                                  {trainer.inviteCredits ?? 0}
                                </strong>
                              </span>
                              {hasFlashed && creditFlash && (
                                <span className="animate-kilo-pop rounded-full bg-[#C8F542]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#C8F542]">
                                  +{creditFlash.amount} ✓
                                </span>
                              )}
                            </div>
                            <form
                              onSubmit={(e) =>
                                handleSubmitCustomCredits(e, trainer.id)
                              }
                              className="flex items-center gap-1.5"
                            >
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={999}
                                value={rawCredit}
                                onChange={(e) =>
                                  setCreditInputs((prev) => ({
                                    ...prev,
                                    [trainer.id]: e.target.value,
                                  }))
                                }
                                placeholder="Cant."
                                aria-label={`Cupos a cargar a ${trainer.name}`}
                                className="tabular-nums h-9 w-20 rounded-xl border border-white/[0.12] bg-[#141919] px-2.5 text-center text-xs font-bold text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                              />
                              <button
                                type="submit"
                                disabled={!isValidCredit}
                                className="h-9 rounded-xl bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] transition-colors hover:bg-[#B7E632] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Cargar
                              </button>
                            </form>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Nivel 3: Estado y Switch */}
                    <div className="flex items-center justify-between pt-0.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          isActive
                            ? "bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-red-500/15 text-red-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isActive ? "bg-[#C8F542]" : "bg-red-400"
                          }`}
                        />
                        {isActive ? "Activo" : "Suspendido"}
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        aria-label={`Cambiar estado de ${trainer.name}`}
                        onClick={() => toggleTrainerStatus(trainer.id)}
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                          isActive
                            ? "border-[#C8F542] bg-[#C8F542]"
                            : "border-[#3F3F46] bg-[#0A0C0A]"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                            isActive
                              ? "translate-x-6 bg-[#0A0C0A]"
                              : "translate-x-1 bg-[#85928E]"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#141919] px-4 py-3 text-xs text-[#ACB7B4]">
          <Info className="h-4 w-4 shrink-0 text-[#C8F542]" />
          <span>
            Si suspendés a un entrenador (ej: <strong className="text-white">ernesto@kiloapp.fit</strong>),
            el formulario de Login bloqueará su acceso hasta volver a activarlo.
          </span>
        </div>
      </section>

      {/* Cobertura de Biblioteca Base Global */}
      <section className="space-y-3.5 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
              Biblioteca Global
            </p>
            <h2 className="mt-0.5 text-base font-extrabold text-white">
              Cobertura de Ejercicios
            </h2>
            <p className="mt-0.5 text-xs text-[#ACB7B4]">
              Precargados para todos los entrenadores.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="tabular-nums text-2xl font-extrabold leading-none text-[#C8F542]">
              {metrics.globalExercises}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#85928E]">
              ejercicios
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#F7F9F5]">
              Grupos musculares cubiertos
            </span>
            <span className="tabular-nums font-bold text-[#C8F542]">
              {coveredGroupsCount}/{globalCoverage.length}{" "}
              <span className="text-[#ACB7B4]">({coveragePct}%)</span>
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#1E2424]">
            <div
              className="h-full rounded-full bg-[#C8F542] transition-all duration-300"
              style={{ width: `${coveragePct}%` }}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCoverageDetail((prev) => !prev)}
            className="mt-3 flex w-full items-center justify-between border-t border-white/[0.06] pt-2.5 text-xs font-semibold text-[#ACB7B4] transition-colors hover:text-white"
          >
            <span>
              {showCoverageDetail
                ? "Ocultar detalle por músculo"
                : "Ver detalle por músculo"}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#C8F542] transition-transform duration-200 ${
                showCoverageDetail ? "rotate-180" : ""
              }`}
            />
          </button>

          {showCoverageDetail && (
            <div className="animate-kilo-slide-down mt-2.5 divide-y divide-white/[0.06] border-t border-white/[0.08] pt-1">
              {globalCoverage.map((item) => (
                <div
                  key={item.group}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <span className="font-medium text-[#F7F9F5]">
                    {item.group}
                  </span>
                  <span
                    className={`tabular-nums font-bold ${
                      item.count === 0 ? "text-amber-300" : "text-[#C8F542]"
                    }`}
                  >
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenLibrary}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.18)] transition-colors hover:bg-[#B7E632] active:scale-[0.98]"
        >
          <span>Gestionar Biblioteca Global</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
