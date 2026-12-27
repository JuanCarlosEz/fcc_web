const SWATCHES: [string, string][] = [
  // Melaminas y acabados
  ["silver liberty", "#b7b5b0"], ["light sonoma", "#cbb698"], ["sonoma", "#b9a07c"], ["fossil", "#a39e95"],
  ["chantilly", "#f1ece2"], ["caramelo", "#c07a35"],
  // Rosados
  ["rosado bebe", "#f8c9d6"], ["rosa bebe", "#f8c9d6"], ["rosado", "#f2a9bb"], ["rosa", "#f2a9bb"], ["fucsia", "#c2185b"],
  // Maderas y marrones
  ["wengue", "#4a3428"], ["nogal", "#5b4128"], ["chocolate", "#3e2a1e"], ["cafe", "#6f4e37"], ["marron", "#6f4e37"],
  ["caoba", "#6d382d"], ["roble", "#c8a272"], ["cedro", "#b5703f"], ["miel", "#c8923b"], ["madera", "#a67c52"],
  // Cálidos y neutros
  ["rojo", "#b3382c"], ["vino", "#6d1f2c"], ["naranja", "#e07b39"], ["mostaza", "#d4a72c"], ["amarillo", "#e9c545"],
  ["crema", "#f3ead7"], ["beige", "#d9c7a8"], ["arena", "#d8c3a3"], ["blanco", "#ffffff"],
  ["gris claro", "#d1d5db"], ["plomo", "#6b7280"], ["gris", "#9ca3af"], ["plata", "#c0c4c9"], ["negro", "#1f2328"],
  // Fríos
  ["celeste", "#9cc9e3"], ["turquesa", "#3aa6a0"], ["azul", "#1f4e8c"], ["petroleo", "#1f4e5f"],
  ["verde oliva", "#6b7a3a"], ["oliva", "#6b7a3a"], ["verde", "#3f7a52"], ["lila", "#b9a3d6"], ["morado", "#6b3fa0"], ["dorado", "#c9a227"],
];

// Se prueba primero el nombre más largo para que "rosado bebe" gane a "rosado".
const BY_LENGTH = [...SWATCHES].sort((a, b) => b[0].length - a[0].length);

export const NEUTRAL_HEX = "#9ca3af";

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

function hslToHex(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(255 * x).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

export function guessHex(name: string): string {
  const key = normalize(name);
  if (!key) return NEUTRAL_HEX;
  const exact = SWATCHES.find(([word]) => key === word);
  if (exact) return exact[1];
  const hit = BY_LENGTH.find(([word]) => key.includes(word));
  if (hit) return hit[1];
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hslToHex(hash % 360, 45, 55);
}

export function colorSwatch(name: string, hex?: string | null): { background: string } {
  return { background: hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : guessHex(name) };
}