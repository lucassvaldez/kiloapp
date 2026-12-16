"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Dumbbell,
  PlayCircle,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MUSCLE_GROUPS } from "@/data/mockData";
import {
  ROUTINE_BODY_FOCUS_OPTIONS,
  inferRoutineBodyFocus,
} from "@/lib/routineImages";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import {
  Exercise,
  MuscleGroup,
  Routine,
  RoutineBodyFocus,
  RoutineDay,
} from "@/types";

interface TrainerRoutineBuilderTabProps {
  selectedStudentId: string;
  onSelectStudentId: (studentId: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function TrainerRoutineBuilderTab({
  selectedStudentId,
  onSelectStudentId,
}: TrainerRoutineBuilderTabProps) {
  const { activeTrainer, students, routines, exercises, saveRoutine } =
    useApp();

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

  const baseRoutine = useMemo<Routine | null>(() => {
    if (!activeStudent) return null;
    const found = routines.find((r) => r.id === activeStudent.currentRoutineId);
    if (found) return found;
    return {
      id: activeStudent.currentRoutineId || `routine-${activeStudent.id}`,
      studentId: activeStudent.id,
      trainerId: activeTrainer?.id ?? "trainer-1",
      name: `Rutina · ${activeStudent.name}`,
      description: "Planificación personalizada en KiloApp.",
      updatedAt: "2026-12-16",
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
  }, [activeStudent, routines, activeTrainer]);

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

  if (!activeStudent || !baseRoutine) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#151815] p-10 text-center">
        <Dumbbell className="mx-auto mb-2 h-8 w-8 text-[#C8F542]" />
        <p className="text-sm font-semibold text-white">
          Todavía no tenés alumnos para asignar rutinas
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Encabezado + Selector de Alumno sin desbordes */}
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            Planificación · {activeTrainer?.studioName ?? "KiloApp Coach"}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Constructor de Rutinas
          </h1>
          <p className="mt-1 text-xs text-[#9CA39B] sm:text-sm">
            Organizá días, ejercicios, series, repeticiones y descansos.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-[24px] border border-white/[0.08] bg-[#151815] p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A]">
            {activeStudent.avatarInitials}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <label
              htmlFor="builder-student-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#9CA39B]"
            >
              Editando rutina de
            </label>
            <select
              id="builder-student-select"
              value={activeStudent.id}
              onChange={(e) => onSelectStudentId(e.target.value)}
              className="w-full min-w-0 truncate rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#C8F542] sm:text-sm"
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

      <RoutineEditorForm
        key={`${baseRoutine.id}-${baseRoutine.updatedAt}`}
        baseRoutine={baseRoutine}
        exercises={visibleExercises}
        onSave={saveRoutine}
      />
    </div>
  );
}

interface RoutineEditorFormProps {
  baseRoutine: Routine;
  exercises: Exercise[];
  onSave: (routine: Routine) => void;
}

function RoutineEditorForm({
  baseRoutine,
  exercises,
  onSave,
}: RoutineEditorFormProps) {
  const [draft, setDraft] = useState<Routine>(() =>
    structuredClone(baseRoutine)
  );
  const [activeDayId, setActiveDayId] = useState<string>(
    () => baseRoutine.days[0]?.id ?? ""
  );
  const [isDirty, setIsDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Filtros del selector derecho de biblioteca
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerGroup, setPickerGroup] = useState<MuscleGroup | "all">("all");
  const [pickerScope, setPickerScope] = useState<"all" | "global" | "trainer">(
    "all"
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const activeDay = useMemo(
    () => draft.days.find((d) => d.id === activeDayId) ?? draft.days[0],
    [draft.days, activeDayId]
  );

  const filteredPickerExercises = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (pickerGroup !== "all" && ex.muscleGroup !== pickerGroup) return false;
      if (pickerScope !== "all" && ex.scope !== pickerScope) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q)
      );
    });
  }, [exercises, pickerSearch, pickerGroup, pickerScope]);

  const mutateDraft = (updater: (prev: Routine) => Routine) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setJustSaved(false);
  };

  const handleAddDay = () => {
    const nextNumber = draft.days.length + 1;
    const newDay: RoutineDay = {
      id: `day-${Date.now()}`,
      dayNumber: nextNumber,
      name: `Día ${nextNumber} · Nuevo`,
      focus: "Bloque de Entrenamiento",
      bodyFocus: "full_body",
      exercises: [],
    };
    mutateDraft((prev) => ({
      ...prev,
      days: [...prev.days, newDay],
    }));
    setActiveDayId(newDay.id);
  };

  const handleRemoveDay = (dayId: string) => {
    if (draft.days.length <= 1) return;
    const remaining = draft.days
      .filter((d) => d.id !== dayId)
      .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
    mutateDraft((prev) => ({ ...prev, days: remaining }));
    if (activeDayId === dayId && remaining[0]) {
      setActiveDayId(remaining[0].id);
    }
  };

  const updateActiveDayField = (
    patch: Partial<Pick<RoutineDay, "name" | "focus" | "bodyFocus">>
  ) => {
    if (!activeDay) return;
    mutateDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === activeDay.id ? { ...d, ...patch } : d)),
    }));
  };

  const addExerciseToDay = (exerciseId: string) => {
    if (!activeDay) return;
    mutateDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== activeDay.id) return d;
        return {
          ...d,
          exercises: [
            ...d.exercises,
            {
              id: `re-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              exerciseId,
              sets: 3,
              repRange: "8-12",
              restSeconds: 90,
            },
          ],
        };
      }),
    }));
  };

  const updateDayExercise = (
    itemId: string,
    patch: Partial<{
      sets: number;
      repRange: string;
      restSeconds: number;
      notes: string;
    }>
  ) => {
    if (!activeDay) return;
    mutateDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== activeDay.id) return d;
        return {
          ...d,
          exercises: d.exercises.map((item) =>
            item.id === itemId ? { ...item, ...patch } : item
          ),
        };
      }),
    }));
  };

  const removeDayExercise = (itemId: string) => {
    if (!activeDay) return;
    mutateDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== activeDay.id) return d;
        return {
          ...d,
          exercises: d.exercises.filter((item) => item.id !== itemId),
        };
      }),
    }));
  };

  const moveDayExercise = (index: number, direction: -1 | 1) => {
    if (!activeDay) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= activeDay.exercises.length) return;
    mutateDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== activeDay.id) return d;
        const copy = d.exercises.slice();
        const [moved] = copy.splice(index, 1);
        copy.splice(targetIdx, 0, moved);
        return { ...d, exercises: copy };
      }),
    }));
  };

  const handleSave = () => {
    const updated: Routine = {
      ...draft,
      updatedAt: getTodayIso(),
    };
    onSave(updated);
    setIsDirty(false);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Cabecera de rutina + Acciones 50%-50% + Gestor de Días */}
      <div className="space-y-4 rounded-[26px] border border-white/[0.08] bg-[#151815] p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Nombre de la rutina
            </label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) =>
                mutateDraft((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#C8F542]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Descripción / Objetivo del bloque
            </label>
            <textarea
              rows={2}
              value={draft.description}
              onChange={(e) =>
                mutateDraft((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              className="min-h-[58px] w-full resize-y rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-xs leading-relaxed text-white outline-none transition-all duration-200 focus:min-h-[96px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20 sm:text-sm"
            />
          </div>
        </div>

        {/* Acciones 50%-50%: Guardar Rutina + Agregar Día */}
        <div className="space-y-2">
          {isDirty && (
            <p className="text-center text-xs font-semibold text-amber-400 sm:text-left">
              Tenés cambios sin guardar en esta rutina
            </p>
          )}
          <div className="grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-3 text-xs font-extrabold transition-colors sm:text-sm ${
                justSaved
                  ? "border border-[#C8F542] bg-[#C8F542]/20 text-[#C8F542]"
                  : "bg-[#C8F542] text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.2)] hover:bg-[#B7E632]"
              }`}
            >
              {justSaved ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span className="truncate">¡Guardada!</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 shrink-0" />
                  <span className="truncate">Guardar Rutina</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleAddDay}
              className="inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-[#0A0C0A] px-3 text-xs font-bold text-white transition-colors hover:border-[#C8F542]/60 hover:text-[#C8F542] sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0 text-[#C8F542]" />
              <span className="truncate">Agregar Día</span>
            </button>
          </div>
        </div>

        {/* Gestor de Días jerarquizado */}
        <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Días de la rutina ({draft.days.length})
            </span>
            <span className="text-[11px] text-[#697068]">
              Tocá un día para editarlo
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            {draft.days.map((day) => {
              const isSelected = activeDay?.id === day.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setActiveDayId(day.id)}
                  className={`flex h-11 flex-col items-center justify-center rounded-2xl px-3 text-xs font-extrabold transition-all sm:flex-row sm:gap-1.5 sm:px-4 ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A] shadow-sm"
                      : "border border-white/[0.08] bg-[#0A0C0A] text-[#9CA39B] hover:text-white"
                  }`}
                >
                  <span>Día {day.dayNumber}</span>
                  <span
                    className={`tabular-nums text-[10px] font-bold ${
                      isSelected ? "text-[#0A0C0A]/75" : "text-[#697068]"
                    }`}
                  >
                    {day.exercises.length} ej.
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editor en 2 Columnas: Día Activo vs Biblioteca */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Columna izquierda: Ejercicios del Día */}
        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#151815] p-5 xl:col-span-7">
          {activeDay && (
            <>
              <div className="space-y-3 border-b border-white/[0.08] pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#9CA39B]">
                        Título del Día
                      </label>
                      <textarea
                        rows={1}
                        value={activeDay.name}
                        onChange={(e) =>
                          updateActiveDayField({ name: e.target.value })
                        }
                        className="min-h-[42px] w-full resize-y rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-sm font-bold leading-snug text-white outline-none transition-all duration-200 focus:min-h-[72px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#9CA39B]">
                        Enfoque / Músculos
                      </label>
                      <textarea
                        rows={1}
                        value={activeDay.focus}
                        onChange={(e) =>
                          updateActiveDayField({ focus: e.target.value })
                        }
                        className="min-h-[42px] w-full resize-y rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-sm leading-snug text-white outline-none transition-all duration-200 focus:min-h-[72px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
                      />
                    </div>
                  </div>

                  {draft.days.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDay(activeDay.id)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 self-end rounded-xl border border-white/[0.08] bg-[#0F120F] px-3 py-2 text-xs font-medium text-[#697068] hover:border-red-500/40 hover:text-red-400 sm:mt-5 sm:self-start"
                      title="Eliminar este día"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar Día
                    </button>
                  )}
                </div>

                {/* Desplegable de Parte del Cuerpo */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="day-body-focus"
                    className="block text-[11px] font-medium text-[#9CA39B]"
                  >
                    Parte del cuerpo principal
                  </label>
                  <select
                    id="day-body-focus"
                    value={inferRoutineBodyFocus(activeDay)}
                    onChange={(e) =>
                      updateActiveDayField({
                        bodyFocus: e.target.value as RoutineBodyFocus,
                      })
                    }
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#C8F542] sm:text-sm"
                  >
                    {ROUTINE_BODY_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeDay.exercises.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#0F120F] p-8 text-center">
                  <Dumbbell className="mx-auto mb-2 h-7 w-7 text-[#697068]" />
                  <p className="text-sm font-semibold text-white">
                    Este día no tiene ejercicios todavía
                  </p>
                  <p className="mt-1 text-xs text-[#9CA39B]">
                    Elegí ejercicios desde el panel de la biblioteca para
                    sumarlos aquí.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeDay.exercises.map((item, idx) => {
                    const ex = exerciseMap.get(item.exerciseId);
                    const isVideoOpen = Boolean(openVideoIds[item.id]);
                    const embedUrl = ex
                      ? getYouTubeEmbedUrl(ex.youtubeUrl)
                      : null;

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/[0.08] bg-[#0F120F] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="tabular-nums inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#C8F542]/15 text-[11px] font-bold text-[#C8F542]">
                                {idx + 1}
                              </span>
                              <span className="rounded-full bg-[#1D211D] px-2 py-0.5 text-[10px] font-medium text-[#9CA39B]">
                                {ex?.muscleGroup ?? "General"}
                              </span>
                            </div>
                            <h3 className="mt-1 text-sm font-bold text-white">
                              {ex?.name ?? "Ejercicio"}
                            </h3>
                          </div>

                          <div className="flex items-center gap-1">
                            {embedUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenVideoIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                className={`rounded-lg border p-1.5 transition-colors ${
                                  isVideoOpen
                                    ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                                    : "border-white/[0.08] bg-[#151815] text-[#9CA39B] hover:text-white"
                                }`}
                                title="Ver video de YouTube"
                              >
                                <PlayCircle className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveDayExercise(idx, -1)}
                              className="rounded-lg border border-white/[0.08] bg-[#151815] p-1.5 text-[#9CA39B] disabled:opacity-30 hover:text-white"
                              title="Subir"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeDay.exercises.length - 1}
                              onClick={() => moveDayExercise(idx, 1)}
                              className="rounded-lg border border-white/[0.08] bg-[#151815] p-1.5 text-[#9CA39B] disabled:opacity-30 hover:text-white"
                              title="Bajar"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDayExercise(item.id)}
                              className="rounded-lg border border-white/[0.08] bg-[#151815] p-1.5 text-[#697068] hover:border-red-500/40 hover:text-red-400"
                              title="Quitar ejercicio"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isVideoOpen && embedUrl && (
                          <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                            <iframe
                              src={embedUrl}
                              title={ex?.name ?? "Video"}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        )}

                        <div className="mt-3 grid grid-cols-3 gap-2.5">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#9CA39B]">
                              Series
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={12}
                              value={item.sets}
                              onChange={(e) =>
                                updateDayExercise(item.id, {
                                  sets: Math.max(
                                    1,
                                    parseInt(e.target.value, 10) || 1
                                  ),
                                })
                              }
                              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#C8F542]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#9CA39B]">
                              Reps objetivo
                            </label>
                            <input
                              type="text"
                              value={item.repRange}
                              onChange={(e) =>
                                updateDayExercise(item.id, {
                                  repRange: e.target.value,
                                })
                              }
                              placeholder="8-10"
                              className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#C8F542]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#9CA39B]">
                              Descanso (seg)
                            </label>
                            <input
                              type="number"
                              min={15}
                              step={15}
                              value={item.restSeconds}
                              onChange={(e) =>
                                updateDayExercise(item.id, {
                                  restSeconds: Math.max(
                                    15,
                                    parseInt(e.target.value, 10) || 60
                                  ),
                                })
                              }
                              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#C8F542]"
                            />
                          </div>
                        </div>

                        <div className="mt-3 space-y-1">
                          <label className="block text-[11px] font-medium text-[#9CA39B]">
                            Observaciones para el alumno
                          </label>
                          <textarea
                            rows={2}
                            value={item.notes ?? ""}
                            onChange={(e) =>
                              updateDayExercise(item.id, {
                                notes: e.target.value,
                              })
                            }
                            placeholder="Indicaciones de técnica, RIR, pausas o progresión..."
                            className="min-h-[58px] w-full resize-y rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder-[#52525B] outline-none transition-all duration-200 focus:min-h-[116px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>

        {/* Columna derecha: Selector desde Biblioteca */}
        <aside className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#151815] p-5 xl:col-span-5">
          <h2 className="text-sm font-bold text-white">
            Agregar desde Biblioteca
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA39B]">
            Tocá + Agregar para sumar al {activeDay?.name ?? "día actual"}.
          </p>

          <div className="mt-3 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#697068]" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Filtrar ejercicios..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C0A] py-2 pl-9 pr-3 text-xs text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={pickerGroup}
                onChange={(e) =>
                  setPickerGroup(e.target.value as MuscleGroup | "all")
                }
                className="rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-2 text-xs text-white outline-none focus:border-[#C8F542]"
              >
                <option value="all">Todos los grupos (11)</option>
                {MUSCLE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <select
                value={pickerScope}
                onChange={(e) =>
                  setPickerScope(
                    e.target.value as "all" | "global" | "trainer"
                  )
                }
                className="rounded-xl border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-2 text-xs text-white outline-none focus:border-[#C8F542]"
              >
                <option value="all">Globales + Propios</option>
                <option value="global">Solo Globales</option>
                <option value="trainer">Solo Propios</option>
              </select>
            </div>
          </div>

          <div className="mt-4 max-h-[32rem] space-y-2 overflow-y-auto pr-1">
            {filteredPickerExercises.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0F120F] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {ex.name}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                    <span className="text-[#9CA39B]">{ex.muscleGroup}</span>
                    <span className="text-[#52525B]">·</span>
                    <span
                      className={
                        ex.scope === "trainer"
                          ? "font-medium text-[#C8F542]"
                          : "text-[#697068]"
                      }
                    >
                      {ex.scope === "trainer" ? "Propio" : "Global"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => addExerciseToDay(ex.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#C8F542]/15 px-3 py-1.5 text-xs font-bold text-[#C8F542] transition-colors hover:bg-[#C8F542] hover:text-[#0A0C0A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
