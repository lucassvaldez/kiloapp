export type UserRole = "super_admin" | "trainer" | "student";

export type MuscleGroup =
  | "Pecho"
  | "Espalda"
  | "Hombros"
  | "Bíceps"
  | "Tríceps"
  | "Cuádriceps"
  | "Isquiotibiales"
  | "Glúteos"
  | "Gemelos"
  | "Abdomen"
  | "Cardio";

export interface Trainer {
  id: string;
  name: string;
  email: string;
  studioName: string;
  specialty: string;
  age?: number;
  phone?: string;
  bio?: string;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  website?: string;
  paymentAlias?: string;
  inviteCredits?: number;
  avatarInitials: string;
  status: "active" | "suspended";
  joinedAt: string;
  studentsCount?: number;
}

export type ExperienceLevel = "Principiante" | "Intermedio" | "Avanzado";

export type FeeStatus = "paid" | "due_soon" | "overdue";

export interface Student {
  id: string;
  trainerId: string;
  name: string;
  email: string;
  phone: string;
  goal: string;
  age?: number;
  experienceLevel?: ExperienceLevel;
  healthNotes?: string;
  onboardingCompleted?: boolean;
  monthlyFee?: number;
  feeStatus?: FeeStatus;
  feeDueDate?: string;
  avatarInitials: string;
  status: "active" | "inactive";
  joinedAt: string;
  inviteCode: string;
  currentRoutineId: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  youtubeUrl: string;
  scope: "global" | "trainer";
  createdByTrainerId?: string;
  equipment?: string;
  notes?: string;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  sets: number;
  repRange: string;
  restSeconds: number;
  notes?: string;
}

export type RoutineBodyFocus =
  | "upper_push"
  | "upper_pull"
  | "lower_body"
  | "full_body"
  | "core_cardio";

export interface RoutineDay {
  id: string;
  dayNumber: number;
  name: string;
  focus: string;
  bodyFocus?: RoutineBodyFocus;
  exercises: RoutineExercise[];
}

export interface Routine {
  id: string;
  studentId: string;
  trainerId: string;
  name: string;
  description: string;
  updatedAt: string;
  days: RoutineDay[];
}

export interface RoutineTemplate {
  id: string;
  trainerId: string;
  name: string;
  description: string;
  goalTag: string;
  days: RoutineDay[];
  createdAt: string;
}

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: string;
  studentId: string;
  routineId: string;
  routineDayId: string;
  routineDayName: string;
  date: string;
  durationMinutes: number;
  notes?: string;
  exercises: LoggedExercise[];
}
