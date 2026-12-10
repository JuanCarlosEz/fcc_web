const labels: Record<string, string> = {
  DNI: "DNI",
  RUC: "RUC",
  CARNET_EXTRANJERIA: "Carnet de Extranjería",
};

export function clientDocumentLabel(type: string) {
  return labels[type] ?? type;
}
