"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Dumbbell,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface TrainerRoutineBuilderTabProps {
  selectedStudentId: string;
  onSelectStudentId: (studentId: string) => void;
}

export function TrainerRoutineBuilderTab({
  selectedStudentId,
  onSelectStudentId,
}: TrainerRoutineBuilderTabProps) {
  const {
    activeTrainer,
    students,
    routines,
    routineTemplates,
    deleteRoutineTemplate,
    applyTemplateToStudent,
  } = useApp();

  const [appliedTemplateName, setAppliedTemplateName] = useState<string | null>(
    null
  );

  const trainerTemplates = useMemo(
    () =>
      routineTemplates.filter(
        (t) => t.trainerId === activeTrainer?.id || t.trainerId === "trainer-1"
      ),
    [routineTemplates, activeTrainer]
  );

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const activeStudent = useMemo(
    () =>
      trainerStudents.find((s) => s.id === selectedStudentId) ??
      trainerStudents[0],
    [trainerStudents, selectedStudentId]
  );

  const currentRoutine = useMemo(() => {
    if (!activeStudent) return undefined;
    return (
      routines.find((r) => r.id === activeStudent.currentRoutineId) ??
      routines.find((r) => r.studentId === activeStudent.id)
    );
  }, [activeStudent, routines]);

  const totalExercisesCount = useMemo(
    () =>
      currentRoutine
        ? currentRoutine.days.reduce((acc, d) => acc + d.exercises.length, 0)
        : 0,
    [currentRoutine]
  );

  if (!activeStudent) {
    return (
      <div className="rounded-2xl border border-white/[0.12] bg-[#1E2424] p-10 text-center">
        <Dumbbell className="mx-auto mb-2 h-8 w-8 text-[#C8F542]" />
        <p className="text-sm font-semibold text-white">
          Todavía no tenés alumnos para asignar rutinas
        </p>
      </div>
    );
  }

  const handleApplyTemplate = (templateId: string, templateName: string) => {
    const res = applyTemplateToStudent(activeStudent.id, templateId);
    if (res) {
      setAppliedTemplateName(templateName);
      window.setTimeout(() => {
        setAppliedTemplateName((cur) => (cur === templateName ? null : cur));
      }, 2400);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado + CTA principal Crear rutina + */}
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            Planificación · {activeTrainer?.studioName ?? "KiloApp Coach"}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Constructor de Rutinas
          </h1>
          <p className="mt-1 text-xs text-[#ACB7B4] sm:text-sm">
            Creá una rutina nueva, editá el plan vigente o aplicá una plantilla.
          </p>
        </div>

        <Link
          href={`/trainer/routines/editor?student=${activeStudent.id}&mode=new`}
          className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-5 pr-2 text-base font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632] active:scale-[0.99]"
        >
          <span>Crear rutina</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:scale-105">
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </span>
        </Link>

        {/* Selector de alumno */}
        <div className="flex items-center gap-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A]">
            {activeStudent.avatarInitials}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <label
              htmlFor="builder-student-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#ACB7B4]"
            >
              Alumno seleccionado
            </label>
            <select
              id="builder-student-select"
              value={activeStudent.id}
              onChange={(e) => onSelectStudentId(e.target.value)}
              className="w-full min-w-0 truncate rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#C8F542] sm:text-sm"
            >
              {trainerStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.goal}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Resumen de la rutina actual del alumno + acceso al editor */}
      <section className="space-y-3.5 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
              Rutina actual de {activeStudent.name.split(" ")[0]}
            </p>
            <h2 className="mt-0.5 truncate text-base font-extrabold text-white sm:text-lg">
              {currentRoutine?.name ?? "Sin rutina asignada"}
            </h2>
            {currentRoutine?.description && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#ACB7B4]">
                {currentRoutine.description}
              </p>
            )}
          </div>

          {currentRoutine && (
            <div className="shrink-0 rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-right">
              <p className="tabular-nums text-sm font-extrabold text-[#C8F542]">
                {currentRoutine.days.length}{" "}
                {currentRoutine.days.length === 1 ? "día" : "días"}
              </p>
              <p className="tabular-nums text-[10px] font-semibold text-[#85928E]">
                {totalExercisesCount} ejercicios
              </p>
            </div>
          )}
        </div>

        <Link
          href={`/trainer/routines/editor?student=${activeStudent.id}`}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#0A0C0A] text-xs font-extrabold text-white transition-colors hover:border-[#C8F542]/60 hover:text-[#C8F542]"
        >
          <Pencil className="h-3.5 w-3.5 text-[#C8F542]" />
          {currentRoutine ? "Editar rutina actual" : "Armar primera rutina"}
        </Link>
      </section>

      {/* Plantillas reutilizables clonables en 1 clic */}
      <section className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#C8F542]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Plantillas Reutilizables ({trainerTemplates.length})
            </h2>
          </div>
          {appliedTemplateName ? (
            <span className="animate-kilo-pop inline-flex items-center gap-1 rounded-full bg-[#C8F542]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
              <Check className="h-3 w-3" />
              Aplicada: {appliedTemplateName}
            </span>
          ) : (
            <span className="text-[11px] text-[#85928E]">
              Cloná una rutina base en 1 clic sobre{" "}
              {activeStudent.name.split(" ")[0]}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {trainerTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between gap-2.5 rounded-2xl border border-white/[0.12] bg-[#141919] p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[#C8F542]/12 px-2 py-0.5 text-[10px] font-bold text-[#C8F542]">
                    {tpl.goalTag} · {tpl.days.length} días
                  </span>
                  {trainerTemplates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteRoutineTemplate(tpl.id)}
                      aria-label={`Eliminar plantilla ${tpl.name}`}
                      className="rounded-lg p-1 text-[#85928E] hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1.5 truncate text-xs font-bold text-white">
                  {tpl.name}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-[#ACB7B4]">
                  {tpl.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleApplyTemplate(tpl.id, tpl.name)}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#C8F542]/40 bg-[#1E2424] text-xs font-bold text-[#C8F542] transition-all hover:bg-[#C8F542] hover:text-[#0A0C0A] active:scale-[0.98]"
              >
                <Copy className="h-3.5 w-3.5" />
                Aplicar en 1 clic
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
