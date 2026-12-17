"use client";

import React, { Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Dumbbell } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { RoutineEditorForm } from "@/components/trainer/RoutineEditorForm";
import { Routine } from "@/types";

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function RoutineEditorPageInner() {
  const searchParams = useSearchParams();
  const studentParam = searchParams.get("student");
  const modeParam = searchParams.get("mode");
  const isNewMode = modeParam === "new";

  const {
    activeTrainer,
    students,
    routines,
    exercises,
    saveRoutine,
    saveRoutineTemplate,
    isHydrated,
  } = useApp();

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const activeStudent = useMemo(
    () =>
      trainerStudents.find((s) => s.id === studentParam) ?? trainerStudents[0],
    [trainerStudents, studentParam]
  );

  const visibleExercises = useMemo(
    () =>
      exercises.filter(
        (ex) =>
          ex.scope === "global" ||
          ex.createdByTrainerId === activeTrainer?.id ||
          ex.createdByTrainerId === "trainer-1"
      ),
    [exercises, activeTrainer]
  );

  const baseRoutine = useMemo<Routine | null>(() => {
    if (!activeStudent) return null;
    const routineId =
      activeStudent.currentRoutineId || `routine-${activeStudent.id}`;

    if (!isNewMode) {
      const existing = routines.find((r) => r.id === routineId);
      if (existing) return existing;
    }

    return {
      id: routineId,
      studentId: activeStudent.id,
      trainerId: activeTrainer?.id ?? "trainer-1",
      name: isNewMode ? "Nueva Rutina" : "Rutina Personalizada",
      description: isNewMode ? "" : "Planificación personalizada en KiloApp.",
      updatedAt: getTodayIso(),
      days: [
        {
          id: `day-${activeStudent.id}-1`,
          dayNumber: 1,
          name: "Día 1 · Principal",
          focus: "Fuerza e Hipertrofia",
          bodyFocus: "full_body",
          exercises: [],
        },
      ],
    };
  }, [activeStudent, routines, activeTrainer, isNewMode]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#0A0C0A] text-[#F7F9F5]">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
          <div className="h-14 animate-pulse rounded-2xl bg-[#1E2424]" />
          <div className="h-64 animate-pulse rounded-[26px] bg-[#1E2424]" />
        </div>
      </div>
    );
  }

  if (!activeStudent || !baseRoutine) {
    return (
      <div className="min-h-screen bg-[#0A0C0A] px-4 py-12 text-[#F7F9F5]">
        <div className="mx-auto max-w-md rounded-2xl border border-white/[0.12] bg-[#1E2424] p-8 text-center">
          <Dumbbell className="mx-auto mb-3 h-9 w-9 text-[#C8F542]" />
          <h1 className="text-base font-bold text-white">
            Sin alumnos disponibles
          </h1>
          <p className="mt-1 text-xs text-[#ACB7B4]">
            Primero da de alta un alumno para poder crear su rutina.
          </p>
          <Link
            href="/trainer"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#C8F542] px-5 text-xs font-extrabold text-[#0A0C0A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al Panel
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#1E2424] text-[#F7F9F5]">
      <header className="sticky top-0 z-30 bg-[#1E2424]/95 backdrop-blur-xl">
        <div className="mx-auto grid h-[88px] max-w-6xl grid-cols-[44px_1fr_44px] items-center gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href={`/trainer?section=routines&student=${activeStudent.id}`}
            aria-label="Volver al Constructor de Rutinas"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#272F2F] text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <div className="min-w-0 text-center">
            <span className="inline-block rounded-full bg-[#C8F542] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0C0A]">
              {isNewMode ? "Crear Rutina" : "Editar Rutina"}
            </span>
            <h1 className="mt-0.5 truncate text-sm font-extrabold text-white">
              {activeStudent.name}
            </h1>
          </div>

          <div aria-hidden="true" className="h-11 w-11 shrink-0" />
        </div>
      </header>

      <main className="flex-1 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-20 pt-6 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)] sm:px-6 lg:px-8">
        <div className="animate-kilo-fade-up mx-auto max-w-6xl">
          <RoutineEditorForm
            key={`${baseRoutine.id}-${isNewMode ? "new" : baseRoutine.updatedAt}`}
            baseRoutine={baseRoutine}
            exercises={visibleExercises}
            onSave={saveRoutine}
            onSaveTemplate={saveRoutineTemplate}
          />
        </div>
      </main>
    </div>
  );
}

export default function RoutineEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0C0A] px-4 py-6">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="h-14 animate-pulse rounded-2xl bg-[#1E2424]" />
            <div className="h-64 animate-pulse rounded-[26px] bg-[#1E2424]" />
          </div>
        </div>
      }
    >
      <RoutineEditorPageInner />
    </Suspense>
  );
}
