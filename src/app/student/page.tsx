"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, History, Home, TrendingUp, User } from "lucide-react";
import {
  StudentDashboardTab,
  StudentTabKey,
} from "@/components/student/StudentDashboardTab";
import { StudentRoutineTab } from "@/components/student/StudentRoutineTab";
import { StudentProgressTab } from "@/components/student/StudentProgressTab";
import { StudentHistoryTab } from "@/components/student/StudentHistoryTab";
import { StudentProfileTab } from "@/components/student/StudentProfileTab";
import { FloatingBottomNav } from "@/components/shared/FloatingBottomNav";

const VALID_TABS: StudentTabKey[] = [
  "home",
  "routine",
  "progress",
  "history",
  "profile",
];

function parseTabParam(raw: string | null): StudentTabKey | null {
  if (!raw) return null;
  return VALID_TABS.includes(raw as StudentTabKey)
    ? (raw as StudentTabKey)
    : null;
}

function StudentPortalInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabFromUrl = parseTabParam(searchParams.get("tab"));
  const [selectedTab, setSelectedTab] = useState<StudentTabKey>(
    () => tabFromUrl ?? "home"
  );

  const activeTab = tabFromUrl ?? selectedTab;

  const handleSelectTab = (tab: StudentTabKey) => {
    setSelectedTab(tab);
    if (tabFromUrl) {
      router.replace("/student");
    }
  };

  const navItems: {
    key: StudentTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "home", label: "Inicio", icon: Home },
    { key: "routine", label: "Rutina", icon: Calendar },
    { key: "progress", label: "Progreso", icon: TrendingUp },
    { key: "history", label: "Historial", icon: History },
    { key: "profile", label: "Perfil", icon: User },
  ];

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] pb-32 text-[#F7F9F5] sm:border-x sm:border-white/[0.06]">
      <main className="px-4 pt-5">
        {activeTab === "home" && (
          <StudentDashboardTab onNavigateTab={handleSelectTab} />
        )}
        {activeTab === "routine" && <StudentRoutineTab />}
        {activeTab === "progress" && <StudentProgressTab />}
        {activeTab === "history" && <StudentHistoryTab />}
        {activeTab === "profile" && <StudentProfileTab />}
      </main>

      <FloatingBottomNav
        ariaLabel="Navegación principal del alumno"
        items={navItems}
        activeKey={activeTab}
        onSelect={(key) => handleSelectTab(key as StudentTabKey)}
      />
    </div>
  );
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] px-4 py-6">
          <div className="h-44 animate-pulse rounded-[28px] bg-[#151815]" />
        </div>
      }
    >
      <StudentPortalInner />
    </Suspense>
  );
}
