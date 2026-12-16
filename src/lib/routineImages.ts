import { RoutineBodyFocus, RoutineDay } from "@/types";

export interface RoutineBodyFocusOption {
  value: RoutineBodyFocus;
  label: string;
  shortLabel: string;
  imageSrc: string;
}

export const ROUTINE_BODY_FOCUS_OPTIONS: RoutineBodyFocusOption[] = [
  {
    value: "upper_push",
    label: "Tren Superior · Empuje (Pecho, Hombros, Tríceps)",
    shortLabel: "Empuje Superior",
    imageSrc: "/images/plan-push.jpg",
  },
  {
    value: "upper_pull",
    label: "Tren Superior · Tirón (Espalda, Bíceps)",
    shortLabel: "Tirón / Brazos",
    imageSrc: "/images/plan-strength.jpg",
  },
  {
    value: "lower_body",
    label: "Tren Inferior (Piernas, Cuádriceps, Glúteos)",
    shortLabel: "Piernas y Glúteos",
    imageSrc: "/images/plan-legs.jpg",
  },
  {
    value: "full_body",
    label: "Cuerpo Completo (Full Body)",
    shortLabel: "Full Body",
    imageSrc: "/images/hero-athlete.jpg",
  },
  {
    value: "core_cardio",
    label: "Core, Abdomen y Cardio HIIT",
    shortLabel: "Core y Cardio",
    imageSrc: "/images/plan-cardio.jpg",
  },
];

export function inferRoutineBodyFocus(day?: RoutineDay): RoutineBodyFocus {
  if (!day) return "upper_pull";
  if (day.bodyFocus) return day.bodyFocus;

  const text = `${day.name} ${day.focus}`.toLowerCase();
  if (
    text.includes("pierna") ||
    text.includes("glúteo") ||
    text.includes("gluteo") ||
    text.includes("cuádriceps") ||
    text.includes("isquio") ||
    text.includes("inferior")
  ) {
    return "lower_body";
  }
  if (
    text.includes("hiit") ||
    text.includes("cardio") ||
    text.includes("abdomen") ||
    text.includes("core") ||
    text.includes("metabólico")
  ) {
    return "core_cardio";
  }
  if (
    text.includes("empuje") ||
    text.includes("pecho") ||
    text.includes("hombro") ||
    text.includes("tríceps") ||
    text.includes("torso")
  ) {
    return "upper_push";
  }
  if (
    text.includes("tirón") ||
    text.includes("tiron") ||
    text.includes("espalda") ||
    text.includes("bíceps") ||
    text.includes("brazo")
  ) {
    return "upper_pull";
  }
  return "full_body";
}

export function getRoutineDayImage(day?: RoutineDay): string {
  const focus = inferRoutineBodyFocus(day);
  const found = ROUTINE_BODY_FOCUS_OPTIONS.find((o) => o.value === focus);
  return found?.imageSrc ?? "/images/plan-strength.jpg";
}

export function getRoutineBodyFocusLabel(day?: RoutineDay): string {
  const focus = inferRoutineBodyFocus(day);
  const found = ROUTINE_BODY_FOCUS_OPTIONS.find((o) => o.value === focus);
  return found?.shortLabel ?? "Entrenamiento";
}
