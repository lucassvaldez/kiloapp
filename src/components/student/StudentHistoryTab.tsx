"use client";

import React, { useMemo } from "react";
import { CalendarCheck2, Dumbbell, History } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { WorkoutHistoryList } from "@/components/shared/WorkoutHistoryList";
import {
  calculateSessionVolume,
  getSortedStudentSessions,
} from "@/lib/workoutStats";

export function StudentHistoryTab() {
  const { activeStudent, workoutSessions, exercises } = useApp();

  const sessions = useMemo(
    () =>
      activeStudent
        ? getSortedStudentSessions(workoutSessions, activeStudent.id)
        : [],
    [workoutSessions, activeStudent]
  );

  const totalVolumeAll = useMemo(
    () => sessions.reduce((acc, s) => acc + calculateSessionVolume(s), 0),
    [sessions]
  );

  return (
    <div className="space-y-4">
      <header>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8F542]">
          <History className="h-4 w-4" />
          Sesiones Pasadas
        </div>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
          Historial de Entrenamientos
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Total Sesiones
            </span>
            <CalendarCheck2 className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-white">
            {sessions.length}
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-[#151815] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA39B]">
              Volumen Total
            </span>
            <Dumbbell className="h-4 w-4 text-[#C8F542]" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-[#C8F542] sm:text-3xl">
            {totalVolumeAll.toLocaleString("es-AR")}{" "}
            <span className="text-sm font-bold">kg</span>
          </p>
        </div>
      </div>

      <WorkoutHistoryList sessions={sessions} exercises={exercises} />
    </div>
  );
}
