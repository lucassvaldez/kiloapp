"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { RoutinePreviewView } from "@/components/student/RoutinePreviewView";

function RoutinePageContent() {
  const searchParams = useSearchParams();
  const routineId = searchParams.get("routine") ?? undefined;
  const dayId = searchParams.get("day") ?? undefined;

  return (
    <RoutinePreviewView
      mode="standalone"
      initialRoutineId={routineId}
      initialDayId={dayId}
    />
  );
}

export default function StudentRoutinePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] px-4 py-6">
          <div className="h-56 animate-pulse rounded-[28px] bg-[#1E2424]" />
        </div>
      }
    >
      <RoutinePageContent />
    </Suspense>
  );
}
