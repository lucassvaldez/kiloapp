"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Database,
  Info,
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
  const { trainers, students, exercises, workoutSessions, toggleTrainerStatus } =
    useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TrainerFilter>("all");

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Dashboard de Plataforma
        </h1>
        <p className="mt-1 text-sm text-[#9CA39B]">
          Control global de entrenadores B2B, volumen de alumnos y biblioteca
          base.
        </p>
      </div>

      {/* 4 KPIs Generales */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between text-xs text-[#9CA39B]">
            <span>Entrenadores Activos</span>
            <ShieldCheck className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {metrics.activeTrainers}{" "}
            <span className="text-sm font-normal text-[#697068]">
              / {metrics.totalTrainers}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#697068]">
            {metrics.suspendedTrainers} suspendido(s)
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between text-xs text-[#9CA39B]">
            <span>Alumnos Totales</span>
            <Users className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-[#C8F542]">
            {metrics.totalStudents}
          </p>
          <p className="mt-0.5 text-[11px] text-[#697068]">
            Distribuido entre estudios
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between text-xs text-[#9CA39B]">
            <span>Biblioteca Base Global</span>
            <Database className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {metrics.globalExercises}
          </p>
          <p className="mt-0.5 text-[11px] text-[#697068]">
            Ejercicios precargados
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between text-xs text-[#9CA39B]">
            <span>Sesiones Registradas</span>
            <Activity className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {metrics.totalSessions}
          </p>
          <p className="mt-0.5 text-[11px] text-[#697068]">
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
            <p className="mt-1 text-xs text-[#9CA39B]">
              Usá el interruptor para activar o suspender el acceso de cada
              entrenador.
            </p>
          </div>

          <span className="tabular-nums shrink-0 rounded-full border border-white/[0.08] bg-[#151815] px-3 py-1.5 text-xs font-bold text-white">
            {filteredTrainers.length}{" "}
            <span className="font-medium text-[#697068]">
              / {metrics.totalTrainers}
            </span>
          </span>
        </div>

        {/* Buscador + Filtros balanceados en cápsula */}
        <div className="space-y-2.5 rounded-[24px] border border-white/[0.08] bg-[#151815] p-3.5 lg:flex lg:items-center lg:justify-between lg:gap-3 lg:space-y-0">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#697068]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar entrenador, email o estudio..."
              className="w-full rounded-full border border-white/[0.08] bg-[#0A0C0A] py-2.5 pl-10 pr-9 text-xs text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542] sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#697068] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.08] bg-[#0A0C0A] p-1 lg:w-auto lg:shrink-0">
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
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-bold transition-colors sm:px-3 sm:text-xs ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#9CA39B] hover:text-white"
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      isSelected
                        ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                        : "bg-[#151815] text-[#697068]"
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
          <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-10 text-center">
            <Users className="mx-auto mb-2.5 h-8 w-8 text-[#697068]" />
            <p className="text-sm font-bold text-white">
              No hay entrenadores con ese filtro
            </p>
            <p className="mt-1 text-xs text-[#9CA39B]">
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
            <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.08] bg-[#151815] md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-[#0F120F] text-xs uppercase tracking-wider text-[#697068]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Entrenador</th>
                    <th className="px-4 py-3.5 font-semibold">
                      Estudio / Especialidad
                    </th>
                    <th className="px-4 py-3.5 font-semibold">Alumnos</th>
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
                        className="transition-colors hover:bg-[#1D211D]/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isActive
                                  ? "bg-[#C8F542]/15 text-[#C8F542]"
                                  : "bg-zinc-800 text-[#697068]"
                              }`}
                            >
                              {trainer.avatarInitials}
                            </div>
                            <div>
                              <p className="font-semibold text-white">
                                {trainer.name}
                              </p>
                              <p className="text-xs text-[#9CA39B]">
                                {trainer.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-medium text-[#F7F9F5]">
                            {trainer.studioName}
                          </p>
                          <p className="text-xs text-[#697068]">
                            {trainer.specialty}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <span className="tabular-nums font-semibold text-white">
                            {count}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-xs text-[#9CA39B]">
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
                                  : "translate-x-1 bg-[#697068]"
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
                    className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-4 space-y-3"
                  >
                    {/* Nivel 1: Identidad */}
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          isActive
                            ? "bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-zinc-800 text-[#697068]"
                        }`}
                      >
                        {trainer.avatarInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-white">
                          {trainer.name}
                        </p>
                        <p className="truncate text-xs text-[#9CA39B]">
                          {trainer.studioName} · {trainer.email}
                        </p>
                      </div>
                    </div>

                    {/* Nivel 2: Contexto en franja secundaria */}
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2.5 text-xs">
                      <span className="truncate font-medium text-[#F7F9F5]">
                        {trainer.specialty}
                      </span>
                      <span className="tabular-nums shrink-0 font-bold text-[#C8F542]">
                        {count} {count === 1 ? "alumno" : "alumnos"}
                      </span>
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
                              : "translate-x-1 bg-[#697068]"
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

        <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0F120F] px-4 py-3 text-xs text-[#9CA39B]">
          <Info className="h-4 w-4 shrink-0 text-[#C8F542]" />
          <span>
            Si suspendés a un entrenador (ej: <strong className="text-white">ernesto@kiloapp.fit</strong>),
            el formulario de Login bloqueará su acceso hasta volver a activarlo.
          </span>
        </div>
      </section>

      {/* Cobertura de Biblioteca Base Global */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#151815] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Cobertura de Biblioteca Base Global
            </h2>
            <p className="text-xs text-[#9CA39B]">
              Distribución de ejercicios precargados disponibles para todos los
              entrenadores.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8F542]/15 px-3.5 py-2 text-xs font-bold text-[#C8F542] transition-colors hover:bg-[#C8F542] hover:text-[#0A0C0A]"
          >
            Gestionar Biblioteca Global
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {globalCoverage.map((item) => (
            <div
              key={item.group}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0F120F] px-3 py-2.5"
            >
              <span className="text-xs font-medium text-[#F7F9F5]">
                {item.group}
              </span>
              <span className="tabular-nums rounded-lg bg-[#C8F542]/15 px-2 py-0.5 text-xs font-bold text-[#C8F542]">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
