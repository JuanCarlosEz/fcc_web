export const quoteStatusLabels: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida", RECHAZADA: "Rechazada" };

const tones: Record<string, string> = {
  ELABORADA: "bg-[#dfecf0] text-sage",
  ACEPTADA: "bg-[#f6ead3] text-[#85591c]",
  CONVERTIDA: "bg-[#e8eed6] text-[#4f5c24]",
  RECHAZADA: "bg-mahogany/10 text-mahogany",
};

export const quoteBadge = (estado: string) =>
  `inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tones[estado] ?? "bg-[#f3f4f6] text-[#6b7280]"}`;