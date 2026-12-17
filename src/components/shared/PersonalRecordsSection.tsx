"use client";

import React, { useMemo, useState } from "react";
import { Award, Trophy } from "lucide-react";
import { PersonalRecordItem, formatDateShort } from "@/lib/workoutStats";

type BodyZoneKey = "all" | "upper" | "lower" | "core_cardio";

const BODY_ZONES: {
  key: BodyZoneKey;
  label: string;
  groups: string[];
}[] = [
  {
    key: "all",
    label: "Todos",
    groups: [],
  },
  {
    key: "upper",
    label: "Tren Superior",
    groups: ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps"],
  },
  {
    key: "lower",
    label: "Tren Inferior",
    groups: ["Cuádriceps", "Isquiotibiales", "Glúteos", "Gemelos"],
  },
  {
    key: "core_cardio",
    label: "Core y Cardio",
    groups: ["Abdomen", "Cardio"],
  },
];

interface PersonalRecordsSectionProps {
  records: PersonalRecordItem[];
  activeExerciseId?: string;
  onSelectExercise: (exerciseId: string) => void;
  compactContainer?: boolean;
}

export function PersonalRecordsSection({
  records,
  activeExerciseId,
  onSelectExercise,
  compactContainer = false,
}: PersonalRecordsSectionProps) {
  const [selectedZone, setSelectedZone] = useState<BodyZoneKey>("all");

  const zoneCounts = useMemo(() => {
    const counts: Record<BodyZoneKey, number> = {
      all: records.length,
      upper: 0,
      lower: 0,
      core_cardio: 0,
    };
    for (const pr of records) {
      if (BODY_ZONES[1].groups.includes(pr.muscleGroup)) counts.upper += 1;
      else if (BODY_ZONES[2].groups.includes(pr.muscleGroup)) counts.lower += 1;
      else if (BODY_ZONES[3].groups.includes(pr.muscleGroup))
        counts.core_cardio += 1;
    }
    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (selectedZone === "all") return records;
    const zone = BODY_ZONES.find((z) => z.key === selectedZone);
    if (!zone) return records;
    return records.filter((pr) => zone.groups.includes(pr.muscleGroup));
  }, [records, selectedZone]);

  const wrapperClass = compactContainer
    ? "space-y-3"
    : "space-y-4 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-5";

  return (
    <section className={wrapperClass}>
      {/* Encabezado */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Trophy className="h-4 w-4 text-[#C8F542]" />
          Récords Personales (PR)
        </h2>
        <span className="tabular-nums rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 py-1 text-[11px] font-semibold text-[#ACB7B4]">
          {filteredRecords.length}{" "}
          {selectedZone === "all" ? "registrados" : `de ${records.length}`}
        </span>
      </div>

      {/* Filtros por partes del cuerpo */}
      {records.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {BODY_ZONES.map((zone) => {
            const isSelected = selectedZone === zone.key;
            const count = zoneCounts[zone.key];
            return (
              <button
                key={zone.key}
                type="button"
                onClick={() => setSelectedZone(zone.key)}
                className={`flex items-center justify-between gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors sm:justify-center ${
                  isSelected
                    ? "border-[#C8F542] bg-[#C8F542] text-[#0A0C0A]"
                    : "border-white/[0.12] bg-[#0A0C0A] text-[#ACB7B4] hover:text-white"
                }`}
              >
                <span className="truncate">{zone.label}</span>
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                    isSelected
                      ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                      : "bg-[#1E2424] text-[#85928E]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Grilla de tarjetas PR con jerarquía visual mejorada */}
      {records.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.12] bg-[#141919] p-6 text-center text-xs text-[#85928E]">
          Sin PRs registrados todavía.
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.12] bg-[#141919] p-6 text-center text-xs text-[#ACB7B4]">
          No hay récords registrados en esta zona corporal todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredRecords.map((pr) => {
            const isActivePr = activeExerciseId === pr.exerciseId;
            const isBodyweight = pr.maxWeight === 0;

            return (
              <button
                key={pr.exerciseId}
                type="button"
                onClick={() => onSelectExercise(pr.exerciseId)}
                className={`group flex flex-col justify-between rounded-[22px] border p-4 text-left transition-all ${
                  isActivePr
                    ? "border-[#C8F542]/60 bg-[#C8F542]/10 shadow-[0_6px_20px_rgba(200,245,66,0.08)]"
                    : compactContainer
                    ? "border-white/[0.12] bg-[#1E2424] hover:border-[#C8F542]/45"
                    : "border-white/[0.12] bg-[#141919] hover:border-[#C8F542]/45"
                }`}
              >
                {/* Fila superior: Grupo muscular + Fecha + Estado */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#272F2F] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F9F5]">
                        {pr.muscleGroup}
                      </span>
                      <span className="text-[11px] text-[#85928E]">
                        {formatDateShort(pr.date)}
                      </span>
                    </div>

                    {isActivePr ? (
                      <span className="rounded-full bg-[#C8F542] px-2 py-0.5 text-[10px] font-extrabold text-[#0A0C0A]">
                        En gráfico
                      </span>
                    ) : (
                      <Award className="h-4 w-4 shrink-0 text-[#C8F542]/70 transition-colors group-hover:text-[#C8F542]" />
                    )}
                  </div>

                  {/* Nombre protagonista del ejercicio */}
                  <h3 className="mt-2.5 text-base font-bold leading-snug text-white">
                    {pr.exerciseName}
                  </h3>
                </div>

                {/* Bloque inferior dividido: Máxima carga vs 1RM estimado */}
                <div className="mt-3.5 flex items-end justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                      {isBodyweight ? "Mejor marca" : "Máxima carga"}
                    </p>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      {isBodyweight ? (
                        <span className="text-base font-extrabold text-[#C8F542]">
                          Peso corporal
                        </span>
                      ) : (
                        <>
                          <span className="tabular-nums text-2xl font-extrabold leading-none tracking-tight text-[#C8F542]">
                            {pr.maxWeight}
                          </span>
                          <span className="text-xs font-bold text-[#C8F542]">
                            kg
                          </span>
                        </>
                      )}
                      <span className="tabular-nums rounded-full border border-white/10 bg-[#272F2F] px-2 py-0.5 text-[11px] font-bold text-white">
                        × {pr.repsAtMax}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                      1RM Est.
                    </p>
                    <p className="tabular-nums mt-0.5 text-sm font-bold text-[#F7F9F5]">
                      {isBodyweight ? "—" : `~${pr.estimated1RM} kg`}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
