"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Dumbbell,
  ListChecks,
  Minus,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  RefreshCw,
  Sparkles,
  StickyNote,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MuscleGroupGraphic } from "@/components/shared/MuscleGroupGraphic";
import {
  CompletedWorkoutSummary,
  WorkoutSummaryView,
} from "@/components/student/WorkoutSummaryView";
import { useMobileKeyboardOpen } from "@/lib/useMobileKeyboardOpen";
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
  isReplaced?: boolean;
  sets: LoggedSet[];
}

function findNextPendingIndex(
  drafts: ExerciseDraft[],
  fromIdx: number
): number {
  if (drafts.length === 0) return -1;
  for (let offset = 1; offset < drafts.length; offset += 1) {
    const idx = (fromIdx + offset) % drafts.length;
    if (drafts[idx].sets.some((s) => !s.completed)) {
      return idx;
    }
  }
  return -1;
}

interface LiveDraftSnapshot {
  drafts: ExerciseDraft[];
  elapsedSeconds: number;
  sessionNotes: string;
  restored: boolean;
}

function shouldSuggestWeightIncrease(
  repRange: string,
  prevSets?: LoggedSet[]
): boolean {
  if (!prevSets || prevSets.length === 0) return false;
  if (repRange.toLowerCase().includes("s")) return false;
  const matches = repRange.match(/\d+/g);
  if (!matches || matches.length === 0) return false;
  const upperBound = Number(matches[matches.length - 1]);
  if (!Number.isFinite(upperBound) || upperBound <= 0) return false;

  const completedPrev = prevSets.filter((s) => s.completed && s.reps > 0);
  if (completedPrev.length === 0) return false;
  const hasWeight = completedPrev.some((s) => s.weightKg > 0);
  return hasWeight && completedPrev.every((s) => s.reps >= upperBound);
}

function buildInitialDrafts(
  day: RoutineDay,
  previousLogsMap: Map<string, { date: string; sets: LoggedSet[] } | null>
): ExerciseDraft[] {
  return day.exercises.map((item) => {
    const prevLog = previousLogsMap.get(item.exerciseId);
    return {
      routineExerciseId: item.id,
      exerciseId: item.exerciseId,
      restSeconds: item.restSeconds,
      repRange: item.repRange,
      notes: item.notes,
      sets: Array.from({ length: item.sets }, (_, idx) => {
        const refSet =
          prevLog?.sets[idx] ??
          (prevLog && prevLog.sets.length > 0
            ? prevLog.sets[prevLog.sets.length - 1]
            : undefined);
        return {
          setNumber: idx + 1,
          weightKg: refSet?.weightKg ?? 0,
          reps: refSet?.reps ?? 0,
          completed: false,
        };
      }),
    };
  });
}

