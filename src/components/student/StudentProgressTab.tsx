"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ExerciseChartPicker } from "@/components/shared/ExerciseChartPicker";
import { PersonalRecordsSection } from "@/components/shared/PersonalRecordsSection";
import {
  ExerciseProgressPoint,
  getExerciseProgressPoints,
  getStudentPersonalRecords,
} from "@/lib/workoutStats";

type ChartMetric = "maxWeight" | "estimated1RM";

interface TooltipPayloadItem {
  payload: ExerciseProgressPoint;
}

function ProgressChartTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  metric: ChartMetric;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const value =
    metric === "maxWeight" ? point.maxWeight : point.estimated1RM;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0A0C0A] px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-[#9CA39B]">{point.label}</p>
      <p className="tabular-nums mt-0.5 text-sm font-extrabold text-[#C8F542]">
        {value} kg{" "}
        <span className="text-[11px] font-medium text-white">
          ({metric === "maxWeight" ? `× ${point.bestReps} reps` : "1RM est."})
        </span>
      </p>
      <p className="tabular-nums mt-0.5 text-[11px] text-[#697068]">
        Volumen ejercicio: {point.totalVolume} kg
      </p>
    </div>
  );
}

export function StudentProgressTab() {
  const { activeStudent, workoutSessions, exercises, isHydrated } = useApp();

  const personalRecords = useMemo(
    () =>
      activeStudent
        ? getStudentPersonalRecords(workoutSessions, activeStudent.id, exercises)
        : [],
    [workoutSessions, activeStudent, exercises]
  );

  const trackedExercises = useMemo(() => {
    if (!activeStudent) return [];
    return exercises
      .map((ex) => ({
        exercise: ex,
        points: getExerciseProgressPoints(
          workoutSessions,
          activeStudent.id,
          ex.id
        ),
      }))
      .filter((item) => item.points.length > 0)
      .sort((a, b) => b.points.length - a.points.length);
  }, [activeStudent, exercises, workoutSessions]);

  const [selectedExId, setSelectedExId] = useState<string | null>(null);
  const [metric, setMetric] = useState<ChartMetric>("maxWeight");

  const activeTracked = useMemo(() => {
    if (trackedExercises.length === 0) return undefined;
    return (
      trackedExercises.find((t) => t.exercise.id === selectedExId) ??
      trackedExercises[0]
    );
  }, [trackedExercises, selectedExId]);

  const progressDelta = useMemo(() => {
    if (!activeTracked || activeTracked.points.length < 2) return null;
    const pts = activeTracked.points;
    const first =
      metric === "maxWeight" ? pts[0].maxWeight : pts[0].estimated1RM;
    const last =
      metric === "maxWeight"
        ? pts[pts.length - 1].maxWeight
        : pts[pts.length - 1].estimated1RM;
    return Math.round((last - first) * 10) / 10;
  }, [activeTracked, metric]);

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8F542]">
          <TrendingUp className="h-4 w-4" />
          Evolución de Cargas
        </div>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
          Progreso y Récords (PR)
        </h1>
      </header>

      {trackedExercises.length > 0 ? (
        <section className="rounded-[26px] border border-white/[0.08] bg-[#151815] p-4">
          <ExerciseChartPicker
            options={trackedExercises}
            selectedExerciseId={activeTracked?.exercise.id ?? ""}
            onSelect={setSelectedExId}
          />

          {activeTracked && (
            <>
              <div className="mt-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#9CA39B]">
                    {activeTracked.exercise.muscleGroup}
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="tabular-nums text-2xl font-extrabold text-white">
                      {metric === "maxWeight"
                        ? `${
                            activeTracked.points[activeTracked.points.length - 1]
                              .maxWeight
                          } kg`
                        : `${
                            activeTracked.points[activeTracked.points.length - 1]
                              .estimated1RM
                          } kg`}
                    </span>
                    {progressDelta !== null && (
                      <span
                        className={`tabular-nums rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          progressDelta >= 0
                            ? "bg-[#C8F542]/15 text-[#C8F542]"
                            : "bg-red-500/15 text-red-400"
                        }`}
                      >
                        {progressDelta >= 0 ? `+${progressDelta}` : progressDelta}{" "}
                        kg
                      </span>
                    )}
                  </div>
                </div>

                <div className="inline-flex rounded-full border border-white/[0.08] bg-[#0A0C0A] p-1">
                  <button
                    type="button"
                    onClick={() => setMetric("maxWeight")}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      metric === "maxWeight"
                        ? "bg-[#C8F542] text-[#0A0C0A]"
                        : "text-[#9CA39B]"
                    }`}
                  >
                    Peso Máx
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetric("estimated1RM")}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      metric === "estimated1RM"
                        ? "bg-[#C8F542] text-[#0A0C0A]"
                        : "text-[#9CA39B]"
                    }`}
                  >
                    1RM Est.
                  </button>
                </div>
              </div>

              <div className="mt-4 h-56 w-full">
                {isHydrated ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={activeTracked.points}
                      margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.06)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        stroke="#697068"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#697068"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        domain={["dataMin - 5", "dataMax + 5"]}
                      />
                      <Tooltip
                        content={<ProgressChartTooltip metric={metric} />}
                      />
                      <Line
                        type="monotone"
                        dataKey={metric}
                        stroke="#C8F542"
                        strokeWidth={3}
                        dot={{
                          r: 4,
                          fill: "#C8F542",
                          stroke: "#0A0C0A",
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 6,
                          fill: "#C8F542",
                          stroke: "#F7F9F5",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full animate-pulse rounded-2xl bg-[#0A0C0A]" />
                )}
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-6 text-center text-xs text-[#9CA39B]">
          Completá tu primer entrenamiento para visualizar tu gráfico de cargas.
        </div>
      )}

      <PersonalRecordsSection
        records={personalRecords}
        activeExerciseId={activeTracked?.exercise.id}
        onSelectExercise={setSelectedExId}
        compactContainer
      />
    </div>
  );
}
