import { isDateString, limaToday } from "@/lib/caja-period";

export type ReportPeriod = "hoy" | "7dias" | "30dias" | "manual";

function addDays(value: string, amount: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function getReportRange(period: ReportPeriod, desde: string, hasta: string) {
  const today = limaToday();
  let start = today;
  let endInclusive = today;

  if (period === "7dias") start = addDays(today, -6);
  if (period === "30dias") start = addDays(today, -29);
  if (period === "manual") {
    start = isDateString(desde) ? desde : today;
    endInclusive = isDateString(hasta) && hasta >= start ? hasta : start;
  }

  const end = addDays(endInclusive, 1);
  return { start, end, endInclusive };
}
