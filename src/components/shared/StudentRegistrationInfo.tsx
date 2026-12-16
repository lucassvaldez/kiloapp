"use client";

import React from "react";
import { Activity, Award, Dumbbell, Mail, Phone } from "lucide-react";
import { Student } from "@/types";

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

  return (
    <section className="space-y-3 rounded-[24px] border border-white/[0.08] bg-[#151815] p-4 sm:p-5">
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

      {/* Bloque 1: Identidad + Perfil Deportivo */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
              Nombre completo
            </p>
            <p className="mt-0.5 truncate text-base font-extrabold text-white">
              {student.name}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
              Edad
            </p>
            <p
              className={`tabular-nums mt-0.5 text-base font-extrabold ${
                student.age ? "text-[#C8F542]" : "text-[#697068]"
              }`}
            >
              {student.age ? `${student.age} años` : "—"}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#697068]">
              <Dumbbell className="h-3 w-3 shrink-0 text-[#C8F542]" />
              <span>Objetivo</span>
            </div>
            <p
              className={`mt-1 truncate text-xs font-bold ${
                student.goal.trim() ? "text-[#C8F542]" : "text-[#697068]"
              }`}
            >
              {student.goal || "Sin definir"}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#697068]">
              <Award className="h-3 w-3 shrink-0 text-[#C8F542]" />
              <span>Nivel</span>
            </div>
            <p
              className={`mt-1 truncate text-xs font-bold ${
                student.experienceLevel ? "text-white" : "text-[#697068]"
              }`}
            >
              {student.experienceLevel || "Sin especificar"}
            </p>
          </div>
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
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#151815] text-[#C8F542]">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
                  {row.label}
                </p>
                <p
                  className={`truncate text-sm font-semibold ${
                    row.isTabular ? "tabular-nums" : ""
                  } ${row.isEmpty ? "text-[#697068]" : "text-white"}`}
                >
                  {row.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bloque 3: Salud y Lesiones */}
      <div
        className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 ${
          hasHealthNotes
            ? "border-[#C8F542]/20 bg-[#C8F542]/[0.05]"
            : "border-white/[0.06] bg-[#0A0C0A]"
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#151815] text-[#C8F542]">
          <Activity className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#697068]">
            Lesiones o molestias
          </p>
          <p
            className={`mt-0.5 text-xs leading-relaxed sm:text-sm ${
              hasHealthNotes ? "font-medium text-white" : "text-[#697068]"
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
