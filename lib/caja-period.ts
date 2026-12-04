export type CajaPeriod = "dia" | "semana" | "mes" | "rango";

export function limaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function isDateString(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function addDays(value: string, count: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function getCajaRange(period: CajaPeriod, dia: string, desde: string, hasta: string) {
  const today = limaToday();
  const selectedDay = isDateString(dia) ? dia : today;
  let start = selectedDay;
  let end = addDays(selectedDay, 1);
  if (period === "semana") {
    const weekday = new Date(`${selectedDay}T00:00:00.000Z`).getUTCDay();
    start = addDays(selectedDay, -((weekday + 6) % 7));
    end = addDays(start, 7);
  } else if (period === "mes") {
    start = `${selectedDay.slice(0, 7)}-01`;
    const [year, month] = start.split("-").map(Number);
    end = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  } else if (period === "rango") {
    start = isDateString(desde) ? desde : selectedDay;
    end = addDays(isDateString(hasta) && hasta >= start ? hasta : start, 1);
  }
  return { start, end, endInclusive: addDays(end, -1) };
}

export function localDayStart(value: string) {
  return new Date(`${value}T00:00:00-05:00`);
}

export function money(value: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);
}

export function displayDate(value: Date) {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(value);
}
