export const pedidoStatusLabels: Record<string, string> = {
    PENDIENTE: "Pendiente",
    EN_ELABORACION: "En elaboración",
    LISTO_PARA_ENTREGA: "Listo para entrega",
    ENTREGADO: "Entregado",
  };
  
  const tones: Record<string, string> = {
    PENDIENTE: "bg-[#f6ead3] text-[#85591c]",
    EN_ELABORACION: "bg-[#dfecf0] text-sage",
    LISTO_PARA_ENTREGA: "bg-[#e8eed6] text-[#4f5c24]",
    ENTREGADO: "bg-[#f3f4f6] text-[#6b7280]",
  };
  
  export const pedidoBadge = (estado: string) =>
    `inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tones[estado] ?? "bg-[#f3f4f6] text-[#6b7280]"}`;