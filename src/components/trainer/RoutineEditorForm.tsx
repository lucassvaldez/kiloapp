"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  BookmarkPlus,
  Check,
  Copy,
  Dumbbell,
  Minus,
  PlayCircle,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { MUSCLE_GROUPS } from "@/data/mockData";
import {
  MuscleGroupGraphic,
  TargetMusclesCard,
  summarizeTargetMuscles,
} from "@/components/shared/MuscleGroupGraphic";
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

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const EXERCISE_PRESETS: Array<{
  label: string;
  sets: number;
  repRange: string;
}> = [
  { label: "3×10", sets: 3, repRange: "10" },
  { label: "3×12-15", sets: 3, repRange: "12-15" },
  { label: "4×8-10", sets: 4, repRange: "8-10" },
  { label: "4×6", sets: 4, repRange: "6" },
  { label: "3×8-12", sets: 3, repRange: "8-12" },
];

function stepRepRange(current: string, delta: -1 | 1): string {
  const trimmed = current.trim();
  if (!trimmed) return delta > 0 ? "10" : "8";

  const rangeMatch = trimmed.match(/^(\d+)\s*([-–])\s*(\d+)(.*)$/);
  if (rangeMatch) {
    const low = parseInt(rangeMatch[1], 10);
    const high = parseInt(rangeMatch[3], 10);
    const suffix = rangeMatch[4] ?? "";
    if (delta < 0 && low <= 1) return trimmed;
    return `${low + delta}-${high + delta}${suffix}`;
  }

  const singleMatch = trimmed.match(/^(\d+)(.*)$/);
  if (singleMatch) {
    const val = parseInt(singleMatch[1], 10);
    const suffix = singleMatch[2] ?? "";
    return `${Math.max(1, val + delta)}${suffix}`;
  }

  return current;
}

