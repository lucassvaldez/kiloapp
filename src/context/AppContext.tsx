"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  INITIAL_EXERCISES,
  INITIAL_ROUTINES,
  INITIAL_STUDENTS,
  INITIAL_TRAINERS,
  INITIAL_WORKOUT_SESSIONS,
} from "@/data/mockData";
import {
  Exercise,
  ExperienceLevel,
  Routine,
  Student,
  Trainer,
  UserRole,
  WorkoutSession,
} from "@/types";

const STORAGE_KEY = "kiloapp_mvp_state_v8";

interface PersistedState {
  currentRole: UserRole | null;
  activeTrainerId: string;
  activeStudentId: string;
  trainers: Trainer[];
  students: Student[];
  exercises: Exercise[];
  routines: Routine[];
  workoutSessions: WorkoutSession[];
}

const DEFAULT_STATE: PersistedState = {
  currentRole: null,
  activeTrainerId: "trainer-1",
  activeStudentId: "student-1",
  trainers: INITIAL_TRAINERS,
  students: INITIAL_STUDENTS,
  exercises: INITIAL_EXERCISES,
  routines: INITIAL_ROUTINES,
  workoutSessions: INITIAL_WORKOUT_SESSIONS,
};

interface RegisterTrainerInput {
  name: string;
  email: string;
  studioName: string;
  specialty: string;
}

interface AddStudentInput {
  name: string;
  email?: string;
  phone?: string;
  goal?: string;
}

interface AddExerciseInput {
  name: string;
  muscleGroup: Exercise["muscleGroup"];
  youtubeUrl: string;
  scope: "global" | "trainer";
  equipment?: string;
  notes?: string;
}

interface CompleteOnboardingInput {
  name: string;
  age: number;
  phone: string;
  email?: string;
  experienceLevel: ExperienceLevel;
  goal?: string;
  healthNotes?: string;
}

interface UpdateStudentProfileInput {
  name: string;
  age?: number;
  phone: string;
  email?: string;
  experienceLevel?: ExperienceLevel;
  goal?: string;
  healthNotes?: string;
}

interface LoginResult {
  ok: boolean;
  role?: UserRole;
  redirectPath?: string;
  needsOnboarding?: boolean;
  studentId?: string;
  error?: string;
}

