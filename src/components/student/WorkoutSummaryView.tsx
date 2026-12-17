"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ChevronLeft, StickyNote, Trophy } from "lucide-react";
import {
  MuscleGroupGraphic,
  TargetMusclesCard,
  summarizeTargetMuscles,
} from "@/components/shared/MuscleGroupGraphic";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatDateShort, formatDurationSeconds } from "@/lib/workoutStats";
import { Exercise, WorkoutSession } from "@/types";

export interface CompletedWorkoutSummary {
  session: WorkoutSession;
  totalVolume: number;
  completedSets: number;
  totalPlannedSets: number;
  totalReps: number;
  elapsedSeconds: number;
  newPrNames: string[];
}

interface WorkoutSummaryViewProps {
  summary: CompletedWorkoutSummary;
  studentName: string;
  exercises: Exercise[];
  trainerPhone?: string;
  trainerName?: string;
}

interface CurvePoint {
  x: number;
  y: number;
  label: string;
}

function buildSmoothCurvePath(points: CurvePoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M 24 ${points[0].y} L 296 ${points[0].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function WorkoutSummaryView({
  summary,
  studentName,
  exercises,
  trainerPhone,
  trainerName,
}: WorkoutSummaryViewProps) {
  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const completedExercises = useMemo(() => {
    return summary.session.exercises
      .map((logged) => {
        const doneSets = logged.sets.filter((s) => s.completed);
        if (doneSets.length === 0) return null;
        const ex = exerciseMap.get(logged.exerciseId);
        const exVolume = Math.round(
          doneSets.reduce((acc, s) => acc + s.weightKg * s.reps, 0)
        );
        const exReps = doneSets.reduce((acc, s) => acc + s.reps, 0);
        const bestSet = doneSets.reduce((best, cur) => {
          const bestScore = best.weightKg > 0 ? best.weightKg : best.reps;
          const curScore = cur.weightKg > 0 ? cur.weightKg : cur.reps;
          return curScore > bestScore ? cur : best;
        }, doneSets[0]);
        const bestSetLabel =
          bestSet.weightKg > 0
            ? `${bestSet.weightKg}kg × ${bestSet.reps}`
            : `Corp. × ${bestSet.reps}`;

        return {
          exerciseId: logged.exerciseId,
          ex,
          doneSetsCount: doneSets.length,
          exVolume,
          exReps,
          bestSetLabel,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [summary.session.exercises, exerciseMap]);

  const workedMuscles = useMemo(
    () =>
      summarizeTargetMuscles(
        completedExercises.map((c) => ({ exerciseId: c.exerciseId })),
        exerciseMap
      ),
    [completedExercises, exerciseMap]
  );

  const completionPct = useMemo(() => {
    if (summary.totalPlannedSets <= 0) return 100;
    return Math.min(
      100,
      Math.round((summary.completedSets / summary.totalPlannedSets) * 100)
    );
  }, [summary.completedSets, summary.totalPlannedSets]);

  const curveData = useMemo(() => {
    const useRepsFallback = summary.totalVolume === 0;
    const rawValues = completedExercises.map((c) =>
      useRepsFallback ? c.exReps : c.exVolume
    );
    const maxVal = Math.max(1, ...rawValues);
    const padX = 28;
    const usableW = 320 - padX * 2;
    const topY = 20;
    const bottomY = 82;

    const points: CurvePoint[] = completedExercises.map((_, idx) => {
      const x =
        completedExercises.length === 1
          ? 160
          : Math.round(
              padX + (idx / (completedExercises.length - 1)) * usableW
            );
      const ratio = rawValues[idx] / maxVal;
      const y = Math.round(bottomY - ratio * (bottomY - topY));
      return { x, y, label: `E${idx + 1}` };
    });

    const linePath = buildSmoothCurvePath(points);
    const firstX = points.length === 1 ? 24 : points[0]?.x ?? 24;
    const lastX =
      points.length === 1 ? 296 : points[points.length - 1]?.x ?? 296;
    const areaPath = linePath
      ? `${linePath} L ${lastX} 98 L ${firstX} 98 Z`
      : "";

    return { points, linePath, areaPath };
  }, [completedExercises, summary.totalVolume]);

  const whatsappSummaryHref = useMemo(() => {
    const firstName = studentName.trim().split(" ")[0] || "Alumno";
    const coachGreeting = trainerName
      ? `¡Hola ${trainerName.trim().split(" ")[0]}!`
      : "¡Hola!";
    const prText =
      summary.newPrNames.length > 0
        ? `\n🏆 Nuevos PRs: ${summary.newPrNames.join(", ")}`
        : "";
    const notesText = summary.session.notes
      ? `\n📝 Notas: ${summary.session.notes}`
      : "";
    const msg =
      `${coachGreeting} Soy ${firstName}, acabo de completar *${summary.session.routineDayName}* en KiloApp:\n` +
      `• Duración: ${formatDurationSeconds(summary.elapsedSeconds)}\n` +
      `• Series: ${summary.completedSets}/${summary.totalPlannedSets} (${completionPct}%)\n` +
      `• Volumen: ${summary.totalVolume.toLocaleString("es-AR")} kg · ${summary.totalReps} reps` +
      `${prText}${notesText}`;
    return buildWhatsAppUrl(trainerPhone, msg);
  }, [
    studentName,
    trainerName,
    trainerPhone,
    summary,
    completionPct,
  ]);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-[#1E2424] text-[#F7F9F5] sm:border-x sm:border-white/[0.08]">
      {/* Barra superior en gris contenedor */}
      <header className="flex min-h-[88px] items-center justify-between gap-3 px-4 py-4">
        <Link
          href="/student"
          aria-label="Volver al inicio"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#272F2F] text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>

        <h1 className="min-w-0 flex-1 truncate text-center text-sm font-extrabold text-white">
          {summary.session.routineDayName}
        </h1>

        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_14px_rgba(200,245,66,0.3)]"
        >
          <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />
        </span>
      </header>

      <main className="animate-kilo-fade-up flex-1 space-y-4 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-12 pt-5 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)]">
        {/* Tarjeta Hero degradada estilo resumen */}
        <section className="rounded-[28px] border border-[#C8F542]/25 bg-gradient-to-b from-[#C8F542]/22 via-[#192017] to-[#131713] p-5 shadow-2xl">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#C8F542]">
              Entrenamiento completado
            </span>
            <span className="tabular-nums font-medium text-[#ACB7B4]">
              {formatDateShort(summary.session.date)}
            </span>
          </div>

          <div className="mt-5 text-center">
            <p className="tabular-nums text-[52px] font-extrabold leading-none tracking-tight text-[#C8F542]">
              {summary.totalVolume > 0
                ? summary.totalVolume.toLocaleString("es-AR")
                : summary.completedSets}
            </p>
            <p className="mt-1.5 text-xs font-medium text-[#ACB7B4]">
              {summary.totalVolume > 0
                ? "kg totales levantados"
                : "series completadas"}
            </p>
            <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#1E2424]/90 px-3.5 py-1 text-xs font-bold text-white">
              <span className="tabular-nums">{completionPct}% completado</span>
              {summary.newPrNames.length > 0 && (
                <>
                  <span className="text-[#85928E]">·</span>
                  <span className="text-[#C8F542]">
                    {summary.newPrNames.length}{" "}
                    {summary.newPrNames.length === 1 ? "PR nuevo" : "PRs nuevos"}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-4 text-center">
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#ACB7B4]">Duración</p>
              <p className="tabular-nums mt-0.5 text-base font-extrabold text-white">
                {formatDurationSeconds(summary.elapsedSeconds)}
              </p>
              <p className="text-[10px] text-[#85928E]">Tiempo activo</p>
            </div>
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#ACB7B4]">Series</p>
              <p className="tabular-nums mt-0.5 text-base font-extrabold text-white">
                {summary.completedSets}/{summary.totalPlannedSets}
              </p>
              <p className="text-[10px] text-[#85928E]">Completadas</p>
            </div>
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#ACB7B4]">
                Repeticiones
              </p>
              <p className="tabular-nums mt-0.5 text-base font-extrabold text-white">
                {summary.totalReps}
              </p>
              <p className="text-[10px] text-[#85928E]">Totales</p>
            </div>
          </div>
        </section>

        {/* Tarjeta Curva de volumen + Detalle por ejercicio */}
        {completedExercises.length > 0 && (
          <section className="rounded-[26px] border border-white/[0.12] bg-[#141818] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-white">
                {summary.totalVolume > 0
                  ? "Curva de volumen"
                  : "Curva de repeticiones"}
              </h2>
              <span className="tabular-nums text-xs font-semibold text-[#ACB7B4]">
                {completedExercises.length}{" "}
                {completedExercises.length === 1 ? "ejercicio" : "ejercicios"}
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0D1010] p-2">
              <svg
                viewBox="0 0 320 110"
                className="h-28 w-full"
                role="img"
                aria-label="Curva de rendimiento por ejercicio"
              >
                <defs>
                  <linearGradient
                    id="kiloSummaryCurveFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#C8F542" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#C8F542" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Líneas guía sutiles */}
                <line
                  x1="12"
                  y1="26"
                  x2="308"
                  y2="26"
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 4"
                />
                <line
                  x1="12"
                  y1="54"
                  x2="308"
                  y2="54"
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 4"
                />
                <line
                  x1="12"
                  y1="82"
                  x2="308"
                  y2="82"
                  stroke="rgba(255,255,255,0.06)"
                />

                {curveData.areaPath && (
                  <path
                    d={curveData.areaPath}
                    fill="url(#kiloSummaryCurveFill)"
                  />
                )}
                {curveData.linePath && (
                  <path
                    d={curveData.linePath}
                    fill="none"
                    stroke="#C8F542"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                )}

                {curveData.points.map((pt, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === curveData.points.length - 1;
                  return (
                    <g key={pt.label}>
                      {(isFirst || isLast) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="7"
                          fill="#C8F542"
                          opacity="0.24"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFirst || isLast ? "4.2" : "3"}
                        fill={isLast ? "#FFFFFF" : "#C8F542"}
                        stroke="#0D1010"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y="105"
                        textAnchor="middle"
                        fill="#85928E"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Desglose por ejercicio */}
            <div className="mt-3 divide-y divide-white/[0.06]">
              {completedExercises.map((item) => (
                <div
                  key={item.exerciseId}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MuscleGroupGraphic
                      muscleGroup={item.ex?.muscleGroup ?? "Pecho"}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {item.ex?.name ?? "Ejercicio"}
                      </p>
                      <p className="tabular-nums truncate text-[11px] text-[#85928E]">
                        {item.doneSetsCount}{" "}
                        {item.doneSetsCount === 1 ? "serie" : "series"} · Mejor:{" "}
                        {item.bestSetLabel}
                      </p>
                    </div>
                  </div>

                  <span className="tabular-nums shrink-0 text-xs font-extrabold text-[#C8F542]">
                    {item.exVolume > 0
                      ? `${item.exVolume.toLocaleString("es-AR")} kg`
                      : `${item.exReps} reps`}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Músculos trabajados */}
        <TargetMusclesCard
          muscles={workedMuscles}
          title="Músculos trabajados"
        />

        {/* Nuevos PRs */}
        {summary.newPrNames.length > 0 && (
          <section className="rounded-[24px] border border-[#C8F542]/40 bg-[#C8F542]/10 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#C8F542]">
              <Trophy className="h-4 w-4" />
              ¡Nuevo Récord Personal (PR)!
            </div>
            <ul className="mt-2.5 space-y-1.5">
              {summary.newPrNames.map((pr) => (
                <li
                  key={pr}
                  className="flex items-center gap-2 text-xs font-semibold text-white"
                >
                  <Award className="h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                  <span>{pr}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Notas guardadas de la sesión */}
        {summary.session.notes && (
          <section className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
              <StickyNote className="h-3.5 w-3.5" />
              Notas de tu sesión
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#D0D5CE]">
              {summary.session.notes}
            </p>
          </section>
        )}

        {/* Acciones finales */}
        <div className="space-y-2.5 pt-2">
          <Link
            href="/student?tab=progress"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-extrabold text-[#0A0C0A] shadow-[0_8px_24px_rgba(200,245,66,0.25)] transition-all hover:bg-[#B7E632] active:scale-[0.98]"
          >
            <Trophy className="h-4 w-4" />
            Ver Progreso y PRs
          </Link>

          <a
            href={whatsappSummaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/35 bg-[#25D366]/10 text-xs font-bold text-white transition-colors hover:bg-[#25D366]/20"
          >
            <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
            Enviar resumen al profe por WhatsApp
          </a>

          <Link
            href="/student"
            className="block w-full py-2 text-center text-sm font-semibold text-[#ACB7B4] transition-colors hover:text-white"
          >
            Volver al Inicio
          </Link>
        </div>
      </main>
    </div>
  );
}
