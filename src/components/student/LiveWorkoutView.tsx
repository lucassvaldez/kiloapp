"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Dumbbell,
  Lock,
  Minus,
  Pencil,
  PlayCircle,
  Plus,
  Timer,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import {
  calculateSessionVolume,
  formatDateShort,
  formatDurationSeconds,
  getLastExerciseLog,
  getStudentPersonalRecords,
  getSuggestedNextDayId,
} from "@/lib/workoutStats";
import {
  Exercise,
  LoggedSet,
  Routine,
  RoutineDay,
  Student,
  WorkoutSession,
} from "@/types";

interface ExerciseDraft {
  routineExerciseId: string;
  exerciseId: string;
  restSeconds: number;
  repRange: string;
  notes?: string;
  sets: LoggedSet[];
}

interface CompletedSummary {
  session: WorkoutSession;
  totalVolume: number;
  completedSets: number;
  newPrNames: string[];
}

function buildInitialDrafts(day: RoutineDay): ExerciseDraft[] {
  return day.exercises.map((item) => ({
    routineExerciseId: item.id,
    exerciseId: item.exerciseId,
    restSeconds: item.restSeconds,
    repRange: item.repRange,
    notes: item.notes,
    sets: Array.from({ length: item.sets }, (_, idx) => ({
      setNumber: idx + 1,
      weightKg: 0,
      reps: 0,
      completed: false,
    })),
  }));
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function LiveWorkoutView({
  initialRoutineId,
  initialDayId,
}: {
  initialRoutineId?: string;
  initialDayId?: string;
}) {
  const { activeStudent, routines, workoutSessions, exercises, isHydrated } =
    useApp();

  const studentRoutine = useMemo(() => {
    if (initialRoutineId) {
      const explicit = routines.find((r) => r.id === initialRoutineId);
      if (explicit) return explicit;
    }
    return routines.find((r) => r.id === activeStudent?.currentRoutineId);
  }, [routines, initialRoutineId, activeStudent]);

  const selectedDay = useMemo(() => {
    if (!studentRoutine || studentRoutine.days.length === 0) return undefined;
    if (initialDayId) {
      const explicit = studentRoutine.days.find((d) => d.id === initialDayId);
      if (explicit) return explicit;
    }
    const suggestedId = getSuggestedNextDayId(
      studentRoutine,
      workoutSessions,
      activeStudent?.id ?? ""
    );
    return (
      studentRoutine.days.find((d) => d.id === suggestedId) ??
      studentRoutine.days[0]
    );
  }, [studentRoutine, initialDayId, workoutSessions, activeStudent]);

  if (!isHydrated) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] px-4 py-8 text-[#F7F9F5]">
        <div className="animate-pulse space-y-4">
          <div className="h-12 rounded-[24px] bg-[#151815]" />
          <div className="h-44 rounded-[24px] bg-[#151815]" />
          <div className="h-44 rounded-[24px] bg-[#151815]" />
        </div>
      </div>
    );
  }

  if (!activeStudent || !studentRoutine || !selectedDay) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-[#0A0C0A] px-6 text-center text-[#F7F9F5]">
        <Dumbbell className="mb-3 h-10 w-10 text-[#C8F542]" />
        <h1 className="text-lg font-bold">No hay rutina asignada</h1>
        <p className="mt-1 text-sm text-[#9CA39B]">
          Tu entrenador todavía no cargó días de entrenamiento para este alumno.
        </p>
        <Link
          href="/student"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#C8F542] px-6 py-3 text-sm font-bold text-[#0A0C0A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al Inicio
        </Link>
      </div>
    );
  }

  return (
    <LiveWorkoutSessionForm
      key={`${activeStudent.id}-${selectedDay.id}`}
      student={activeStudent}
      routine={studentRoutine}
      day={selectedDay}
      exercises={exercises}
      workoutSessions={workoutSessions}
    />
  );
}

interface LiveWorkoutSessionFormProps {
  student: Student;
  routine: Routine;
  day: RoutineDay;
  exercises: Exercise[];
  workoutSessions: WorkoutSession[];
}

