"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LiveWorkoutView } from "@/components/student/LiveWorkoutView";

function WorkoutPageContent() {
  const searchParams = useSearchParams();
  const routineId = searchParams.get("routine") ?? undefined;
  const dayId = searchParams.get("day") ?? undefined;
  return (
    <LiveWorkoutView initialRoutineId={routineId} initialDayId={dayId} />
  );
}

export default function StudentWorkoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-[#0A0A0A] px-4 py-8">
          <div className="h-14 animate-pulse rounded-2xl bg-[#1E1E1E]" />
        </div>
      }
    >
      <WorkoutPageContent />
    </Suspense>
  );
}
