"use client";

import React from "react";
import {
  Activity,
  CalendarCheck,
  Dumbbell,
  Mail,
  Phone,
} from "lucide-react";
import { FeeStatus, Student } from "@/types";

function formatFeeDateShort(isoDate?: string): string | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    month < 1 ||
    month > 12
  ) {
    return isoDate;
  }
  return `${day}/${String(month).padStart(2, "0")}/${year}`;
}

const FEE_STATUS_STYLE: Record<
  FeeStatus,
  {
    badgeLabel: string;
    badgeClass: string;
    containerClass: string;
  }
> = {
  paid: {
    badgeLabel: "Al día",
    badgeClass: "bg-[#C8F542]/15 text-[#C8F542]",
    containerClass: "border-[#C8F542]/25 bg-[#0A0C0A]",
  },
  due_soon: {
    badgeLabel: "Vence pronto",
    badgeClass: "bg-amber-400/20 text-amber-200",
    containerClass: "border-amber-400/30 bg-amber-400/[0.06]",
  },
  overdue: {
    badgeLabel: "Vencida",
    badgeClass: "bg-red-500/20 text-red-200",
    containerClass: "border-red-400/30 bg-red-500/[0.07]",
  },
};

interface StudentRegistrationInfoProps {
  student: Student;
  title: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Ficha completa con los 7 datos del registro del alumno organizados en
 * 3 bloques jerárquicos: Identidad + Perfil, Contacto Directo y Salud/Lesiones.
 */
export function StudentRegistrationInfo({
  student,
  title,
  action,
  footer,
}: StudentRegistrationInfoProps) {
  const contactRows = [
    {
      label: "Teléfono / WhatsApp",
      value: student.phone || "Sin teléfono",
      isEmpty: !student.phone.trim(),
      isTabular: true,
      icon: Phone,
    },
    {
      label: "Correo de contacto",
      value: student.email || "No especificado",
      isEmpty: !student.email.trim(),
      isTabular: false,
      icon: Mail,
    },
  ];

  const hasHealthNotes = Boolean(student.healthNotes?.trim());
  const feeStatus: FeeStatus = student.feeStatus ?? "paid";
  const feeStyle = FEE_STATUS_STYLE[feeStatus];
  const formattedDueDate = formatFeeDateShort(student.feeDueDate);

  return (
    <section className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
      {/* Encabezado con eyebrow + título protagonista */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
            Ficha Personal
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold tracking-tight text-white">
              {title}
            </h2>
            {student.onboardingCompleted === false && (
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                Pendiente de completar
              </span>
            )}
          </div>
        </div>
        {action}
      </div>

      {/* Bloque 1: Objetivo Deportivo y Edad */}
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
            <Dumbbell className="h-3 w-3 shrink-0 text-[#C8F542]" />
            <span>Objetivo</span>
          </div>
          <p
            className={`mt-1 text-sm font-extrabold leading-snug ${
              student.goal.trim() ? "text-[#C8F542]" : "text-[#85928E]"
            }`}
          >
            {student.goal || "Sin definir"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
            Edad
          </p>
          <p
            className={`tabular-nums mt-1 text-sm font-extrabold ${
              student.age ? "text-white" : "text-[#85928E]"
            }`}
          >
            {student.age ? `${student.age} años` : "—"}
          </p>
        </div>
      </div>

      {/* Bloque 2: Contacto Directo con divisores limpios */}
      <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A]">
        {contactRows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex items-center gap-3 px-3.5 py-2.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542]">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                  {row.label}
                </p>
                <p
                  className={`truncate text-sm font-semibold ${
                    row.isTabular ? "tabular-nums" : ""
                  } ${row.isEmpty ? "text-[#85928E]" : "text-white"}`}
                >
                  {row.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bloque 3: Vigencia de Cuota */}
      <div
        className={`flex items-start justify-between gap-3 rounded-2xl border px-3.5 py-3 ${feeStyle.containerClass}`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542]">
            <CalendarCheck className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
              Vigencia de la cuota
            </p>
            <p className="tabular-nums mt-0.5 text-sm font-bold text-white">
              {formattedDueDate ?? "Sin fecha cargada"}
            </p>
            {student.monthlyFee !== undefined && student.monthlyFee > 0 && (
              <p className="tabular-nums mt-0.5 text-[11px] text-[#ACB7B4]">
                Cuota mensual: $
                {student.monthlyFee.toLocaleString("es-AR")}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${feeStyle.badgeClass}`}
        >
          {feeStyle.badgeLabel}
        </span>
      </div>

      {/* Bloque 4: Salud y Lesiones */}
      <div
        className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 ${
          hasHealthNotes
            ? "border-[#C8F542]/20 bg-[#C8F542]/[0.05]"
            : "border-white/[0.06] bg-[#0A0C0A]"
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542]">
          <Activity className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
            Lesiones o molestias
          </p>
          <p
            className={`mt-0.5 text-xs leading-relaxed sm:text-sm ${
              hasHealthNotes ? "font-medium text-white" : "text-[#85928E]"
            }`}
          >
            {student.healthNotes || "Sin lesiones ni molestias reportadas"}
          </p>
        </div>
      </div>

      {footer && <div className="pt-1">{footer}</div>}
    </section>
  );
}