function LiveWorkoutSessionForm({
  student,
  routine,
  day,
  exercises,
  workoutSessions,
}: LiveWorkoutSessionFormProps) {
  const router = useRouter();
  const { addWorkoutSession } = useApp();

  const [drafts, setDrafts] = useState<ExerciseDraft[]>(() =>
    buildInitialDrafts(day)
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});
  const [copiedExId, setCopiedExId] = useState<string | null>(null);
  const [sessionNotes, setSessionNotes] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restLabel, setRestLabel] = useState<string>("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<CompletedSummary | null>(null);
  const [editingSetKey, setEditingSetKey] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const previousLogsMap = useMemo(() => {
    const map = new Map<string, { date: string; sets: LoggedSet[] } | null>();
    for (const item of day.exercises) {
      map.set(
        item.exerciseId,
        getLastExerciseLog(workoutSessions, student.id, item.exerciseId)
      );
    }
    return map;
  }, [day.exercises, workoutSessions, student.id]);

  useEffect(() => {
    if (summary) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRestRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return null;
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [summary]);

  const stats = useMemo(() => {
    let totalSets = 0;
    let completedSets = 0;
    let totalVolume = 0;
    for (const ex of drafts) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          totalVolume += s.weightKg * s.reps;
        }
      }
    }
    return {
      totalSets,
      completedSets,
      totalVolume: Math.round(totalVolume),
    };
  }, [drafts]);

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<LoggedSet>
  ) => {
    setWarningMsg(null);
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)),
        };
      })
    );
  };

  const adjustWeight = (exIdx: number, setIdx: number, delta: number) => {
    const current = drafts[exIdx]?.sets[setIdx]?.weightKg ?? 0;
    const next = Math.max(0, Math.round((current + delta) * 10) / 10);
    updateSetField(exIdx, setIdx, { weightKg: next });
  };

  const completeSet = (exIdx: number, setIdx: number) => {
    const exDraft = drafts[exIdx];
    const currentSet = exDraft?.sets[setIdx];
    if (!exDraft || !currentSet) return;

    setWarningMsg(null);
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => {
            if (j === setIdx) return { ...s, completed: true };
            if (
              j === setIdx + 1 &&
              !s.completed &&
              s.weightKg === 0 &&
              s.reps === 0 &&
              (currentSet.weightKg > 0 || currentSet.reps > 0)
            ) {
              return {
                ...s,
                weightKg: currentSet.weightKg,
                reps: currentSet.reps,
              };
            }
            return s;
          }),
        };
      })
    );

    const setKey = `${exIdx}-${setIdx}`;
    setEditingSetKey((cur) => (cur === setKey ? null : cur));

    if (exDraft.restSeconds > 0) {
      const exName = exerciseMap.get(exDraft.exerciseId)?.name ?? "Descanso";
      setRestRemaining(exDraft.restSeconds);
      setRestLabel(exName);
    }
  };

  const uncompleteSet = (exIdx: number, setIdx: number) => {
    updateSetField(exIdx, setIdx, { completed: false });
    setEditingSetKey(null);
  };

  const copyAllPreviousSets = (exIdx: number, exerciseId: string) => {
    const prevLog = previousLogsMap.get(exerciseId);
    if (!prevLog || prevLog.sets.length === 0) return;

    setWarningMsg(null);
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => {
            const refSet =
              prevLog.sets[j] ?? prevLog.sets[prevLog.sets.length - 1];
            return {
              ...s,
              weightKg: refSet.weightKg,
              reps: refSet.reps,
            };
          }),
        };
      })
    );

    setCopiedExId(exerciseId);
    window.setTimeout(() => {
      setCopiedExId((cur) => (cur === exerciseId ? null : cur));
    }, 1500);
  };

  const copySinglePreviousSet = (
    exIdx: number,
    setIdx: number,
    prevSet: LoggedSet
  ) => {
    updateSetField(exIdx, setIdx, {
      weightKg: prevSet.weightKg,
      reps: prevSet.reps,
    });
  };

  const addExtraSet = (exIdx: number) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              weightKg: last?.weightKg ?? 0,
              reps: last?.reps ?? 0,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const removeLastSet = (exIdx: number) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.slice(0, -1),
        };
      })
    );
  };

  const toggleVideo = (exerciseId: string) => {
    setOpenVideoIds((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }));
  };

  const handleFinishWorkout = (allowAutoComplete = false) => {
    const normalizedExercises = drafts.map((ex) => ({
      exerciseId: ex.exerciseId,
      sets: ex.sets.map((s) => {
        const shouldAutoComplete =
          allowAutoComplete && !s.completed && (s.weightKg > 0 || s.reps > 0);
        return shouldAutoComplete ? { ...s, completed: true } : s;
      }),
    }));

    const completedCount = normalizedExercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0
    );

    if (completedCount === 0) {
      const hasTypedValues = drafts.some((ex) =>
        ex.sets.some((s) => s.weightKg > 0 || s.reps > 0)
      );
      if (hasTypedValues && !allowAutoComplete) {
        setWarningMsg(
          "Tenés series cargadas sin tildar. Tocá el check en tus series o volvé a pulsar Finalizar para guardarlas."
        );
        return;
      }
      setWarningMsg(
        "Marcá al menos 1 serie como completada (o copiá una sesión anterior) antes de finalizar."
      );
      return;
    }

    const previousPrs = getStudentPersonalRecords(
      workoutSessions,
      student.id,
      exercises
    );
    const prevMaxMap = new Map(
      previousPrs.map((pr) => [pr.exerciseId, pr.maxWeight])
    );

    const newPrNames: string[] = [];
    for (const logged of normalizedExercises) {
      const prevMax = prevMaxMap.get(logged.exerciseId) ?? 0;
      const todayMax = Math.max(
        0,
        ...logged.sets
          .filter((s) => s.completed && s.reps > 0)
          .map((s) => s.weightKg)
      );
      if (todayMax > prevMax && todayMax > 0) {
        const exName = exerciseMap.get(logged.exerciseId)?.name;
        if (exName) newPrNames.push(`${exName} (${todayMax} kg)`);
      }
    }

    const newSession: WorkoutSession = {
      id: `sess-${Date.now()}`,
      studentId: student.id,
      routineId: routine.id,
      routineDayId: day.id,
      routineDayName: day.name,
      date: getTodayIsoDate(),
      durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
      notes: sessionNotes.trim() || undefined,
      exercises: normalizedExercises,
    };

    addWorkoutSession(newSession);

    setSummary({
      session: newSession,
      totalVolume: calculateSessionVolume(newSession),
      completedSets: completedCount,
      newPrNames,
    });
  };

  if (summary) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] px-4 py-8 text-[#F7F9F5]">
        <div className="rounded-[32px] border border-[#C8F542]/40 bg-[#151815] p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
            <CheckCircle2 className="h-9 w-9 stroke-[2.4]" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#C8F542]">
            Entrenamiento Guardado
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            ¡Excelente sesión, {student.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-xs text-[#9CA39B]">
            {summary.session.routineDayName}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-[20px] border border-white/[0.08] bg-[#0A0C0A] p-3">
              <p className="text-[11px] text-[#9CA39B]">Series</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-white">
                {summary.completedSets}
              </p>
            </div>
            <div className="rounded-[20px] border border-white/[0.08] bg-[#0A0C0A] p-3">
              <p className="text-[11px] text-[#9CA39B]">Volumen</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-[#C8F542]">
                {summary.totalVolume} kg
              </p>
            </div>
            <div className="rounded-[20px] border border-white/[0.08] bg-[#0A0C0A] p-3">
              <p className="text-[11px] text-[#9CA39B]">Duración</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-white">
                {summary.session.durationMinutes} min
              </p>
            </div>
          </div>

          {summary.newPrNames.length > 0 && (
            <div className="mt-5 rounded-[22px] border border-[#C8F542]/40 bg-[#C8F542]/10 p-4 text-left">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8F542]">
                <Trophy className="h-4 w-4" />
                ¡Nuevo Récord Personal (PR)!
              </div>
              <ul className="mt-2 space-y-1">
                {summary.newPrNames.map((pr) => (
                  <li
                    key={pr}
                    className="flex items-center gap-2 text-xs font-semibold text-white"
                  >
                    <Award className="h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                    {pr}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 space-y-3">
            <Link
              href="/student?tab=progress"
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-bold text-[#0A0C0A] transition-colors hover:bg-[#B7E632]"
            >
              <Trophy className="h-4 w-4" />
              Ver Progreso y PRs
            </Link>
            <Link
              href="/student"
              className="flex h-12 w-full items-center justify-center rounded-full border border-white/[0.08] bg-[#0A0C0A] text-sm font-semibold text-white hover:bg-[#1D211D]"
            >
              Volver al Inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] pb-36 text-[#F7F9F5] sm:border-x sm:border-white/[0.06]">
      {/* Header Sticky con barra segmentada estilo referencia 1 */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0C0A]/95 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (stats.completedSets > 0) {
                setConfirmExit(true);
              } else {
                router.push("/student");
              }
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#151815] text-white active:scale-95"
            aria-label="Volver al panel del alumno"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
              En vivo · {student.name.split(" ")[0]}
            </p>
            <h1 className="truncate text-sm font-bold text-white">
              {day.name}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#151815] px-3 py-1.5 font-mono text-xs font-bold text-white tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[#C8F542]" />
            {formatDurationSeconds(elapsedSeconds)}
          </div>
        </div>

        {/* Barra de progreso segmentada por ejercicio */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1.5">
            {drafts.map((ex) => {
              const allDone =
                ex.sets.length > 0 && ex.sets.every((s) => s.completed);
              const someDone = ex.sets.some((s) => s.completed);
              return (
                <div
                  key={ex.routineExerciseId}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    allDone
                      ? "bg-[#C8F542]"
                      : someDone
                      ? "bg-[#C8F542]/45"
                      : "bg-[#252A24]"
                  }`}
                />
              );
            })}
          </div>
          <span className="tabular-nums text-[11px] font-bold text-[#9CA39B]">
            {stats.completedSets}/{stats.totalSets}
          </span>
        </div>

        {confirmExit && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs">
            <span className="text-amber-200">
              ¿Salir sin guardar esta sesión?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="rounded-full bg-[#151815] px-3 py-1 font-semibold text-white"
              >
                Seguir
              </button>
              <button
                type="button"
                onClick={() => router.push("/student")}
                className="rounded-full bg-red-500 px-3 py-1 font-bold text-white"
              >
                Salir
              </button>
            </div>
          </div>
        )}

        {/* Timer de descanso con número display estilo referencia 1 */}
        {restRemaining !== null && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-[22px] border border-[#C8F542]/40 bg-[#151815] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <Timer className="h-5 w-5 shrink-0 text-[#C8F542]" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-[#9CA39B]">
                  Descanso · {restLabel}
                </p>
                <p className="font-mono text-2xl font-extrabold leading-none text-[#C8F542] tabular-nums">
                  {formatDurationSeconds(restRemaining)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setRestRemaining((prev) =>
                    prev !== null ? Math.max(5, prev - 15) : null
                  )
                }
                className="rounded-full border border-white/10 bg-[#0A0C0A] px-2.5 py-1 text-xs font-bold text-white"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() =>
                  setRestRemaining((prev) => (prev !== null ? prev + 15 : null))
                }
                className="rounded-full border border-white/10 bg-[#0A0C0A] px-2.5 py-1 text-xs font-bold text-white"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(null)}
                className="rounded-full p-1.5 text-[#9CA39B] hover:text-white"
                aria-label="Omitir descanso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Lista de Ejercicios */}
      <main className="space-y-4 px-4 pt-4">
        {drafts.map((exDraft, exIdx) => {
          const exerciseMeta = exerciseMap.get(exDraft.exerciseId);
          const prevLog = previousLogsMap.get(exDraft.exerciseId);
          const isVideoOpen = Boolean(openVideoIds[exDraft.exerciseId]);
          const embedUrl = exerciseMeta
            ? getYouTubeEmbedUrl(exerciseMeta.youtubeUrl)
            : null;
          const isCopied = copiedExId === exDraft.exerciseId;
          const exCompletedCount = exDraft.sets.filter(
            (s) => s.completed
          ).length;

          return (
            <section
              key={exDraft.routineExerciseId}
              className="rounded-[26px] border border-white/[0.08] bg-[#151815] p-4 shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A] tabular-nums">
                      {exIdx + 1}
                    </span>
                    <span className="rounded-full bg-[#1D211D] px-2.5 py-0.5 text-[11px] font-semibold text-[#9CA39B]">
                      {exerciseMeta?.muscleGroup ?? "General"}
                    </span>
                    <span className="tabular-nums text-[11px] text-[#697068]">
                      {exDraft.sets.length} × {exDraft.repRange} ·{" "}
                      {formatDurationSeconds(exDraft.restSeconds)}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold leading-snug text-white">
                    {exerciseMeta?.name ?? "Ejercicio"}
                  </h2>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold tabular-nums ${
                    exCompletedCount === exDraft.sets.length
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "bg-[#0A0C0A] text-[#9CA39B]"
                  }`}
                >
                  {exCompletedCount}/{exDraft.sets.length}
                </span>
              </div>

              {(exDraft.notes || exerciseMeta?.notes) && (
                <p className="mt-2.5 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2 text-xs leading-relaxed text-[#9CA39B]">
                  {exDraft.notes ?? exerciseMeta?.notes}
                </p>
              )}

              {/* Acciones de 1 toque */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleVideo(exDraft.exerciseId)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-colors active:scale-[0.98] ${
                    isVideoOpen
                      ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                      : "border-white/[0.08] bg-[#0A0C0A] text-[#F7F9F5] hover:bg-[#1D211D]"
                  }`}
                >
                  <PlayCircle className="h-4 w-4 text-[#C8F542]" />
                  {isVideoOpen ? "Ocultar video" : "Ver técnica"}
                </button>

                <button
                  type="button"
                  disabled={!prevLog}
                  onClick={() => copyAllPreviousSets(exIdx, exDraft.exerciseId)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-colors active:scale-[0.98] ${
                    !prevLog
                      ? "cursor-not-allowed border-white/[0.05] bg-[#0A0C0A]/50 text-[#525852]"
                      : isCopied
                      ? "border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                      : "border-white/[0.08] bg-[#0A0C0A] text-[#F7F9F5] hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4" />
                      ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#C8F542]" />
                      {prevLog ? "Copiar anterior" : "Sin historial"}
                    </>
                  )}
                </button>
              </div>

              {isVideoOpen && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
                  {embedUrl ? (
                    <div className="aspect-video w-full">
                      <iframe
                        src={embedUrl}
                        title={`Técnica de ${exerciseMeta?.name ?? "ejercicio"}`}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <p className="p-4 text-center text-xs text-[#9CA39B]">
                      No hay enlace de YouTube válido para este ejercicio.
                    </p>
                  )}
                </div>
              )}

              {/* Series progresivas: completadas compactas, 1 serie activa expandida, próximas bloqueadas */}
              <div className="mt-3.5 space-y-2">
                {(() => {
                  const activeSetIdx = exDraft.sets.findIndex(
                    (s) => !s.completed
                  );

                  return exDraft.sets.map((set, setIdx) => {
                    const prevSet =
                      prevLog?.sets[setIdx] ??
                      (prevLog && prevLog.sets.length > 0
                        ? prevLog.sets[prevLog.sets.length - 1]
                        : undefined);
                    const setKey = `${exIdx}-${setIdx}`;
                    const isEditing = editingSetKey === setKey;
                    const isActive = !set.completed && setIdx === activeSetIdx;
                    const isLocked =
                      !set.completed &&
                      activeSetIdx !== -1 &&
                      setIdx > activeSetIdx;

                    // Caso 1: Serie completada (resumen compacto editable al toque)
                    if (set.completed && !isEditing) {
                      return (
                        <div
                          key={set.setNumber}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-[#C8F542]/30 bg-[#C8F542]/[0.08] px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
                              <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wide text-[#C8F542]">
                              Serie {set.setNumber}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="tabular-nums text-sm font-extrabold text-white">
                              {set.weightKg} kg × {set.reps} reps
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingSetKey(setKey)}
                              aria-label={`Editar serie ${set.setNumber}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#151815] text-[#9CA39B] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // Caso 3: Serie bloqueada hasta completar la anterior
                    if (isLocked) {
                      return (
                        <div
                          key={set.setNumber}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.05] bg-[#0A0C0A]/60 px-3.5 py-2.5 opacity-60"
                        >
                          <div className="flex items-center gap-2.5">
                            <Lock className="h-3.5 w-3.5 shrink-0 text-[#525852]" />
                            <span className="text-xs font-bold uppercase tracking-wide text-[#697068]">
                              Serie {set.setNumber}
                            </span>
                          </div>

                          <span className="tabular-nums text-[11px] font-medium text-[#697068]">
                            {prevSet
                              ? `Ant: ${prevSet.weightKg} kg × ${prevSet.reps}`
                              : "Pendiente"}
                          </span>
                        </div>
                      );
                    }

                    // Caso 2: Serie activa actual o en edición
                    return (
                      <div
                        key={set.setNumber}
                        className="space-y-3 rounded-2xl border border-[#C8F542]/50 bg-[#0A0C0A] p-3.5 shadow-[0_0_24px_rgba(200,245,66,0.06)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#C8F542]/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C8F542]">
                            {isEditing
                              ? `Editando Serie ${set.setNumber}`
                              : `Serie ${set.setNumber} de ${exDraft.sets.length}`}
                          </span>

                          {prevSet ? (
                            <button
                              type="button"
                              onClick={() =>
                                copySinglePreviousSet(exIdx, setIdx, prevSet)
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#151815] px-2.5 py-1 text-[11px] font-medium text-[#9CA39B] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
                              title="Tocar para copiar esta serie anterior"
                            >
                              <span className="text-[#697068]">
                                Ant ({formatDateShort(prevLog!.date)}):
                              </span>
                              <span className="tabular-nums font-bold text-white">
                                {prevSet.weightKg} kg × {prevSet.reps}
                              </span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#525852]">
                              Sin registro previo
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex flex-1 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => adjustWeight(exIdx, setIdx, -2.5)}
                              className="flex h-12 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#151815] text-white transition-colors hover:bg-[#1D211D] active:scale-95"
                              aria-label={`Restar 2.5 kg a serie ${set.setNumber}`}
                            >
                              <Minus className="h-4 w-4" />
                            </button>

                            <div className="relative flex-1">
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                min="0"
                                value={set.weightKg === 0 ? "" : set.weightKg}
                                placeholder="0"
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  updateSetField(exIdx, setIdx, {
                                    weightKg: Number.isNaN(val)
                                      ? 0
                                      : Math.max(0, val),
                                  });
                                }}
                                className="tabular-nums h-12 w-full rounded-2xl border border-white/[0.08] bg-[#151815] pl-2.5 pr-7 text-center text-base font-extrabold text-white outline-none focus:border-[#C8F542]"
                                aria-label={`Peso en kg serie ${set.setNumber}`}
                              />
                              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#697068]">
                                kg
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => adjustWeight(exIdx, setIdx, 2.5)}
                              className="flex h-12 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#151815] text-white transition-colors hover:bg-[#1D211D] active:scale-95"
                              aria-label={`Sumar 2.5 kg a serie ${set.setNumber}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="relative w-24 shrink-0">
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              value={set.reps === 0 ? "" : set.reps}
                              placeholder="0"
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                updateSetField(exIdx, setIdx, {
                                  reps: Number.isNaN(val)
                                    ? 0
                                    : Math.max(0, val),
                                });
                              }}
                              className="tabular-nums h-12 w-full rounded-2xl border border-white/[0.08] bg-[#151815] pl-2 pr-9 text-center text-base font-extrabold text-white outline-none focus:border-[#C8F542]"
                              aria-label={`Repeticiones serie ${set.setNumber}`}
                            />
                            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-[#697068]">
                              reps
                            </span>
                          </div>
                        </div>

                        {isActive ? (
                          <button
                            type="button"
                            onClick={() => completeSet(exIdx, setIdx)}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.25)] transition-all hover:bg-[#B7E632] active:scale-[0.98]"
                          >
                            <Check className="h-4 w-4 stroke-[2.75]" />
                            Completar Serie {set.setNumber}
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => uncompleteSet(exIdx, setIdx)}
                              className="flex h-10 items-center justify-center rounded-full border border-white/[0.08] bg-[#151815] text-xs font-bold text-[#9CA39B] hover:text-white"
                            >
                              Desmarcar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSetKey(null)}
                              className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A] hover:bg-[#B7E632]"
                            >
                              <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                              Guardar cambios
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => addExtraSet(exIdx)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#C8F542] hover:bg-[#C8F542]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar serie
                </button>
                {exDraft.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLastSet(exIdx)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#697068] hover:bg-[#1D211D] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar última
                  </button>
                )}
              </div>
            </section>
          );
        })}

        <section className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-4">
          <label
            htmlFor="session-notes"
            className="block text-xs font-bold uppercase tracking-wider text-[#9CA39B]"
          >
            Notas de la sesión
          </label>
          <textarea
            id="session-notes"
            rows={2}
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Sensaciones, fatiga, técnica o molestias para que vea tu entrenador..."
            className="mt-2 w-full rounded-2xl border border-white/[0.08] bg-[#0A0C0A] p-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
          />
        </section>

        {warningMsg && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            {warningMsg}
          </div>
        )}
      </main>

      {/* Footer Sticky con botón cápsula Volt-Lime */}
      <footer className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-white/[0.08] bg-[#0A0C0A]/95 px-4 py-3 backdrop-blur-xl">
        <div className="mb-2 flex items-center justify-between px-2 text-xs text-[#9CA39B]">
          <span className="tabular-nums">
            Series:{" "}
            <strong className="text-white">
              {stats.completedSets}/{stats.totalSets}
            </strong>
          </span>
          <span className="tabular-nums">
            Volumen:{" "}
            <strong className="text-[#C8F542]">{stats.totalVolume} kg</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => handleFinishWorkout(Boolean(warningMsg))}
          className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-base font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.28)] transition-all hover:bg-[#B7E632] active:scale-[0.99]"
        >
          <span>Finalizar Entrenamiento</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-5 w-5" />
          </span>
        </button>
      </footer>
    </div>
  );
}