function formatRestHint(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export interface RoutineEditorFormProps {
  baseRoutine: Routine;
  exercises: Exercise[];
  onSave: (routine: Routine) => void;
  onSaveTemplate: (input: {
    name: string;
    description: string;
    goalTag: string;
    days: RoutineDay[];
  }) => void;
}

export function RoutineEditorForm({
  baseRoutine,
  exercises,
  onSave,
  onSaveTemplate,
}: RoutineEditorFormProps) {
  const [draft, setDraft] = useState<Routine>(() =>
    structuredClone(baseRoutine)
  );
  const [activeDayId, setActiveDayId] = useState<string>(
    () => baseRoutine.days[0]?.id ?? ""
  );
  const [isDirty, setIsDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplGoal, setTplGoal] = useState("Hipertrofia");
  const [tplSavedNotice, setTplSavedNotice] = useState(false);

  // Filtros del selector derecho de biblioteca
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerGroup, setPickerGroup] = useState<MuscleGroup | "all">("all");
  const [pickerScope, setPickerScope] = useState<"all" | "global" | "trainer">(
    "all"
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
  const [justAddedExId, setJustAddedExId] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const activeDay = useMemo(
    () => draft.days.find((d) => d.id === activeDayId) ?? draft.days[0],
    [draft.days, activeDayId]
  );

  const activeDayMuscles = useMemo(
    () => summarizeTargetMuscles(activeDay?.exercises ?? [], exerciseMap),
    [activeDay, exerciseMap]
  );

  const activeDayExerciseCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (!activeDay) return map;
    for (const item of activeDay.exercises) {
      map.set(item.exerciseId, (map.get(item.exerciseId) ?? 0) + 1);
    }
    return map;
  }, [activeDay]);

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

  const handleDuplicateActiveDay = () => {
    if (!activeDay) return;
    const now = Date.now();
    const nextNumber = draft.days.length + 1;
    const baseTitle = activeDay.name.replace(/^Día\s*\d+\s*·?\s*/i, "").trim();
    const duplicatedDay: RoutineDay = {
      id: `day-${now}`,
      dayNumber: nextNumber,
      name: `Día ${nextNumber} · ${baseTitle ? `${baseTitle} (Copia)` : "Copia"}`,
      focus: activeDay.focus,
      bodyFocus: activeDay.bodyFocus ?? "full_body",
      exercises: activeDay.exercises.map((item, idx) => ({
        ...item,
        id: `re-${now}-${idx}-${Math.floor(Math.random() * 1000)}`,
      })),
    };
    mutateDraft((prev) => ({
      ...prev,
      days: [...prev.days, duplicatedDay],
    }));
    setActiveDayId(duplicatedDay.id);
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
    setJustAddedExId(exerciseId);
    window.setTimeout(() => {
      setJustAddedExId((cur) => (cur === exerciseId ? null : cur));
    }, 1100);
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
      <div className="space-y-4 rounded-[26px] border border-white/[0.12] bg-[#1E2424] p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ACB7B4]">
              Nombre de la rutina
            </label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) =>
                mutateDraft((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#C8F542]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ACB7B4]">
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
              placeholder="Ej: Bloque de fuerza base e hipertrofia controlada..."
              className="min-h-[58px] w-full resize-y rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder-[#52525B] outline-none transition-all duration-200 focus:min-h-[96px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20 sm:text-sm"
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
              className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-extrabold transition-all active:scale-[0.98] sm:text-sm ${
                justSaved
                  ? "border border-[#C8F542] bg-[#C8F542]/20 text-[#C8F542]"
                  : "bg-[#C8F542] text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] hover:bg-[#B7E632]"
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
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-white transition-all hover:border-[#C8F542]/60 hover:text-[#C8F542] active:scale-[0.98] sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0 text-[#C8F542]" />
              <span className="truncate">Agregar Día</span>
            </button>
          </div>

          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setTplName(draft.name);
                setShowSaveTemplate((prev) => !prev);
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#141919] px-4 text-xs font-bold text-[#F7F9F5] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-[0.99] sm:text-sm"
            >
              <BookmarkPlus className="h-4 w-4 text-[#C8F542]" />
              Guardar esta rutina como plantilla
            </button>
            {tplSavedNotice && (
              <p className="animate-kilo-pop text-center text-xs font-bold text-[#C8F542]">
                ¡Plantilla guardada para futuros alumnos! ✓
              </p>
            )}
          </div>

          {showSaveTemplate && (
            <div className="animate-kilo-slide-down grid grid-cols-1 gap-2 rounded-2xl border border-[#C8F542]/30 bg-[#141919] p-3 sm:grid-cols-5">
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Nombre de plantilla (ej: PPL 4 días)"
                className="sm:col-span-3 rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#C8F542]"
              />
              <input
                type="text"
                value={tplGoal}
                onChange={(e) => setTplGoal(e.target.value)}
                placeholder="Etiqueta (ej: Fuerza)"
                className="sm:col-span-1 rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-xs text-white outline-none focus:border-[#C8F542]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!tplName.trim()) return;
                  onSaveTemplate({
                    name: tplName,
                    description: draft.description,
                    goalTag: tplGoal || "Personalizada",
                    days: draft.days,
                  });
                  setShowSaveTemplate(false);
                  setTplSavedNotice(true);
                  window.setTimeout(() => setTplSavedNotice(false), 2500);
                }}
                className="sm:col-span-1 rounded-xl bg-[#C8F542] px-3 py-2 text-xs font-extrabold text-[#0A0C0A] hover:bg-[#B7E632]"
              >
                Guardar
              </button>
            </div>
          )}
        </div>

        {/* Gestor de Días jerarquizado */}
        <div className="space-y-2.5 border-t border-white/[0.12] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#ACB7B4]">
              Días de la rutina ({draft.days.length})
            </span>
            <span className="text-[11px] text-[#85928E]">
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
                      : "border border-white/[0.12] bg-[#0A0C0A] text-[#ACB7B4] hover:text-white"
                  }`}
                >
                  <span>Día {day.dayNumber}</span>
                  <span
                    className={`tabular-nums text-[10px] font-bold ${
                      isSelected ? "text-[#0A0C0A]/75" : "text-[#85928E]"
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

      {/* Editor del Día Activo (ancho completo; biblioteca en modal) */}
      <section className="space-y-4 rounded-[26px] border border-white/[0.12] bg-[#1E2424] p-5">
          {activeDay && (
            <>
              <div className="space-y-3 border-b border-white/[0.12] pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#ACB7B4]">
                        Título del Día
                      </label>
                      <textarea
                        rows={1}
                        value={activeDay.name}
                        onChange={(e) =>
                          updateActiveDayField({ name: e.target.value })
                        }
                        className="min-h-[42px] w-full resize-y rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-sm font-bold leading-snug text-white outline-none transition-all duration-200 focus:min-h-[72px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#ACB7B4]">
                        Enfoque / Músculos
                      </label>
                      <textarea
                        rows={1}
                        value={activeDay.focus}
                        onChange={(e) =>
                          updateActiveDayField({ focus: e.target.value })
                        }
                        className="min-h-[42px] w-full resize-y rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2 text-sm leading-snug text-white outline-none transition-all duration-200 focus:min-h-[72px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
                      />
                    </div>
                  </div>

                  <div
                    className={`grid w-full gap-2.5 sm:mt-5 sm:w-auto sm:shrink-0 sm:self-start ${
                      draft.days.length > 1 ? "grid-cols-2" : "grid-cols-1"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleDuplicateActiveDay}
                      className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 text-xs font-bold text-[#C8F542] transition-all hover:border-[#C8F542]/50 hover:bg-[#C8F542]/10 active:scale-[0.98] sm:text-sm"
                      title="Duplicar este día con todos sus ejercicios"
                    >
                      <Copy className="h-4 w-4 shrink-0" />
                      <span className="truncate">Duplicar</span>
                    </button>

                    {draft.days.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveDay(activeDay.id)}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 text-xs font-bold text-[#ACB7B4] transition-all hover:border-red-500/40 hover:text-red-400 active:scale-[0.98] sm:text-sm"
                        title="Eliminar este día"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        <span className="truncate">Eliminar Día</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Desplegable de Parte del Cuerpo */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="day-body-focus"
                    className="block text-[11px] font-medium text-[#ACB7B4]"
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
                    className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#C8F542] sm:text-sm"
                  >
                    {ROUTINE_BODY_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setIsLibraryModalOpen(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.18)] transition-colors hover:bg-[#B7E632] active:scale-[0.99]"
                >
                  <BookOpen className="h-4 w-4" />
                  Biblioteca
                </button>
              </div>

              {activeDay.exercises.length > 0 && (
                <TargetMusclesCard
                  muscles={activeDayMuscles}
                  title="Músculos del día"
                  variant="nested"
                />
              )}

              {activeDay.exercises.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#141919] p-8 text-center">
                  <Dumbbell className="mx-auto mb-2 h-7 w-7 text-[#85928E]" />
                  <p className="text-sm font-semibold text-white">
                    Este día no tiene ejercicios todavía
                  </p>
                  <p className="mt-1 text-xs text-[#ACB7B4]">
                    Tocá el botón Biblioteca arriba para elegir y agregar
                    ejercicios.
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
                        className="animate-kilo-slide-down rounded-2xl border border-white/[0.12] bg-[#141919] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="tabular-nums inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C8F542]/25 bg-[#C8F542]/15 text-sm font-extrabold text-[#C8F542]">
                            {idx + 1}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {embedUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenVideoIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-95 ${
                                  isVideoOpen
                                    ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                                    : "border-white/[0.12] bg-[#1E2424] text-[#ACB7B4] hover:text-white"
                                }`}
                                title="Ver video de YouTube"
                              >
                                <PlayCircle className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveDayExercise(idx, -1)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-[#1E2424] text-[#ACB7B4] transition-colors hover:text-white active:scale-95 disabled:opacity-30"
                              title="Subir"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeDay.exercises.length - 1}
                              onClick={() => moveDayExercise(idx, 1)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-[#1E2424] text-[#ACB7B4] transition-colors hover:text-white active:scale-95 disabled:opacity-30"
                              title="Bajar"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDayExercise(item.id)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-[#1E2424] text-[#85928E] transition-colors hover:border-red-500/40 hover:text-red-400 active:scale-95"
                              title="Quitar ejercicio"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <h3 className="mt-2.5 text-base font-extrabold leading-snug tracking-tight text-white sm:text-lg">
                          {ex?.name ?? "Ejercicio"}
                        </h3>

                        {isVideoOpen && embedUrl && (
                          <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-white/[0.12] bg-black">
                            <iframe
                              src={embedUrl}
                              title={ex?.name ?? "Video"}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        )}

                        {/* Presets rápidos tocables */}
                        <div className="mt-3 space-y-1.5">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                            Presets rápidos
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {EXERCISE_PRESETS.map((preset) => {
                              const isActivePreset =
                                item.sets === preset.sets &&
                                item.repRange.trim() === preset.repRange;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() =>
                                    updateDayExercise(item.id, {
                                      sets: preset.sets,
                                      repRange: preset.repRange,
                                    })
                                  }
                                  className={`tabular-nums h-8 rounded-full border px-3 text-xs font-bold transition-all active:scale-95 ${
                                    isActivePreset
                                      ? "border-[#C8F542] bg-[#C8F542] text-[#0A0C0A] shadow-sm"
                                      : "border-white/[0.12] bg-[#0A0C0A] text-[#ACB7B4] hover:border-[#C8F542]/50 hover:text-white"
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Series, Reps objetivo y Descanso con steppers - / + */}
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-stretch sm:gap-1.5">
                            <label className="text-[11px] font-medium text-[#ACB7B4]">
                              Series
                            </label>
                            <div className="flex w-[164px] shrink-0 items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0A0C0A] p-1 focus-within:border-[#C8F542] sm:w-full">
                              <button
                                type="button"
                                disabled={item.sets <= 1}
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    sets: Math.max(1, item.sets - 1),
                                  })
                                }
                                aria-label="Restar 1 serie"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={12}
                                value={item.sets}
                                onChange={(e) =>
                                  updateDayExercise(item.id, {
                                    sets: Math.min(
                                      12,
                                      Math.max(
                                        1,
                                        parseInt(e.target.value, 10) || 1
                                      )
                                    ),
                                  })
                                }
                                className="tabular-nums min-w-0 flex-1 bg-transparent px-1 text-center text-sm font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                disabled={item.sets >= 12}
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    sets: Math.min(12, item.sets + 1),
                                  })
                                }
                                aria-label="Sumar 1 serie"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-stretch sm:gap-1.5">
                            <label className="text-[11px] font-medium text-[#ACB7B4]">
                              Reps objetivo
                            </label>
                            <div className="flex w-[164px] shrink-0 items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0A0C0A] p-1 focus-within:border-[#C8F542] sm:w-full">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    repRange: stepRepRange(item.repRange, -1),
                                  })
                                }
                                aria-label="Restar 1 repetición"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <input
                                type="text"
                                value={item.repRange}
                                onChange={(e) =>
                                  updateDayExercise(item.id, {
                                    repRange: e.target.value,
                                  })
                                }
                                placeholder="8-10"
                                className="tabular-nums min-w-0 flex-1 bg-transparent px-1 text-center text-sm font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    repRange: stepRepRange(item.repRange, 1),
                                  })
                                }
                                aria-label="Sumar 1 repetición"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-stretch sm:gap-1.5">
                            <div className="flex items-baseline gap-1.5 sm:justify-between">
                              <label className="text-[11px] font-medium leading-none text-[#ACB7B4]">
                                Descanso (seg)
                              </label>
                              <span className="tabular-nums text-[11px] font-bold leading-none text-[#C8F542]">
                                {formatRestHint(item.restSeconds)}
                              </span>
                            </div>
                            <div className="flex w-[164px] shrink-0 items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0A0C0A] p-1 focus-within:border-[#C8F542] sm:w-full">
                              <button
                                type="button"
                                disabled={item.restSeconds <= 30}
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    restSeconds: Math.max(
                                      30,
                                      item.restSeconds - 30
                                    ),
                                  })
                                }
                                aria-label="Restar 30 segundos de descanso"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={30}
                                max={600}
                                step={30}
                                value={item.restSeconds}
                                onChange={(e) =>
                                  updateDayExercise(item.id, {
                                    restSeconds: Math.min(
                                      600,
                                      Math.max(
                                        0,
                                        parseInt(e.target.value, 10) || 0
                                      )
                                    ),
                                  })
                                }
                                onBlur={() => {
                                  if (item.restSeconds < 30) {
                                    updateDayExercise(item.id, {
                                      restSeconds: 30,
                                    });
                                  }
                                }}
                                className="tabular-nums min-w-0 flex-1 bg-transparent px-1 text-center text-sm font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                disabled={item.restSeconds >= 600}
                                onClick={() =>
                                  updateDayExercise(item.id, {
                                    restSeconds: Math.min(
                                      600,
                                      item.restSeconds + 30
                                    ),
                                  })
                                }
                                aria-label="Sumar 30 segundos de descanso"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1">
                          <label className="block text-[11px] font-medium text-[#ACB7B4]">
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
                            className="min-h-[58px] w-full resize-y rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder-[#52525B] outline-none transition-all duration-200 focus:min-h-[116px] focus:border-[#C8F542] focus:ring-2 focus:ring-[#C8F542]/20"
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

      {/* Modal de Biblioteca para agregar ejercicios sin scrollear */}
      {isLibraryModalOpen && (
        <div
          onClick={() => setIsLibraryModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-kilo-fade-up flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-4 shadow-2xl sm:p-5"
          >
            <div className="shrink-0 space-y-3 border-b border-white/[0.12] pb-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                    {activeDay?.name ?? "Día actual"}
                  </p>
                  <h2 className="text-lg font-extrabold text-white">
                    Biblioteca de Ejercicios
                  </h2>
                  <p className="mt-0.5 text-xs text-[#ACB7B4]">
                    Tocá + Agregar para sumar ejercicios al día.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLibraryModalOpen(false)}
                  aria-label="Cerrar biblioteca"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#141919] text-[#ACB7B4] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Filtrar ejercicios..."
                  className="h-11 w-full rounded-full border border-white/[0.12] bg-[#0A0C0A] pl-10 pr-4 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={pickerGroup}
                  onChange={(e) =>
                    setPickerGroup(e.target.value as MuscleGroup | "all")
                  }
                  className="h-10 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-semibold text-white outline-none focus:border-[#C8F542]"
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
                  className="h-10 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-semibold text-white outline-none focus:border-[#C8F542]"
                >
                  <option value="all">Globales + Propios</option>
                  <option value="global">Solo Globales</option>
                  <option value="trainer">Solo Propios</option>
                </select>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto py-3 pr-0.5">
              {filteredPickerExercises.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#141919] p-6 text-center text-xs text-[#ACB7B4]">
                  No encontramos ejercicios con ese filtro.
                </div>
              ) : (
                filteredPickerExercises.map((ex) => {
                  const countInDay = activeDayExerciseCounts.get(ex.id) ?? 0;
                  const isFlashed = justAddedExId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.12] bg-[#141919] p-3"
                    >
                      <MuscleGroupGraphic
                        muscleGroup={ex.muscleGroup}
                        size="xs"
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-bold text-white">
                            {ex.name}
                          </p>
                          {countInDay > 0 && (
                            <span className="tabular-nums shrink-0 rounded-full bg-[#C8F542]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#C8F542]">
                              ×{countInDay}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                          <span className="text-[#ACB7B4]">
                            {ex.muscleGroup}
                          </span>
                          <span className="text-[#52525B]">·</span>
                          <span
                            className={
                              ex.scope === "trainer"
                                ? "font-medium text-[#C8F542]"
                                : "text-[#85928E]"
                            }
                          >
                            {ex.scope === "trainer" ? "Propio" : "Global"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => addExerciseToDay(ex.id)}
                        className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold transition-colors active:scale-95 ${
                          isFlashed
                            ? "animate-kilo-pop bg-[#C8F542] text-[#0A0C0A]"
                            : "bg-[#C8F542]/15 text-[#C8F542] hover:bg-[#C8F542] hover:text-[#0A0C0A]"
                        }`}
                      >
                        {isFlashed ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Agregado
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Agregar
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.12] pt-3">
              <span className="tabular-nums text-xs font-semibold text-[#ACB7B4]">
                {activeDay?.exercises.length ?? 0}{" "}
                {(activeDay?.exercises.length ?? 0) === 1
                  ? "ejercicio"
                  : "ejercicios"}{" "}
                en este día
              </span>
              <button
                type="button"
                onClick={() => setIsLibraryModalOpen(false)}
                className="h-10 rounded-full bg-[#C8F542] px-5 text-xs font-extrabold text-[#0A0C0A] hover:bg-[#B7E632]"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
