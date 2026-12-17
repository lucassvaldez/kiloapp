"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { Exercise, MuscleGroup } from "@/types";

export interface TargetMuscleSummary {
  muscleGroup: MuscleGroup;
  count: number;
}

export function summarizeTargetMuscles(
  items: Array<{ exerciseId: string }>,
  exerciseMap: Map<string, Exercise>
): TargetMuscleSummary[] {
  const counts = new Map<MuscleGroup, number>();
  for (const item of items) {
    const ex = exerciseMap.get(item.exerciseId);
    if (!ex) continue;
    counts.set(ex.muscleGroup, (counts.get(ex.muscleGroup) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([muscleGroup, count]) => ({ muscleGroup, count }));
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg" | "fluid", string> = {
  xs: "h-10 w-10 rounded-xl",
  sm: "h-12 w-12 rounded-2xl",
  md: "h-[76px] w-[76px] rounded-2xl sm:h-[84px] sm:w-[84px]",
  lg: "h-24 w-24 rounded-2xl",
  fluid: "aspect-square w-full max-w-[136px] rounded-2xl",
};

const LIME_GLOW_FILTER = "drop-shadow-[0_0_5px_rgba(200,245,66,0.45)]";

function UpperFrontSilhouette({
  highlight,
}: {
  highlight: "chest" | "shoulders" | "biceps" | "abs" | "cardio";
}) {
  return (
    <g>
      {/* Cabeza, cuello, torso frontal y brazos */}
      <circle cx="60" cy="18" r="9.5" fill="#4D5555" />
      <path
        d="M54 26 L66 26 L68 33 L82 37 C90 39 95 45 97 56 L104 92 L95 112 L86 110 L90 91 L84 62 L81 66 L79 116 L41 116 L39 66 L36 62 L30 91 L34 110 L25 112 L16 92 L23 56 C25 45 30 39 38 37 L52 33 Z"
        fill="#4D5555"
      />
      {/* Contornos anatómicos base sutiles */}
      <path
        d="M42 42 C49 41 56 42 59 46 M78 42 C71 41 64 42 61 46 M60 46 L60 98 M46 66 C53 68 67 68 74 66 M48 77 C54 79 66 79 72 77 M49 88 C55 90 65 90 71 88 M36 60 L33 78 M84 60 L87 78"
        fill="none"
        stroke="#363D3D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {highlight === "chest" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M59 43 C54 41 44 41 39 45 C36 48 36 55 39 59 C44 63 54 63 59 58 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M61 43 C66 41 76 41 81 45 C84 48 84 55 81 59 C76 63 66 63 61 58 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M41 51 C47 50 53 51 57 53 M79 51 C73 50 67 51 63 53"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      )}

      {highlight === "shoulders" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M39 37 C31 38 25 44 23 53 C22 58 26 62 32 61 C36 59 38 53 39 46 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M81 37 C89 38 95 44 97 53 C98 58 94 62 88 61 C84 59 82 53 81 46 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M31 41 L28 57 M89 41 L92 57"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      )}

      {highlight === "biceps" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M24 58 C21 66 20 76 23 84 C26 87 30 85 32 79 C34 72 34 64 31 58 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M96 58 C99 66 100 76 97 84 C94 87 90 85 88 79 C86 72 86 64 89 58 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M27 63 L26 80 M93 63 L94 80"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      )}

      {highlight === "abs" && (
        <g className={LIME_GLOW_FILTER}>
          {/* 6-pack */}
          <rect
            x="49"
            y="62"
            width="9.5"
            height="10"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <rect
            x="61.5"
            y="62"
            width="9.5"
            height="10"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <rect
            x="49.5"
            y="74"
            width="9"
            height="10"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <rect
            x="61.5"
            y="74"
            width="9"
            height="10"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <rect
            x="50.5"
            y="86"
            width="8"
            height="12"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <rect
            x="61.5"
            y="86"
            width="8"
            height="12"
            rx="3.5"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          {/* Oblicuos sutiles */}
          <path
            d="M42 68 C43 76 44 84 47 92 L44 94 C40 85 39 76 39 68 Z"
            fill="#C8F542"
            opacity="0.72"
            stroke="#1A1F1A"
            strokeWidth="1"
          />
          <path
            d="M78 68 C77 76 76 84 73 92 L76 94 C80 85 81 76 81 68 Z"
            fill="#C8F542"
            opacity="0.72"
            stroke="#1A1F1A"
            strokeWidth="1"
          />
        </g>
      )}

      {highlight === "cardio" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M60 44 C54 39 43 41 42 50 C41 59 52 66 60 72 C68 66 79 59 78 50 C77 41 66 39 60 44 Z"
            fill="#C8F542"
            opacity="0.24"
            stroke="#C8F542"
            strokeWidth="1.4"
          />
          <path
            d="M36 55 L48 55 L52 46 L57 63 L62 42 L66 58 L70 55 L84 55"
            fill="none"
            stroke="#C8F542"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

function UpperBackSilhouette({
  highlight,
}: {
  highlight: "back" | "triceps";
}) {
  return (
    <g>
      {/* Cabeza posterior, cuello, espalda en V y brazos */}
      <circle cx="60" cy="18" r="9.5" fill="#4D5555" />
      <path
        d="M54 26 L66 26 L69 33 L84 37 C92 39 97 46 99 57 L105 93 L96 112 L87 110 L91 91 L85 63 L81 68 L78 116 L42 116 L39 68 L35 63 L29 91 L33 110 L24 112 L15 93 L21 57 C23 46 28 39 36 37 L51 33 Z"
        fill="#4D5555"
      />
      {/* Contornos espalda base */}
      <path
        d="M60 32 L60 112 M44 45 L58 55 M76 45 L62 55 M42 64 C47 72 52 78 58 83 M78 64 C73 72 68 78 62 83"
        fill="none"
        stroke="#363D3D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {highlight === "back" && (
        <g className={LIME_GLOW_FILTER}>
          {/* Trapecio superior y medio */}
          <path
            d="M60 27 L47 36 L40 44 L59 64 L61 64 L80 44 L73 36 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          {/* Dorsales (V-taper) */}
          <path
            d="M38 51 C36 62 39 76 46 88 C51 92 56 93 59 90 L59 64 C52 60 45 55 38 51 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M82 51 C84 62 81 76 74 88 C69 92 64 93 61 90 L61 64 C68 60 75 55 82 51 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M60 30 L60 88 M44 65 L56 76 M76 65 L64 76"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {highlight === "triceps" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M23 55 C19 63 18 75 21 84 C24 88 29 86 31 79 C34 71 33 61 30 55 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M97 55 C101 63 102 75 99 84 C96 88 91 86 89 79 C86 71 87 61 90 55 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M26 60 L25 76 L29 73 M94 60 L95 76 L91 73"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

function LowerFrontSilhouette() {
  return (
    <g>
      {/* Cintura, caderas, manos laterales y piernas frontales */}
      <path
        d="M36 6 L84 6 L86 24 L95 45 L89 48 L84 36 L83 68 L79 114 L66 114 L63 54 L60 44 L57 54 L54 114 L41 114 L37 68 L36 36 L31 48 L25 45 L34 24 Z"
        fill="#4D5555"
      />
      <path
        d="M42 16 C48 22 55 24 60 24 C65 24 72 22 78 16 M43 92 Q48 90 52 92 M68 92 Q72 90 77 92"
        fill="none"
        stroke="#363D3D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Cuádriceps izquierdo y derecho */}
      <g className={LIME_GLOW_FILTER}>
        <path
          d="M38 35 C35 48 36 69 41 85 C44 88 51 87 54 82 C57 70 57 48 54 36 C48 34 42 34 38 35 Z"
          fill="#C8F542"
          stroke="#1A1F1A"
          strokeWidth="1.2"
        />
        <path
          d="M82 35 C85 48 84 69 79 85 C76 88 69 87 66 82 C63 70 63 48 66 36 C72 34 78 34 82 35 Z"
          fill="#C8F542"
          stroke="#1A1F1A"
          strokeWidth="1.2"
        />
        <path
          d="M43 40 L45 81 M50 42 L51 79 M77 40 L75 81 M70 42 L69 79"
          fill="none"
          stroke="#1A1F1A"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

function LowerBackSilhouette({
  highlight,
}: {
  highlight: "glutes" | "hamstrings";
}) {
  return (
    <g>
      {/* Espalda baja, caderas, glúteos y parte posterior de piernas */}
      <path
        d="M36 6 L84 6 L86 24 L95 45 L89 48 L84 36 L83 68 L79 114 L65 114 L63 54 L60 47 L57 54 L55 114 L41 114 L37 68 L36 36 L31 48 L25 45 L34 24 Z"
        fill="#4D5555"
      />
      <path
        d="M60 12 L60 45 M39 43 Q48 48 58 44 M62 44 Q72 48 81 43 M42 93 Q48 95 54 93 M66 93 Q72 95 78 93"
        fill="none"
        stroke="#363D3D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {highlight === "glutes" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M39 20 C35 28 35 40 41 46 C47 50 56 49 59 43 L59 24 C53 19 44 18 39 20 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M81 20 C85 28 85 40 79 46 C73 50 64 49 61 43 L61 24 C67 19 76 18 81 20 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
        </g>
      )}

      {highlight === "hamstrings" && (
        <g className={LIME_GLOW_FILTER}>
          <path
            d="M39 48 C37 61 38 77 42 89 C45 92 51 92 54 88 C57 76 57 60 55 48 C50 49 44 49 39 48 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M81 48 C83 61 82 77 78 89 C75 92 69 92 66 88 C63 76 63 60 65 48 C70 49 76 49 81 48 Z"
            fill="#C8F542"
            stroke="#1A1F1A"
            strokeWidth="1.2"
          />
          <path
            d="M46 53 L47 85 M74 53 L73 85"
            fill="none"
            stroke="#1A1F1A"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

function CalvesBackSilhouette() {
  return (
    <g>
      {/* Piernas posteriores desde muslo medio hasta tobillos */}
      <path
        d="M34 6 L56 6 L56 28 L55 56 L51 112 L40 112 L37 58 Z"
        fill="#4D5555"
      />
      <path
        d="M64 6 L86 6 L83 58 L80 112 L69 112 L65 56 L64 28 Z"
        fill="#4D5555"
      />
      <path
        d="M38 28 Q46 31 54 28 M66 28 Q74 31 82 28"
        fill="none"
        stroke="#363D3D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Gemelos izquierdo y derecho */}
      <g className={LIME_GLOW_FILTER}>
        <path
          d="M38 35 C34 45 34 60 39 73 C43 78 49 78 52 73 C56 60 56 45 53 35 C48 33 43 33 38 35 Z"
          fill="#C8F542"
          stroke="#1A1F1A"
          strokeWidth="1.2"
        />
        <path
          d="M82 35 C86 45 86 60 81 73 C77 78 71 78 68 73 C64 60 64 45 67 35 C72 33 77 33 82 35 Z"
          fill="#C8F542"
          stroke="#1A1F1A"
          strokeWidth="1.2"
        />
        <path
          d="M45 37 L45 68 M75 37 L75 68"
          fill="none"
          stroke="#1A1F1A"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

function renderMuscleAnatomy(muscleGroup: MuscleGroup) {
  switch (muscleGroup) {
    case "Pecho":
      return <UpperFrontSilhouette highlight="chest" />;
    case "Hombros":
      return <UpperFrontSilhouette highlight="shoulders" />;
    case "Bíceps":
      return <UpperFrontSilhouette highlight="biceps" />;
    case "Abdomen":
      return <UpperFrontSilhouette highlight="abs" />;
    case "Cardio":
      return <UpperFrontSilhouette highlight="cardio" />;
    case "Espalda":
      return <UpperBackSilhouette highlight="back" />;
    case "Tríceps":
      return <UpperBackSilhouette highlight="triceps" />;
    case "Cuádriceps":
      return <LowerFrontSilhouette />;
    case "Glúteos":
      return <LowerBackSilhouette highlight="glutes" />;
    case "Isquiotibiales":
      return <LowerBackSilhouette highlight="hamstrings" />;
    case "Gemelos":
      return <CalvesBackSilhouette />;
  }
}

export function MuscleGroupGraphic({
  muscleGroup,
  size = "md",
  className = "",
}: {
  muscleGroup: MuscleGroup;
  size?: "xs" | "sm" | "md" | "lg" | "fluid";
  className?: string;
}) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-white/[0.08] bg-[#252C2C] ${SIZE_CLASSES[size]} ${className}`}
      aria-label={`Zona muscular: ${muscleGroup}`}
      title={muscleGroup}
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        {renderMuscleAnatomy(muscleGroup)}
      </svg>
    </div>
  );
}

export function TargetMusclesCard({
  muscles,
  title = "Músculos objetivo",
  actionLabel,
  onAction,
  variant = "card",
}: {
  muscles: TargetMuscleSummary[];
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "card" | "nested";
}) {
  if (muscles.length === 0) return null;

  const isScrollable = muscles.length > 3;

  const shellClass =
    variant === "nested"
      ? "rounded-2xl border border-white/[0.1] bg-[#141919] p-3.5"
      : "rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4";

  const containerClass = isScrollable
    ? "no-scrollbar mt-3.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1"
    : `mt-3.5 grid w-full gap-3 ${
        muscles.length === 1
          ? "grid-cols-1"
          : muscles.length === 2
            ? "grid-cols-2"
            : "grid-cols-3"
      }`;

  const itemClass = isScrollable
    ? "flex w-[calc((100%-24px)/3.18)] min-w-[96px] max-w-[136px] shrink-0 snap-start flex-col items-center"
    : "flex min-w-0 flex-col items-center";

  return (
    <section className={shellClass}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold tracking-tight text-white">
          {title}
        </h3>
        <span className="tabular-nums text-[11px] font-semibold text-[#85928E]">
          {isScrollable
            ? `${muscles.length} grupos · Deslizá →`
            : `${muscles.length} ${muscles.length === 1 ? "grupo" : "grupos"}`}
        </span>
      </div>

      <div className={containerClass}>
        {muscles.map((m) => (
          <div key={m.muscleGroup} className={itemClass}>
            <MuscleGroupGraphic muscleGroup={m.muscleGroup} size="fluid" />
            <p className="mt-2 w-full truncate text-center text-xs font-extrabold text-white sm:text-[13px]">
              {m.muscleGroup}
            </p>
            <p className="tabular-nums text-center text-[11px] text-[#85928E]">
              {m.count} {m.count === 1 ? "ejercicio" : "ejercicios"}
            </p>
          </div>
        ))}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3.5 flex w-full items-center justify-center gap-1 border-t border-white/[0.08] pt-3 text-xs font-semibold text-[#ACB7B4] transition-colors hover:text-[#C8F542]"
        >
          <span>{actionLabel}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}
    </section>
  );
}