function loadInitialSessionSnapshot(
  storageKey: string,
  day: RoutineDay,
  previousLogsMap: Map<string, { date: string; sets: LoggedSet[] } | null>
): LiveDraftSnapshot {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LiveDraftSnapshot>;
        if (Array.isArray(parsed.drafts) && parsed.drafts.length > 0) {
          return {
            drafts: parsed.drafts,
            elapsedSeconds:
              typeof parsed.elapsedSeconds === "number"
                ? parsed.elapsedSeconds
                : 0,
            sessionNotes:
              typeof parsed.sessionNotes === "string"
                ? parsed.sessionNotes
                : "",
            restored: true,
          };
        }
      }
    } catch {
      // Ignorar borradores corruptos
    }
  }

  return {
    drafts: buildInitialDrafts(day, previousLogsMap),
    elapsedSeconds: 0,
    sessionNotes: "",
    restored: false,
  };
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
          <div className="h-12 rounded-[24px] bg-[#1E2424]" />
          <div className="h-44 rounded-[24px] bg-[#1E2424]" />
          <div className="h-44 rounded-[24px] bg-[#1E2424]" />
        </div>
      </div>
    );
  }

  if (!activeStudent || !studentRoutine || !selectedDay) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-[#0A0C0A] px-6 text-center text-[#F7F9F5]">
        <Dumbbell className="mb-3 h-10 w-10 text-[#C8F542]" />
        <h1 className="text-lg font-bold">No hay rutina asignada</h1>
        <p className="mt-1 text-sm text-[#ACB7B4]">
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
  const { trainers, addWorkoutSession } = useApp();

  const coach = useMemo(
    () => trainers.find((t) => t.id === student.trainerId),
    [trainers, student.trainerId]
  );

  const draftStorageKey = `kiloapp_live_draft_${student.id}_${day.id}`;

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

  const [initialSnapshot] = useState<LiveDraftSnapshot>(() =>
    loadInitialSessionSnapshot(draftStorageKey, day, previousLogsMap)
  );

  const [drafts, setDrafts] = useState<ExerciseDraft[]>(
    () => initialSnapshot.drafts
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});
  const [copiedExId, setCopiedExId] = useState<string | null>(null);
  const [swapOpenIdx, setSwapOpenIdx] = useState<number | null>(null);
  const [appliedBumpIds, setAppliedBumpIds] = useState<Record<string, boolean>>(
    {}
  );
  const [activeStepperField, setActiveStepperField] = useState<"weight" | "reps">(
    "weight"
  );
  const [fieldFlashKey, setFieldFlashKey] = useState<string | null>(null);
  const [sessionNotes, setSessionNotes] = useState(
    () => initialSnapshot.sessionNotes
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(
    () => initialSnapshot.elapsedSeconds
  );
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restLabel, setRestLabel] = useState<string>("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<CompletedWorkoutSummary | null>(null);
  const [editingSetKey, setEditingSetKey] = useState<string | null>(null);
  const [activeExIdx, setActiveExIdx] = useState<number>(() => {
    const idx = initialSnapshot.drafts.findIndex((ex) =>
      ex.sets.some((s) => !s.completed)
    );
    return idx >= 0 ? idx : 0;
  });
  const [slideDirection, setSlideDirection] = useState<"next" | "prev">("next");
  const [isExerciseDrawerOpen, setIsExerciseDrawerOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(() =>
    Boolean(initialSnapshot.sessionNotes.trim())
  );
  const [selectedSetByEx, setSelectedSetByEx] = useState<
    Record<string, number>
  >({});
  const isKeyboardOpen = useMobileKeyboardOpen();
  const notesTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [isNotesFocused, setIsNotesFocused] = useState(false);
  const [isSetInputFocused, setIsSetInputFocused] = useState(false);

  const handleFieldFocus = (kind: "notes" | "set") => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    if (kind === "notes") {
      setIsNotesFocused(true);
    } else {
      setIsSetInputFocused(true);
    }
  };

  const handleFieldBlur = (kind: "notes" | "set") => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
    }
    blurTimerRef.current = window.setTimeout(() => {
      if (kind === "notes") {
        setIsNotesFocused(false);
      } else {
        setIsSetInputFocused(false);
      }
      blurTimerRef.current = null;
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const goToExercise = (targetIdx: number, fromIdx?: number) => {
    if (drafts.length === 0) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    const clamped = Math.max(0, Math.min(drafts.length - 1, targetIdx));
    const origin = fromIdx ?? activeExIdx;
    setSlideDirection(clamped >= origin ? "next" : "prev");
    setActiveExIdx(clamped);
    setSwapOpenIdx(null);
    setEditingSetKey(null);
  };

  const handleCardTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
    touchStartYRef.current = e.changedTouches[0]?.clientY ?? null;
  };

  const handleCardTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (startX === null || startY === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const endY = e.changedTouches[0]?.clientY ?? startY;
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && safeActiveExIdx < drafts.length - 1) {
        goToExercise(safeActiveExIdx + 1);
      } else if (dx > 0 && safeActiveExIdx > 0) {
        goToExercise(safeActiveExIdx - 1);
      }
    }
  };

  const isFooterHidden = isKeyboardOpen || isNotesFocused || isSetInputFocused;

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  useEffect(() => {
    if (summary) return;
    const interval = window.setInterval(() => {
      if (isTimerRunning) {
        setElapsedSeconds((prev) => prev + 1);
      }
      setRestRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return null;
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [summary, isTimerRunning]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (summary) {
        window.localStorage.removeItem(draftStorageKey);
      } else {
        window.localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            drafts,
            elapsedSeconds,
            sessionNotes,
          })
        );
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [draftStorageKey, drafts, elapsedSeconds, sessionNotes, summary]);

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

  const triggerFieldFlash = (key: string) => {
    setFieldFlashKey(key);
    window.setTimeout(() => {
      setFieldFlashKey((cur) => (cur === key ? null : cur));
    }, 240);
  };

  const adjustWeight = (exIdx: number, setIdx: number, delta: number) => {
    setActiveStepperField("weight");
    const current = drafts[exIdx]?.sets[setIdx]?.weightKg ?? 0;
    const next = Math.max(0, Math.round((current + delta) * 10) / 10);
    updateSetField(exIdx, setIdx, { weightKg: next });
    triggerFieldFlash(`${exIdx}-${setIdx}-weight`);
  };

  const adjustReps = (exIdx: number, setIdx: number, delta: number) => {
    setActiveStepperField("reps");
    const current = drafts[exIdx]?.sets[setIdx]?.reps ?? 0;
    const next = Math.max(0, current + delta);
    updateSetField(exIdx, setIdx, { reps: next });
    triggerFieldFlash(`${exIdx}-${setIdx}-reps`);
  };

  const replaceExercise = (exIdx: number, newExerciseId: string) => {
    const prevExId = drafts[exIdx]?.exerciseId;
    setDrafts((prev) =>
      prev.map((ex, i) =>
        i === exIdx ? { ...ex, exerciseId: newExerciseId, isReplaced: true } : ex
      )
    );
    if (prevExId) {
      setOpenVideoIds((prev) => ({ ...prev, [prevExId]: false }));
    }
    setSwapOpenIdx(null);
  };

  const applyWeightBump = (
    routineExerciseId: string,
    exIdx: number,
    setIdx: number
  ) => {
    adjustWeight(exIdx, setIdx, 2.5);
    setAppliedBumpIds((prev) => ({ ...prev, [routineExerciseId]: true }));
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

    if (!isTimerRunning) {
      setIsTimerRunning(true);
    }

    const setKey = `${exIdx}-${setIdx}`;
    setEditingSetKey((cur) => (cur === setKey ? null : cur));
    setSelectedSetByEx((prev) => {
      if (!(exDraft.routineExerciseId in prev)) return prev;
      const copy = { ...prev };
      delete copy[exDraft.routineExerciseId];
      return copy;
    });

    if (exDraft.restSeconds > 0) {
      const exName = exerciseMap.get(exDraft.exerciseId)?.name ?? "Descanso";
      setRestRemaining(exDraft.restSeconds);
      setRestLabel(exName);
    }

    const willFinishExercise = exDraft.sets.every(
      (s, j) => j === setIdx || s.completed
    );
    if (willFinishExercise) {
      const simulatedDrafts = drafts.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, j) =>
                j === setIdx ? { ...s, completed: true } : s
              ),
            }
          : ex
      );
      const nextPendingIdx = findNextPendingIndex(simulatedDrafts, exIdx);
      if (nextPendingIdx !== -1) {
        if (autoAdvanceTimerRef.current !== null) {
          window.clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          goToExercise(nextPendingIdx, exIdx);
        }, 480);
      }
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

    const totalPlannedSets = normalizedExercises.reduce(
      (acc, ex) => acc + ex.sets.length,
      0
    );
    const totalReps = normalizedExercises.reduce(
      (acc, ex) =>
        acc +
        ex.sets.reduce((sAcc, s) => (s.completed ? sAcc + s.reps : sAcc), 0),
      0
    );

    setSummary({
      session: newSession,
      totalVolume: calculateSessionVolume(newSession),
      completedSets: completedCount,
      totalPlannedSets,
      totalReps,
      elapsedSeconds,
      newPrNames,
    });
  };

  if (summary) {
    return (
      <WorkoutSummaryView
        summary={summary}
        studentName={student.name}
        exercises={exercises}
        trainerPhone={coach?.phone}
        trainerName={coach?.name}
      />
    );
  }

  const safeActiveExIdx = Math.max(
    0,
    Math.min(Math.max(0, drafts.length - 1), activeExIdx)
  );
  const activeDraft = drafts[safeActiveExIdx];
  const nextPendingAfterActive = activeDraft
    ? findNextPendingIndex(drafts, safeActiveExIdx)
    : -1;
  const allWorkoutDone =
    stats.totalSets > 0 && stats.completedSets >= stats.totalSets;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-[#1E2424] text-[#F7F9F5] sm:border-x sm:border-white/[0.08]">
      {/* Header Sticky gris contenedor enfocado (salir × · selector de ejercicio · iniciar/pausar) */}
      <header className="sticky top-0 z-30 bg-[#1E2424]/95 px-4 pb-3.5 pt-4 backdrop-blur-xl">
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
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#272F2F] text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
            aria-label="Salir del entrenamiento"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsExerciseDrawerOpen(true)}
            className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-2xl px-2 py-1 transition-colors hover:bg-white/[0.04]"
          >
            <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
              {day.name}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white">
              <span>
                Ejercicio {safeActiveExIdx + 1} de {drafts.length}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#C8F542]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsTimerRunning((prev) => !prev)}
            aria-label={isTimerRunning ? "Pausar reloj" : "Iniciar reloj"}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${
              isTimerRunning
                ? "border border-[#C8F542]/50 bg-[#0B0D0B] text-[#C8F542]"
                : "bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_14px_rgba(200,245,66,0.3)]"
            }`}
          >
            {isTimerRunning ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
          </button>
        </div>

        {/* Barra de progreso segmentada tocable por ejercicio */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1.5">
            {drafts.map((ex, idx) => {
              const allDone =
                ex.sets.length > 0 && ex.sets.every((s) => s.completed);
              const someDone = ex.sets.some((s) => s.completed);
              const isCurrent = idx === safeActiveExIdx;
              return (
                <button
                  key={ex.routineExerciseId}
                  type="button"
                  onClick={() => goToExercise(idx)}
                  aria-label={`Ir al ejercicio ${idx + 1}`}
                  className={`h-2 flex-1 rounded-full transition-all ${
                    allDone
                      ? "bg-[#C8F542]"
                      : someDone
                        ? "bg-[#C8F542]/50"
                        : isCurrent
                          ? "bg-white/40"
                          : "bg-white/15"
                  } ${isCurrent ? "ring-2 ring-white/85 ring-offset-1 ring-offset-[#1E2424]" : ""}`}
                />
              );
            })}
          </div>
          <span className="tabular-nums text-[11px] font-bold text-[#ACB7B4]">
            {stats.completedSets}/{stats.totalSets}
          </span>
        </div>

        {confirmExit && (
          <div className="mt-3 space-y-2.5 rounded-2xl border border-amber-500/40 bg-[#0B0D0B] p-3.5 text-xs shadow-xl">
            <p className="font-semibold text-amber-300">
              ¿Salir sin guardar esta sesión?
            </p>
            <div className="grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#161A19] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Seguir</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem(draftStorageKey);
                  } catch {
                    // Ignorar
                  }
                  router.push("/student");
                }}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-red-500 px-3 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(239,68,68,0.22)] transition-all hover:bg-red-600 active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Salir</span>
              </button>
            </div>
          </div>
        )}

        {/* Timer de descanso flotante */}
        {restRemaining !== null && (
          <div className="animate-kilo-slide-down mt-3 flex items-center justify-between gap-3 rounded-[22px] border border-[#C8F542]/45 bg-[#0B0D0B] px-4 py-2.5 shadow-xl">
            <div className="flex min-w-0 items-center gap-3">
              <Timer className="h-5 w-5 shrink-0 text-[#C8F542]" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-[#ACB7B4]">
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
                className="rounded-full border border-white/10 bg-[#161A19] px-2.5 py-1 text-xs font-bold text-white"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() =>
                  setRestRemaining((prev) => (prev !== null ? prev + 15 : null))
                }
                className="rounded-full border border-white/10 bg-[#161A19] px-2.5 py-1 text-xs font-bold text-white"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(null)}
                className="rounded-full p-1.5 text-[#ACB7B4] hover:text-white"
                aria-label="Omitir descanso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Vista enfocada del ejercicio actual en hoja oscura redondeada */}
      <main
        className={`flex-1 space-y-4 rounded-t-[36px] bg-[#0B0D0B] px-4 pt-5 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)] ${
          isNotesFocused ? "pb-64" : "pb-32"
        }`}
      >
        {/* Cronómetro protagonista + 3 métricas compactas estilo referencia */}
        <section
          aria-label="Resumen en vivo"
          className={`rounded-[26px] border p-4 transition-colors duration-300 ${
            isTimerRunning
              ? "border-[#C8F542]/40 bg-gradient-to-b from-[#C8F542]/12 via-[#1E2424] to-[#1A1F1F] shadow-[0_10px_30px_rgba(200,245,66,0.08)]"
              : "border-white/[0.12] bg-[#1E2424]"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              {(isTimerRunning || elapsedSeconds > 0) && (
                <span
                  className={`mb-1 inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
                    isTimerRunning ? "text-[#C8F542]" : "text-amber-300"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isTimerRunning
                        ? "animate-kilo-glow bg-[#C8F542]"
                        : "bg-amber-300"
                    }`}
                  />
                  {isTimerRunning ? "En vivo" : "En pausa"}
                </span>
              )}

              <div className="flex items-center gap-2.5">
                <Clock
                  className={`h-6 w-6 shrink-0 ${
                    isTimerRunning ? "text-[#C8F542]" : "text-[#85928E]"
                  }`}
                />
                <span
                  className={`font-mono text-4xl font-extrabold leading-none tracking-tight tabular-nums ${
                    isTimerRunning ? "text-[#C8F542]" : "text-white"
                  }`}
                >
                  {formatDurationSeconds(elapsedSeconds)}
                </span>
              </div>
            </div>

            {drafts.length > 1 && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={safeActiveExIdx === 0}
                  onClick={() => goToExercise(safeActiveExIdx - 1)}
                  aria-label="Ejercicio anterior"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-[#0A0C0A] text-white transition-colors hover:border-[#C8F542]/50 disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safeActiveExIdx >= drafts.length - 1}
                  onClick={() => goToExercise(safeActiveExIdx + 1)}
                  aria-label="Siguiente ejercicio"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-[#0A0C0A] text-white transition-colors hover:border-[#C8F542]/50 disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                Series
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-extrabold text-white">
                {stats.completedSets}/{stats.totalSets}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                Volumen
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-extrabold text-[#C8F542]">
                {stats.totalVolume.toLocaleString("es-AR")} kg
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#0A0C0A] px-2.5 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                Descanso
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-extrabold text-white">
                {activeDraft
                  ? formatDurationSeconds(activeDraft.restSeconds)
                  : "—"}
              </p>
            </div>
          </div>
        </section>

        {activeDraft && (() => {
          const exIdx = safeActiveExIdx;
          const exDraft = activeDraft;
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
          const allSetsDone =
            exDraft.sets.length > 0 && exCompletedCount === exDraft.sets.length;
          const manualSetIdx = selectedSetByEx[exDraft.routineExerciseId];
          const activeSetIdxForEx =
            manualSetIdx !== undefined &&
            exDraft.sets[manualSetIdx] &&
            !exDraft.sets[manualSetIdx].completed
              ? manualSetIdx
              : exDraft.sets.findIndex((s) => !s.completed);
          const suggestBump =
            activeSetIdxForEx !== -1 &&
            !exDraft.isReplaced &&
            shouldSuggestWeightIncrease(exDraft.repRange, prevLog?.sets);
          const bumpApplied = Boolean(appliedBumpIds[exDraft.routineExerciseId]);
          const alternatives = exercises.filter(
            (e) =>
              e.id !== exDraft.exerciseId &&
              exerciseMeta &&
              e.muscleGroup === exerciseMeta.muscleGroup
          );
          const isSwapOpen = swapOpenIdx === exIdx;

          return (
            <section
              key={exDraft.routineExerciseId}
              onTouchStart={handleCardTouchStart}
              onTouchEnd={handleCardTouchEnd}
              className={`rounded-[26px] border p-4 shadow-lg ${
                allSetsDone
                  ? "border-[#C8F542]/50 bg-[#1E2424]"
                  : "border-[#C8F542]/30 bg-[#1E2424]"
              } ${
                slideDirection === "next"
                  ? "animate-kilo-slide-next"
                  : "animate-kilo-slide-prev"
              }`}
            >
              {/* Cabecera visual protagonista del ejercicio + músculo */}
              <div className="flex items-center gap-3.5">
                <MuscleGroupGraphic
                  muscleGroup={exerciseMeta?.muscleGroup ?? "Pecho"}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
                      {exerciseMeta?.muscleGroup ?? "General"}
                      {exerciseMeta?.equipment
                        ? ` · ${exerciseMeta.equipment}`
                        : ""}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                        allSetsDone
                          ? "bg-[#C8F542] text-[#0A0C0A]"
                          : "bg-[#0A0C0A] text-[#ACB7B4]"
                      }`}
                    >
                      {exCompletedCount}/{exDraft.sets.length}
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-extrabold leading-snug text-white">
                    {exerciseMeta?.name ?? "Ejercicio"}
                  </h2>
                  <p className="tabular-nums mt-0.5 text-xs font-medium text-[#ACB7B4]">
                    Objetivo: {exDraft.sets.length} × {exDraft.repRange}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-3 border-t border-white/[0.12] pt-3">

              {(exDraft.notes || exerciseMeta?.notes) && (
                <p className="mt-2.5 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2 text-xs leading-relaxed text-[#ACB7B4]">
                  {exDraft.notes ?? exerciseMeta?.notes}
                </p>
              )}

              {/* Sugerencia automática de subida de peso si completó el tope de reps */}
              {suggestBump && activeSetIdxForEx !== -1 && (
                <button
                  type="button"
                  onClick={() =>
                    applyWeightBump(
                      exDraft.routineExerciseId,
                      exIdx,
                      activeSetIdxForEx
                    )
                  }
                  disabled={bumpApplied}
                  className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.98] ${
                    bumpApplied
                      ? "border-[#C8F542]/40 bg-[#C8F542]/15 text-[#C8F542]"
                      : "border-[#C8F542]/35 bg-[#C8F542]/10 text-[#C8F542] hover:bg-[#C8F542]/20"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    {bumpApplied
                      ? "Subida aplicada (+2.5 kg en serie activa)"
                      : "¡Listo para subir +2.5 kg!"}
                  </span>
                  <span className="rounded-full bg-[#C8F542] px-2 py-0.5 text-[10px] font-extrabold text-[#0A0C0A]">
                    {bumpApplied ? "Listo ✓" : "+2.5 kg"}
                  </span>
                </button>
              )}

              {/* Acciones de 1 toque + Cambiar ejercicio por máquina ocupada */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleVideo(exDraft.exerciseId)}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.97] ${
                    isVideoOpen
                      ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                      : "border-white/[0.12] bg-[#0A0C0A] text-[#F7F9F5] hover:bg-[#272F2F]"
                  }`}
                >
                  <PlayCircle className="h-4 w-4 shrink-0 text-[#C8F542]" />
                  <span className="truncate">
                    {isVideoOpen ? "Ocultar video" : "Ver técnica"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={alternatives.length === 0}
                  onClick={() =>
                    setSwapOpenIdx((cur) => (cur === exIdx ? null : exIdx))
                  }
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.97] ${
                    alternatives.length === 0
                      ? "cursor-not-allowed border-white/[0.05] bg-[#0A0C0A]/50 text-[#525852]"
                      : isSwapOpen
                        ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                        : "border-white/[0.12] bg-[#0A0C0A] text-[#F7F9F5] hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                  }`}
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                  <span className="truncate">Cambiar máquina</span>
                </button>

                <button
                  type="button"
                  disabled={!prevLog}
                  onClick={() => copyAllPreviousSets(exIdx, exDraft.exerciseId)}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.97] ${
                    !prevLog
                      ? "cursor-not-allowed border-white/[0.05] bg-[#0A0C0A]/50 text-[#525852]"
                      : isCopied
                      ? "animate-kilo-pop border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                      : "border-white/[0.12] bg-[#0A0C0A] text-[#F7F9F5] hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      <span className="truncate">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                      <span className="truncate">
                        {prevLog ? "Copiar anterior" : "Sin historial"}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsExerciseDrawerOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#F7F9F5] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-[0.97]"
                >
                  <ListChecks className="h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                  <span className="truncate">Otro ejercicio</span>
                </button>
              </div>

              {isSwapOpen && alternatives.length > 0 && (
                <div className="animate-kilo-slide-down mt-3 rounded-2xl border border-[#C8F542]/30 bg-[#0A0C0A] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
                    ¿Máquina ocupada? Cambiar por ({exerciseMeta?.muscleGroup}):
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {alternatives.map((alt) => (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => replaceExercise(exIdx, alt.id)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/[0.12] bg-[#1E2424] px-3 py-2 text-left text-xs font-semibold text-white transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-[0.99]"
                      >
                        <span className="truncate">{alt.name}</span>
                        <span className="shrink-0 text-[10px] font-bold text-[#ACB7B4]">
                          {alt.equipment ?? "Elegir"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isVideoOpen && (
                <div className="animate-kilo-slide-down mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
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
                    <p className="p-4 text-center text-xs text-[#ACB7B4]">
                      No hay enlace de YouTube válido para este ejercicio.
                    </p>
                  )}
                </div>
              )}

              {/* Series sin bloqueos: podés abrir cualquier serie en el orden que quieras */}
              <div className="mt-3.5 space-y-2">
                {(() => {
                  const activeSetIdx = activeSetIdxForEx;

                  return exDraft.sets.map((set, setIdx) => {
                    const prevSet =
                      prevLog?.sets[setIdx] ??
                      (prevLog && prevLog.sets.length > 0
                        ? prevLog.sets[prevLog.sets.length - 1]
                        : undefined);
                    const setKey = `${exIdx}-${setIdx}`;
                    const isEditing = editingSetKey === setKey;
                    const isActive = !set.completed && setIdx === activeSetIdx;
                    const isPendingCollapsed =
                      !set.completed && setIdx !== activeSetIdx;

                    // Caso 1: Serie completada (resumen compacto editable al toque)
                    if (set.completed && !isEditing) {
                      return (
                        <div
                          key={set.setNumber}
                          className="animate-kilo-pop flex items-center justify-between gap-2 rounded-2xl border border-[#C8F542]/30 bg-[#C8F542]/[0.08] px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="animate-kilo-pop flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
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
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1E2424] text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // Caso 3: Serie pendiente (siempre elegible al toque)
                    if (isPendingCollapsed) {
                      return (
                        <button
                          key={set.setNumber}
                          type="button"
                          onClick={() => {
                            setEditingSetKey(null);
                            setSelectedSetByEx((prev) => ({
                              ...prev,
                              [exDraft.routineExerciseId]: setIdx,
                            }));
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/[0.12] bg-[#0A0C0A]/75 px-3.5 py-2.5 text-left transition-colors hover:border-[#C8F542]/40 active:scale-[0.99]"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#85928E]" />
                            <span className="text-xs font-bold uppercase tracking-wide text-[#ACB7B4]">
                              Serie {set.setNumber}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="tabular-nums text-[11px] font-medium text-[#85928E]">
                              {prevSet
                                ? `Ant: ${prevSet.weightKg} kg × ${prevSet.reps}`
                                : "Pendiente"}
                            </span>
                            <span className="rounded-full border border-white/[0.12] bg-[#1E2424] px-2 py-0.5 text-[10px] font-bold text-[#C8F542]">
                              Abrir
                            </span>
                          </div>
                        </button>
                      );
                    }

                    // Caso 2: Serie activa actual o en edición
                    return (
                      <div
                        key={set.setNumber}
                        className="animate-kilo-slide-down space-y-3 rounded-2xl border border-[#C8F542]/50 bg-[#0A0C0A] p-3.5 shadow-[0_0_24px_rgba(200,245,66,0.06)]"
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
                              className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#1E2424] px-2.5 py-1 text-[11px] font-medium text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
                              title="Tocar para copiar esta serie anterior"
                            >
                              <span className="text-[#85928E]">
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
                          {/* Campo Peso (kg): se expande con - / + cuando está seleccionado */}
                          <div
                            className={`flex h-12 items-center gap-1 rounded-xl border bg-[#0A0C0A] p-1 transition-all duration-200 focus-within:border-[#C8F542] ${
                              activeStepperField === "weight"
                                ? "flex-1"
                                : "w-24 shrink-0"
                            } ${
                              fieldFlashKey === `${setKey}-weight`
                                ? "scale-[1.03] border-[#C8F542]"
                                : activeStepperField === "weight"
                                  ? "border-[#C8F542]/50"
                                  : "border-white/[0.12]"
                            }`}
                          >
                            {activeStepperField === "weight" && (
                              <button
                                type="button"
                                disabled={set.weightKg <= 0}
                                onClick={() => adjustWeight(exIdx, setIdx, -2.5)}
                                className="animate-kilo-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                                aria-label={`Restar 2.5 kg a serie ${set.setNumber}`}
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                            )}

                            <div className="relative flex min-w-0 flex-1 items-center">
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                min="0"
                                value={set.weightKg === 0 ? "" : set.weightKg}
                                placeholder="0"
                                onFocus={() => {
                                  setActiveStepperField("weight");
                                  handleFieldFocus("set");
                                }}
                                onBlur={() => handleFieldBlur("set")}
                                onClick={() => setActiveStepperField("weight")}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  updateSetField(exIdx, setIdx, {
                                    weightKg: Number.isNaN(val)
                                      ? 0
                                      : Math.max(0, val),
                                  });
                                }}
                                className={`tabular-nums h-10 w-full min-w-0 bg-transparent pl-2 pr-6 text-center text-base font-extrabold outline-none transition-colors [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                  fieldFlashKey === `${setKey}-weight`
                                    ? "text-[#C8F542]"
                                    : "text-white"
                                }`}
                                aria-label={`Peso en kg serie ${set.setNumber}`}
                              />
                              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#85928E]">
                                kg
                              </span>
                            </div>

                            {activeStepperField === "weight" && (
                              <button
                                type="button"
                                onClick={() => adjustWeight(exIdx, setIdx, 2.5)}
                                className="animate-kilo-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                                aria-label={`Sumar 2.5 kg a serie ${set.setNumber}`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          {/* Campo Repeticiones (reps): se expande con - / + cuando está seleccionado */}
                          <div
                            className={`flex h-12 items-center gap-1 rounded-xl border bg-[#0A0C0A] p-1 transition-all duration-200 focus-within:border-[#C8F542] ${
                              activeStepperField === "reps"
                                ? "flex-1"
                                : "w-24 shrink-0"
                            } ${
                              fieldFlashKey === `${setKey}-reps`
                                ? "scale-[1.03] border-[#C8F542]"
                                : activeStepperField === "reps"
                                  ? "border-[#C8F542]/50"
                                  : "border-white/[0.12]"
                            }`}
                          >
                            {activeStepperField === "reps" && (
                              <button
                                type="button"
                                disabled={set.reps <= 0}
                                onClick={() => adjustReps(exIdx, setIdx, -1)}
                                className="animate-kilo-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                                aria-label={`Restar 1 repetición a serie ${set.setNumber}`}
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                            )}

                            <div className="relative flex min-w-0 flex-1 items-center">
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={set.reps === 0 ? "" : set.reps}
                                placeholder="0"
                                onFocus={() => {
                                  setActiveStepperField("reps");
                                  handleFieldFocus("set");
                                }}
                                onBlur={() => handleFieldBlur("set")}
                                onClick={() => setActiveStepperField("reps")}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  updateSetField(exIdx, setIdx, {
                                    reps: Number.isNaN(val)
                                      ? 0
                                      : Math.max(0, val),
                                  });
                                }}
                                className={`tabular-nums h-10 w-full min-w-0 bg-transparent pl-1.5 pr-8 text-center text-base font-extrabold outline-none transition-colors [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                  fieldFlashKey === `${setKey}-reps`
                                    ? "text-[#C8F542]"
                                    : "text-white"
                                }`}
                                aria-label={`Repeticiones serie ${set.setNumber}`}
                              />
                              <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-[#85928E]">
                                reps
                              </span>
                            </div>

                            {activeStepperField === "reps" && (
                              <button
                                type="button"
                                onClick={() => adjustReps(exIdx, setIdx, 1)}
                                className="animate-kilo-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1E2424] text-white transition-all hover:border-[#C8F542]/50 hover:bg-[#272F2F] hover:text-[#C8F542] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                                aria-label={`Sumar 1 repetición a serie ${set.setNumber}`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            )}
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
                          <div className="grid w-full grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => uncompleteSet(exIdx, setIdx)}
                              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
                            >
                              <span className="truncate">Desmarcar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSetKey(null)}
                              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                            >
                              <Check className="h-4 w-4 shrink-0 stroke-[2.75]" />
                              <span className="truncate">Guardar cambios</span>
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
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#85928E] hover:bg-[#272F2F] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar última
                  </button>
                )}
              </div>
              </div>
            </section>
          );
        })()}

        {/* Notas de la sesión desplegables */}
        <section
          className={`rounded-[24px] border bg-[#1E2424] transition-colors ${
            isNotesFocused ? "border-[#C8F542]/45" : "border-white/[0.12]"
          }`}
        >
          <button
            type="button"
            onClick={() => setIsNotesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ACB7B4]">
              <StickyNote className="h-3.5 w-3.5 text-[#C8F542]" />
              Notas de la sesión
              {sessionNotes.trim() && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8F542]" />
              )}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#85928E] transition-transform ${
                isNotesOpen ? "rotate-180 text-[#C8F542]" : ""
              }`}
            />
          </button>

          {isNotesOpen && (
            <div className="animate-kilo-slide-down border-t border-white/[0.08] px-4 pb-4 pt-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="session-notes"
                  className="text-[11px] font-medium text-[#85928E]"
                >
                  Sensaciones, fatiga o técnica para tu profe
                </label>
                {isNotesFocused && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => notesTextareaRef.current?.blur()}
                    className="animate-kilo-pop rounded-full bg-[#C8F542] px-3 py-1 text-[11px] font-extrabold text-[#0A0C0A] transition-colors hover:bg-[#B7E632]"
                  >
                    Listo
                  </button>
                )}
              </div>
              <textarea
                ref={notesTextareaRef}
                id="session-notes"
                rows={isNotesFocused ? 4 : 2}
                value={sessionNotes}
                onFocus={() => handleFieldFocus("notes")}
                onBlur={() => handleFieldBlur("notes")}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Sensaciones, fatiga, técnica o molestias para que vea tu entrenador..."
                className="mt-2 w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] p-3 text-base text-white placeholder-[#525852] outline-none focus:border-[#C8F542] sm:text-sm"
              />
            </div>
          )}
        </section>

        {warningMsg && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            {warningMsg}
          </div>
        )}
      </main>

      {/* Footer Sticky estilo Next Exercise / Finalizar */}
      <footer
        className={`fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-white/[0.12] bg-[#0A0C0A]/95 px-4 py-3 backdrop-blur-xl transition-all duration-200 ${
          isFooterHidden
            ? "pointer-events-none translate-y-full opacity-0"
            : "translate-y-0 opacity-100"
        }`}
      >
        {allWorkoutDone ? (
          <button
            type="button"
            onClick={() => handleFinishWorkout(Boolean(warningMsg))}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-extrabold text-[#0A0C0A] shadow-[0_8px_24px_rgba(200,245,66,0.28)] transition-all hover:bg-[#B7E632] active:scale-[0.98]"
          >
            <span>Finalizar Entrenamiento</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <div className="grid w-full grid-cols-2 gap-2.5">
            {stats.completedSets > 0 ? (
              <button
                type="button"
                onClick={() => handleFinishWorkout(Boolean(warningMsg))}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#141919] px-3 text-xs font-bold text-white transition-all hover:border-white/25 active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Finalizar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsExerciseDrawerOpen(true)}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#141919] px-3 text-xs font-bold text-white transition-all hover:border-[#C8F542]/50 active:scale-[0.98] sm:text-sm"
              >
                <ListChecks className="h-4 w-4 shrink-0 text-[#C8F542]" />
                <span className="truncate">Lista ({drafts.length})</span>
              </button>
            )}

            {nextPendingAfterActive !== -1 ? (
              <button
                type="button"
                onClick={() => goToExercise(nextPendingAfterActive)}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632] active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Siguiente</span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinishWorkout(Boolean(warningMsg))}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632] active:scale-[0.98] sm:text-sm"
              >
                <span className="truncate">Finalizar</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        )}
      </footer>

      {/* Selector rápido de ejercicios (por si una máquina está ocupada) */}
      {isExerciseDrawerOpen && (
        <div
          onClick={() => setIsExerciseDrawerOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-kilo-fade-up flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-white/[0.12] bg-[#1E2424] p-4 shadow-2xl sm:rounded-[28px] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.12] pb-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                  <ListChecks className="h-3.5 w-3.5" />
                  Cambiar orden
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-white">
                  Ejercicios de hoy
                </h3>
                <p className="text-xs text-[#ACB7B4]">
                  ¿Máquina ocupada? Elegí cualquiera para hacerlo ahora.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExerciseDrawerOpen(false)}
                aria-label="Cerrar selector"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#141919] text-[#ACB7B4] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto py-3 pr-0.5">
              {drafts.map((item, idx) => {
                const exMeta = exerciseMap.get(item.exerciseId);
                const doneCount = item.sets.filter((s) => s.completed).length;
                const isDone =
                  item.sets.length > 0 && doneCount === item.sets.length;
                const isCurrent = idx === safeActiveExIdx;

                return (
                  <button
                    key={item.routineExerciseId}
                    type="button"
                    onClick={() => {
                      goToExercise(idx);
                      setIsExerciseDrawerOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all active:scale-[0.99] ${
                      isCurrent
                        ? "border-[#C8F542] bg-[#C8F542]/10"
                        : "border-white/[0.1] bg-[#141919] hover:border-white/25"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <MuscleGroupGraphic
                        muscleGroup={exMeta?.muscleGroup ?? "Pecho"}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-white">
                          {idx + 1}. {exMeta?.name ?? "Ejercicio"}
                        </p>
                        <p className="tabular-nums mt-0.5 text-[11px] text-[#ACB7B4]">
                          {exMeta?.muscleGroup ?? "General"} · {doneCount}/
                          {item.sets.length} series
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        isDone
                          ? "bg-[#C8F542] text-[#0A0C0A]"
                          : isCurrent
                            ? "border border-[#C8F542]/50 bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-[#0A0C0A] text-[#85928E]"
                      }`}
                    >
                      {isDone ? "Listo ✓" : isCurrent ? "Actual" : "Elegir"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
