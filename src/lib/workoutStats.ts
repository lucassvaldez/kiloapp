import { Exercise, LoggedSet, Routine, WorkoutSession } from "@/types";

const MONTHS_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/**
 * Formatea YYYY-MM-DD a "12 dic" sin desplazamientos por zona horaria.
 */
export function formatDateShort(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  const monthName = MONTHS_ES[monthIdx] ?? parts[1];
  if (Number.isNaN(day)) return isoDate;
  return `${day} ${monthName}`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function calculateSessionVolume(session: WorkoutSession): number {
  return Math.round(
    session.exercises.reduce((acc, ex) => {
      const exVol = ex.sets.reduce((setAcc, s) => {
        if (!s.completed) return setAcc;
        return setAcc + s.weightKg * s.reps;
      }, 0);
      return acc + exVol;
    }, 0)
  );
}

export function countCompletedSets(session: WorkoutSession): number {
  return session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
}

export function getSortedStudentSessions(
  sessions: WorkoutSession[],
  studentId: string
): WorkoutSession[] {
  return sessions
    .filter((s) => s.studentId === studentId)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getLastExerciseLog(
  sessions: WorkoutSession[],
  studentId: string,
  exerciseId: string
): { date: string; sets: LoggedSet[] } | null {
  const sorted = getSortedStudentSessions(sessions, studentId);
  for (const session of sorted) {
    const found = session.exercises.find(
      (ex) => ex.exerciseId === exerciseId && ex.sets.length > 0
    );
    if (found) {
      return {
        date: session.date,
        sets: found.sets,
      };
    }
  }
  return null;
}

export interface ExerciseProgressPoint {
  date: string;
  label: string;
  maxWeight: number;
  bestReps: number;
  estimated1RM: number;
  totalVolume: number;
}

export function getExerciseProgressPoints(
  sessions: WorkoutSession[],
  studentId: string,
  exerciseId: string
): ExerciseProgressPoint[] {
  const chronological = sessions
    .filter((s) => s.studentId === studentId)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const points: ExerciseProgressPoint[] = [];

  for (const session of chronological) {
    const logged = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!logged) continue;

    const validSets = logged.sets.filter((s) => s.completed && s.reps > 0);
    if (validSets.length === 0) continue;

    let maxWeight = 0;
    let bestReps = 0;
    let best1RM = 0;
    let totalVolume = 0;

    for (const set of validSets) {
      totalVolume += set.weightKg * set.reps;
      const epley = calculateEstimated1RM(set.weightKg, set.reps);
      if (epley > best1RM) best1RM = epley;

      if (
        set.weightKg > maxWeight ||
        (set.weightKg === maxWeight && set.reps > bestReps)
      ) {
        maxWeight = set.weightKg;
        bestReps = set.reps;
      }
    }

    points.push({
      date: session.date,
      label: formatDateShort(session.date),
      maxWeight,
      bestReps,
      estimated1RM: best1RM,
      totalVolume: Math.round(totalVolume),
    });
  }

  return points;
}

export interface PersonalRecordItem {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  maxWeight: number;
  repsAtMax: number;
  estimated1RM: number;
  date: string;
}

export function getStudentPersonalRecords(
  sessions: WorkoutSession[],
  studentId: string,
  exercises: Exercise[]
): PersonalRecordItem[] {
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
  const bestByExercise = new Map<string, PersonalRecordItem>();

  const studentSessions = sessions
    .filter((s) => s.studentId === studentId)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const session of studentSessions) {
    for (const logged of session.exercises) {
      const meta = exerciseMap.get(logged.exerciseId);
      if (!meta) continue;

      for (const set of logged.sets) {
        if (!set.completed || set.reps <= 0) continue;
        const epley = calculateEstimated1RM(set.weightKg, set.reps);
        const existing = bestByExercise.get(logged.exerciseId);

        const isBetterWeight =
          !existing ||
          set.weightKg > existing.maxWeight ||
          (set.weightKg === existing.maxWeight && set.reps > existing.repsAtMax);

        if (isBetterWeight) {
          bestByExercise.set(logged.exerciseId, {
            exerciseId: logged.exerciseId,
            exerciseName: meta.name,
            muscleGroup: meta.muscleGroup,
            maxWeight: set.weightKg,
            repsAtMax: set.reps,
            estimated1RM: Math.max(epley, existing?.estimated1RM ?? 0),
            date: session.date,
          });
        } else if (existing && epley > existing.estimated1RM) {
          bestByExercise.set(logged.exerciseId, {
            ...existing,
            estimated1RM: epley,
          });
        }
      }
    }
  }

  return Array.from(bestByExercise.values()).sort(
    (a, b) => b.maxWeight - a.maxWeight || b.repsAtMax - a.repsAtMax
  );
}

export function getSuggestedNextDayId(
  routine: Routine | undefined,
  sessions: WorkoutSession[],
  studentId: string
): string | null {
  if (!routine || routine.days.length === 0) return null;
  const sorted = getSortedStudentSessions(sessions, studentId);
  if (sorted.length === 0) return routine.days[0].id;

  const lastDayId = sorted[0].routineDayId;
  const lastIndex = routine.days.findIndex((d) => d.id === lastDayId);
  if (lastIndex === -1) return routine.days[0].id;

  const nextIndex = (lastIndex + 1) % routine.days.length;
  return routine.days[nextIndex].id;
}

export const WEEK_DAY_LETTERS = ["L", "M", "X", "J", "V", "S", "D"] as const;

export interface WeeklyStreakDay {
  letter: string;
  isoDate: string;
  completed: boolean;
  isToday: boolean;
}

export interface StudentStreakInfo {
  streakDays: number;
  weekDays: WeeklyStreakDay[];
}

function parseLocalIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysLocal(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function getStudentWeeklyStreak(
  sessions: WorkoutSession[],
  studentId: string,
  todayIso: string
): StudentStreakInfo {
  const trainedDates = new Set(
    sessions.filter((s) => s.studentId === studentId).map((s) => s.date)
  );

  const todayDate = parseLocalIsoDate(todayIso);
  // getDay(): 0 = Domingo, 1 = Lunes ... 6 = Sábado -> convertir a índice Lunes=0..Domingo=6
  const dayOfWeekIndex = (todayDate.getDay() + 6) % 7;
  const mondayDate = addDaysLocal(todayDate, -dayOfWeekIndex);

  const weekDays: WeeklyStreakDay[] = WEEK_DAY_LETTERS.map((letter, idx) => {
    const dayDate = addDaysLocal(mondayDate, idx);
    const iso = toLocalIsoDate(dayDate);
    return {
      letter,
      isoDate: iso,
      completed: trainedDates.has(iso),
      isToday: iso === todayIso,
    };
  });

  // Contar racha consecutiva: si hoy entrenó arranca desde hoy; si aún no, desde ayer
  let cursor = trainedDates.has(todayIso)
    ? todayDate
    : addDaysLocal(todayDate, -1);

  let streakDays = 0;
  while (trainedDates.has(toLocalIsoDate(cursor))) {
    streakDays += 1;
    cursor = addDaysLocal(cursor, -1);
  }

  return { streakDays, weekDays };
}