interface AppContextValue extends PersistedState {
  isHydrated: boolean;
  activeTrainer: Trainer | undefined;
  activeStudent: Student | undefined;
  setRole: (role: UserRole | null) => void;
  setActiveTrainerId: (id: string) => void;
  setActiveStudentId: (id: string) => void;
  registerTrainer: (data: RegisterTrainerInput) => string;
  loginWithCredentials: (email: string) => LoginResult;
  loginWithInviteCode: (code: string) => LoginResult;
  completeStudentOnboarding: (
    studentId: string,
    data: CompleteOnboardingInput
  ) => void;
  updateStudentProfile: (
    studentId: string,
    data: UpdateStudentProfileInput
  ) => void;
  addStudent: (data: AddStudentInput) => Student;
  toggleStudentStatus: (studentId: string) => void;
  addExercise: (data: AddExerciseInput) => Exercise;
  updateExercise: (
    exerciseId: string,
    patch: Partial<Omit<Exercise, "id" | "scope">>
  ) => void;
  deleteExercise: (exerciseId: string) => void;
  saveRoutine: (routine: Routine) => void;
  addWorkoutSession: (session: WorkoutSession) => void;
  updateTrainer: (
    trainerId: string,
    patch: {
      name: string;
      studioName: string;
      specialty: string;
      email: string;
      age?: number;
      phone?: string;
      bio?: string;
      instagram?: string;
      tiktok?: string;
      youtube?: string;
      website?: string;
    }
  ) => void;
  toggleTrainerStatus: (trainerId: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: PersistedState = DEFAULT_STATE;

function parseStoredState(raw: string | null): PersistedState {
  if (!raw) return DEFAULT_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      currentRole: parsed.currentRole ?? DEFAULT_STATE.currentRole,
      activeTrainerId: parsed.activeTrainerId ?? DEFAULT_STATE.activeTrainerId,
      activeStudentId: parsed.activeStudentId ?? DEFAULT_STATE.activeStudentId,
      trainers: Array.isArray(parsed.trainers)
        ? parsed.trainers
        : DEFAULT_STATE.trainers,
      students: Array.isArray(parsed.students)
        ? parsed.students
        : DEFAULT_STATE.students,
      exercises: Array.isArray(parsed.exercises)
        ? parsed.exercises
        : DEFAULT_STATE.exercises,
      routines: Array.isArray(parsed.routines)
        ? parsed.routines
        : DEFAULT_STATE.routines,
      workoutSessions: Array.isArray(parsed.workoutSessions)
        ? parsed.workoutSessions
        : DEFAULT_STATE.workoutSessions,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function getClientSnapshot(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = parseStoredState(raw);
    }
  } catch {
    cachedSnapshot = DEFAULT_STATE;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): PersistedState {
  return DEFAULT_STATE;
}

function subscribeStore(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function writeStoreState(updater: (prev: PersistedState) => PersistedState) {
  const prev = getClientSnapshot();
  const next = updater(prev);
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = next;
  } catch {
    cachedSnapshot = next;
  }
  listeners.forEach((listener) => listener());
}

const emptySubscribe = () => () => {};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const setState = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      writeStoreState(updater);
    },
    []
  );

  const setRole = useCallback(
    (role: UserRole | null) => {
      setState((prev) => ({ ...prev, currentRole: role }));
    },
    [setState]
  );

  const setActiveTrainerId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeTrainerId: id }));
    },
    [setState]
  );

  const setActiveStudentId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeStudentId: id }));
    },
    [setState]
  );

  const registerTrainer = useCallback(
    (data: RegisterTrainerInput) => {
      const newId = `trainer-${Date.now()}`;
      const newTrainer: Trainer = {
        id: newId,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        studioName: data.studioName.trim(),
        specialty: data.specialty.trim() || "Entrenamiento Personalizado",
        avatarInitials: getInitials(data.name),
        status: "active",
        joinedAt: new Date().toISOString().slice(0, 10),
        studentsCount: 0,
      };

      setState((prev) => ({
        ...prev,
        trainers: [newTrainer, ...prev.trainers],
        activeTrainerId: newId,
        currentRole: "trainer",
      }));

      return newId;
    },
    [setState]
  );

  const loginWithCredentials = useCallback(
    (email: string): LoginResult => {
      const normalized = email.trim().toLowerCase();
      if (!normalized) {
        return { ok: false, error: "Ingresá tu email para continuar." };
      }

      if (normalized === "admin@kiloapp.fit") {
        setState((prev) => ({ ...prev, currentRole: "super_admin" }));
        return { ok: true, role: "super_admin", redirectPath: "/admin" };
      }

      const matchedTrainer = state.trainers.find(
        (t) => t.email.toLowerCase() === normalized
      );
      if (matchedTrainer) {
        if (matchedTrainer.status === "suspended") {
          return {
            ok: false,
            error:
              "Esta cuenta de entrenador se encuentra suspendida en el demo.",
          };
        }
        setState((prev) => ({
          ...prev,
          activeTrainerId: matchedTrainer.id,
          currentRole: "trainer",
        }));
        return { ok: true, role: "trainer", redirectPath: "/trainer" };
      }

      const matchedStudent = state.students.find(
        (s) => s.email.toLowerCase() === normalized
      );
      if (matchedStudent) {
        setState((prev) => ({
          ...prev,
          activeStudentId: matchedStudent.id,
          currentRole: "student",
        }));
        return { ok: true, role: "student", redirectPath: "/student" };
      }

      return {
        ok: false,
        error:
          "Email no reconocido en el entorno local. Usá los accesos rápidos demo o registrate como Entrenador.",
      };
    },
    [setState, state.students, state.trainers]
  );

  const loginWithInviteCode = useCallback(
    (code: string): LoginResult => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) {
        return {
          ok: false,
          error: "Ingresá el código de invitación que te compartió tu entrenador.",
        };
      }

      const student = state.students.find(
        (s) => s.inviteCode.toUpperCase() === normalized
      );
      if (!student) {
        return {
          ok: false,
          error:
            "Código no reconocido. Verificá que esté bien escrito (ej. KILO-LV92).",
        };
      }

      if (student.status === "inactive") {
        return {
          ok: false,
          error:
            "Tu acceso de alumno está inactivo. Consultá con tu entrenador para reactivarlo.",
        };
      }

      if (student.onboardingCompleted === false) {
        return {
          ok: true,
          role: "student",
          needsOnboarding: true,
          studentId: student.id,
        };
      }

      setState((prev) => ({
        ...prev,
        activeStudentId: student.id,
        activeTrainerId: student.trainerId,
        currentRole: "student",
      }));
      return { ok: true, role: "student", redirectPath: "/student" };
    },
    [setState, state.students]
  );

  const applyStudentProfilePatch = (
    student: Student,
    data: UpdateStudentProfileInput
  ): Student => {
    const trimmedName = data.name.trim();
    return {
      ...student,
      name: trimmedName,
      avatarInitials: getInitials(trimmedName),
      age: data.age,
      phone: data.phone.trim(),
      email: data.email?.trim().toLowerCase() || "",
      experienceLevel: data.experienceLevel,
      goal: data.goal?.trim() || "Entrenamiento General",
      healthNotes: data.healthNotes?.trim() || undefined,
      onboardingCompleted: true,
    };
  };

  const completeStudentOnboarding = useCallback(
    (studentId: string, data: CompleteOnboardingInput) => {
      let matchedTrainerId = state.activeTrainerId;

      setState((prev) => {
        const updatedStudents = prev.students.map((s) => {
          if (s.id !== studentId) return s;
          matchedTrainerId = s.trainerId;
          return applyStudentProfilePatch(s, {
            ...data,
            goal: data.goal?.trim() || s.goal || "Entrenamiento General",
          });
        });

        return {
          ...prev,
          students: updatedStudents,
          activeStudentId: studentId,
          activeTrainerId: matchedTrainerId,
          currentRole: "student",
        };
      });
    },
    [setState, state.activeTrainerId]
  );

  const updateStudentProfile = useCallback(
    (studentId: string, data: UpdateStudentProfileInput) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? applyStudentProfilePatch(s, data) : s
        ),
      }));
    },
    [setState]
  );

  const addStudent = useCallback(
    (data: AddStudentInput): Student => {
      const id = `student-${Date.now()}`;
      const initials = getInitials(data.name);
      const randomNum = Math.floor(10 + Math.random() * 89);
      const routineId = `routine-${Date.now()}`;
      const newStudent: Student = {
        id,
        trainerId: state.activeTrainerId,
        name: data.name.trim(),
        email: data.email?.trim().toLowerCase() || "",
        phone: data.phone?.trim() || "",
        goal: data.goal?.trim() || "Entrenamiento General",
        onboardingCompleted: false,
        avatarInitials: initials,
        status: "active",
        joinedAt: new Date().toISOString().slice(0, 10),
        inviteCode: `KILO-${initials}${randomNum}`,
        currentRoutineId: routineId,
      };

      const emptyRoutine: Routine = {
        id: routineId,
        studentId: id,
        trainerId: state.activeTrainerId,
        name: `Plan Inicial · ${newStudent.name}`,
        description: "Rutina asignada desde el constructor de KiloApp.",
        updatedAt: new Date().toISOString().slice(0, 10),
        days: [
          {
            id: `${routineId}-day-1`,
            dayNumber: 1,
            name: "Día 1 · Base",
            focus: "Sesión Inicial",
            bodyFocus: "full_body",
            exercises: [],
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        routines: [emptyRoutine, ...prev.routines],
      }));

      return newStudent;
    },
    [setState, state.activeTrainerId]
  );

  const toggleStudentStatus = useCallback(
    (studentId: string) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, status: s.status === "active" ? "inactive" : "active" }
            : s
        ),
      }));
    },
    [setState]
  );

  const addExercise = useCallback(
    (data: AddExerciseInput): Exercise => {
      const newExercise: Exercise = {
        id: `ex-${Date.now()}`,
        name: data.name.trim(),
        muscleGroup: data.muscleGroup,
        youtubeUrl: data.youtubeUrl.trim(),
        scope: data.scope,
        createdByTrainerId:
          data.scope === "trainer" ? state.activeTrainerId : undefined,
        equipment: data.equipment?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        exercises: [newExercise, ...prev.exercises],
      }));
      return newExercise;
    },
    [setState, state.activeTrainerId]
  );

  const updateExercise = useCallback(
    (
      exerciseId: string,
      patch: Partial<Omit<Exercise, "id" | "scope">>
    ) => {
      setState((prev) => ({
        ...prev,
        exercises: prev.exercises.map((e) =>
          e.id === exerciseId ? { ...e, ...patch } : e
        ),
      }));
    },
    [setState]
  );

  const deleteExercise = useCallback(
    (exerciseId: string) => {
      setState((prev) => ({
        ...prev,
        exercises: prev.exercises.filter((e) => e.id !== exerciseId),
      }));
    },
    [setState]
  );

  const saveRoutine = useCallback(
    (routine: Routine) => {
      setState((prev) => {
        const exists = prev.routines.some((r) => r.id === routine.id);
        const updatedRoutines = exists
          ? prev.routines.map((r) => (r.id === routine.id ? routine : r))
          : [routine, ...prev.routines];
        return {
          ...prev,
          routines: updatedRoutines,
        };
      });
    },
    [setState]
  );

  const addWorkoutSession = useCallback(
    (session: WorkoutSession) => {
      setState((prev) => ({
        ...prev,
        workoutSessions: [session, ...prev.workoutSessions],
      }));
    },
    [setState]
  );

  const updateTrainer = useCallback(
    (
      trainerId: string,
      patch: {
        name: string;
        studioName: string;
        specialty: string;
        email: string;
        age?: number;
        phone?: string;
        bio?: string;
        instagram?: string;
        tiktok?: string;
        youtube?: string;
        website?: string;
      }
    ) => {
      setState((prev) => ({
        ...prev,
        trainers: prev.trainers.map((t) =>
          t.id === trainerId
            ? {
                ...t,
                name: patch.name.trim(),
                studioName: patch.studioName.trim(),
                specialty: patch.specialty.trim(),
                email: patch.email.trim().toLowerCase(),
                age: patch.age,
                phone: patch.phone?.trim() || undefined,
                bio: patch.bio?.trim() || undefined,
                instagram: patch.instagram?.trim() || undefined,
                tiktok: patch.tiktok?.trim() || undefined,
                youtube: patch.youtube?.trim() || undefined,
                website: patch.website?.trim() || undefined,
                avatarInitials: getInitials(patch.name),
              }
            : t
        ),
      }));
    },
    [setState]
  );

  const toggleTrainerStatus = useCallback(
    (trainerId: string) => {
      setState((prev) => ({
        ...prev,
        trainers: prev.trainers.map((t) =>
          t.id === trainerId
            ? { ...t, status: t.status === "active" ? "suspended" : "active" }
            : t
        ),
      }));
    },
    [setState]
  );

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar
    }
    cachedRaw = null;
    cachedSnapshot = DEFAULT_STATE;
    setState(() => DEFAULT_STATE);
  }, [setState]);

  const activeTrainer = useMemo(
    () =>
      state.trainers.find((t) => t.id === state.activeTrainerId) ??
      state.trainers[0],
    [state.trainers, state.activeTrainerId]
  );

  const activeStudent = useMemo(
    () =>
      state.students.find((s) => s.id === state.activeStudentId) ??
      state.students[0],
    [state.students, state.activeStudentId]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      isHydrated,
      activeTrainer,
      activeStudent,
      setRole,
      setActiveTrainerId,
      setActiveStudentId,
      registerTrainer,
      loginWithCredentials,
      loginWithInviteCode,
      completeStudentOnboarding,
      updateStudentProfile,
      addStudent,
      toggleStudentStatus,
      addExercise,
      updateExercise,
      deleteExercise,
      saveRoutine,
      addWorkoutSession,
      updateTrainer,
      toggleTrainerStatus,
      resetDemoData,
    }),
    [
      state,
      isHydrated,
      activeTrainer,
      activeStudent,
      setRole,
      setActiveTrainerId,
      setActiveStudentId,
      registerTrainer,
      loginWithCredentials,
      loginWithInviteCode,
      completeStudentOnboarding,
      updateStudentProfile,
      addStudent,
      toggleStudentStatus,
      addExercise,
      updateExercise,
      deleteExercise,
      saveRoutine,
      addWorkoutSession,
      updateTrainer,
      toggleTrainerStatus,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp debe usarse dentro de un <AppProvider>");
  }
  return context;
}
