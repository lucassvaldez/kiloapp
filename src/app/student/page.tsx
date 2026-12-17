"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, History, Home, TrendingUp, User } from "lucide-react";
import {
  StudentDashboardTab,
  StudentTabKey,
} from "@/components/student/StudentDashboardTab";
import { useApp } from "@/context/AppContext";
import { StudentRoutineTab } from "@/components/student/StudentRoutineTab";
import { StudentProgressTab } from "@/components/student/StudentProgressTab";
import { StudentHistoryTab } from "@/components/student/StudentHistoryTab";
import { StudentProfileTab } from "@/components/student/StudentProfileTab";
import { PortalNavDrawer } from "@/components/shared/PortalNavDrawer";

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
  const { activeStudent, setRole } = useApp();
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

  const activeSectionLabel =
    navItems.find((item) => item.key === activeTab)?.label ?? "Inicio";

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-[#1E2424] text-[#F7F9F5] sm:border-x sm:border-white/[0.08]">
      <PortalNavDrawer
        brandLabel="KiloApp"
        sectionLabel={activeSectionLabel}
        userInitials={activeStudent?.avatarInitials ?? "KA"}
        userName={activeStudent?.name ?? "Alumno"}
        userSubtitle={activeStudent?.goal || "Entrenamiento Personalizado"}
        items={navItems}
        activeKey={activeTab}
        onSelect={(key) => handleSelectTab(key as StudentTabKey)}
        onProfileClick={() => handleSelectTab("profile")}
        onLogout={() => {
          setRole(null);
          router.push("/");
        }}
      />

      <main className="flex-1 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-16 pt-6 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)]">
        <div key={activeTab} className="animate-kilo-fade-up">
          {activeTab === "home" && (
            <StudentDashboardTab onNavigateTab={handleSelectTab} />
          )}
          {activeTab === "routine" && <StudentRoutineTab />}
          {activeTab === "progress" && <StudentProgressTab />}
          {activeTab === "history" && <StudentHistoryTab />}
          {activeTab === "profile" && <StudentProfileTab />}
        </div>
      </main>
    </div>
  );
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-[#0A0C0A] px-4 py-6">
          <div className="h-44 animate-pulse rounded-[28px] bg-[#1E2424]" />
        </div>
      }
    >
      <StudentPortalInner />
    </Suspense>
  );
}
