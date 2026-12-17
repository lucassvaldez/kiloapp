"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { ExerciseProgressPoint } from "@/lib/workoutStats";
import { Exercise } from "@/types";

export interface TrackedExerciseOption {
  exercise: Exercise;
  points: ExerciseProgressPoint[];
}

interface ExerciseChartPickerProps {
  options: TrackedExerciseOption[];
  selectedExerciseId: string;
  onSelect: (exerciseId: string) => void;
}

export function ExerciseChartPicker({
  options,
  selectedExerciseId,
  onSelect,
}: ExerciseChartPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const activeIndex = useMemo(() => {
    const idx = options.findIndex((o) => o.exercise.id === selectedExerciseId);
    return idx >= 0 ? idx : 0;
  }, [options, selectedExerciseId]);

  const activeOption = options[activeIndex];

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      ({ exercise }) =>
        exercise.name.toLowerCase().includes(q) ||
        exercise.muscleGroup.toLowerCase().includes(q)
    );
  }, [options, query]);

  if (!activeOption) return null;

  const stepExercise = (delta: -1 | 1) => {
    if (options.length <= 1) return;
    const nextIdx = (activeIndex + delta + options.length) % options.length;
    onSelect(options[nextIdx].exercise.id);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={options.length <= 1}
          onClick={() => stepExercise(-1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-white transition-colors hover:border-[#C8F542]/60 disabled:opacity-35 active:scale-95"
          aria-label="Ejercicio anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-full border px-4 text-left transition-colors ${
            isOpen
              ? "border-[#C8F542] bg-[#0A0C0A]"
              : "border-white/[0.12] bg-[#0A0C0A] hover:border-[#C8F542]/50"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-bold text-white sm:text-sm">
              {activeOption.exercise.name}
            </span>
            <span className="hidden shrink-0 rounded-full bg-[#1E2424] px-2 py-0.5 text-[10px] font-semibold text-[#C8F542] sm:inline-block">
              {activeOption.exercise.muscleGroup}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="tabular-nums text-[11px] font-semibold text-[#ACB7B4]">
              {activeIndex + 1}/{options.length}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#C8F542] transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        <button
          type="button"
          disabled={options.length <= 1}
          onClick={() => stepExercise(1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-white transition-colors hover:border-[#C8F542]/60 disabled:opacity-35 active:scale-95"
          aria-label="Ejercicio siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {isOpen && (
        <div className="rounded-[22px] border border-white/10 bg-[#0A0C0A] p-3 shadow-2xl">
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ejercicio o grupo muscular..."
              className="w-full rounded-full border border-white/[0.12] bg-[#1E2424] py-2 pl-9 pr-4 text-xs text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
            />
          </div>

          <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
            {filteredOptions.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#85928E]">
                Sin coincidencias para &ldquo;{query}&rdquo;
              </p>
            ) : (
              filteredOptions.map(({ exercise, points }) => {
                const isSelected = exercise.id === activeOption.exercise.id;
                const latestWeight =
                  points[points.length - 1]?.maxWeight ?? 0;

                return (
                  <button
                    key={exercise.id}
                    type="button"
                    onClick={() => {
                      onSelect(exercise.id);
                      setIsOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[#C8F542] text-[#0A0C0A]"
                        : "bg-[#1E2424]/70 text-white hover:bg-[#272F2F]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">
                        {exercise.name}
                      </p>
                      <p
                        className={`text-[11px] ${
                          isSelected ? "text-[#0A0C0A]/75" : "text-[#ACB7B4]"
                        }`}
                      >
                        {exercise.muscleGroup} · {points.length}{" "}
                        {points.length === 1 ? "sesión" : "sesiones"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`tabular-nums text-xs font-extrabold ${
                          isSelected ? "text-[#0A0C0A]" : "text-[#C8F542]"
                        }`}
                      >
                        {latestWeight} kg
                      </span>
                      {isSelected && <Check className="h-4 w-4 stroke-[2.5]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
