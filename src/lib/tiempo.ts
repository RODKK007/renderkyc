const relativo = new Intl.RelativeTimeFormat("es", { numeric: "always" });

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/** "Editado hace 2 días", a partir de una fecha ISO. */
export function haceCuanto(fechaIso: string, ahora: Date = new Date()): string {
  const ms = Math.max(0, ahora.getTime() - new Date(fechaIso).getTime());
  const hace = (n: number, unidad: Intl.RelativeTimeFormatUnit) =>
    `Editado ${relativo.format(-n, unidad)}`;

  if (ms < MINUTO) return "Editado hace un momento";
  if (ms < HORA) return hace(Math.floor(ms / MINUTO), "minute");
  if (ms < DIA) return hace(Math.floor(ms / HORA), "hour");
  const dias = Math.floor(ms / DIA);
  if (dias === 1) return "Editado ayer";
  if (dias < 7) return hace(dias, "day");
  if (dias < 30) return hace(Math.floor(dias / 7), "week");
  if (dias < 365) return hace(Math.floor(dias / 30), "month");
  return hace(Math.floor(dias / 365), "year");
}
