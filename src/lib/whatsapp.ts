import { FeeStatus } from "@/types";

/**
 * Construye una URL lista para abrir WhatsApp con mensaje prearmado.
 * Si el alumno tiene teléfono, apunta directo al chat; si no, abre el selector de contacto.
 */
export function buildWhatsAppUrl(
  phone: string | undefined,
  message: string
): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  const encoded = encodeURIComponent(message);
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildInviteWhatsAppMessage(
  studentName: string,
  inviteCode: string,
  inviteUrl: string,
  coachName?: string
): string {
  const firstName = studentName.trim().split(" ")[0] || "Crack";
  const byCoach = coachName ? ` con ${coachName}` : "";
  return `¡Hola ${firstName}! Ya tenés tu rutina cargada en KiloApp${byCoach}. Entrá directo desde este link ${inviteUrl} o usando tu código personal: ${inviteCode}`;
}

export function buildFeeReminderWhatsAppMessage(
  studentName: string,
  monthlyFee: number | undefined,
  paymentAlias: string | undefined,
  feeStatus: FeeStatus | undefined
): string {
  const firstName = studentName.trim().split(" ")[0] || "Hola";
  const amountText = monthlyFee
    ? ` de $${monthlyFee.toLocaleString("es-AR")}`
    : "";
  const aliasText = paymentAlias
    ? ` Podés transferir al alias: ${paymentAlias}.`
    : "";
  const urgency =
    feeStatus === "overdue"
      ? "tu cuota mensual ya venció"
      : "tu cuota mensual está por vencer";

  return `¡Hola ${firstName}! Te recuerdo que ${urgency}${amountText}.${aliasText} Cuando puedas avisame así la marco al día en KiloApp.`;
}

export function buildInactivityWhatsAppMessage(
  studentName: string,
  daysAgo: number
): string {
  const firstName = studentName.trim().split(" ")[0] || "Hola";
  return `¡Hola ${firstName}! Vi en KiloApp que hace ${daysAgo} días no registrás entrenamiento. ¿Cómo venís esta semana? ¿Necesitás que ajustemos algún día o peso de la rutina?`;
}

export function buildPrCongratsWhatsAppMessage(
  studentName: string,
  exerciseName: string,
  weightKg: number
): string {
  const firstName = studentName.trim().split(" ")[0] || "Crack";
  return `¡Tremendo progreso ${firstName}! Vi en KiloApp tu récord en ${exerciseName} con ${weightKg} kg. ¡A seguir sumando!`;
}
