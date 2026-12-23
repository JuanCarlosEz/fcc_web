const SWATCHES: [string, string][] = [
    ["wengue", "#4a3428"], ["nogal", "#5b4128"], ["chocolate", "#3e2a1e"], ["cafe", "#6f4e37"], ["marron", "#6f4e37"],
    ["caoba", "#6d382d"], ["roble", "#c8a272"], ["cedro", "#b5703f"], ["miel", "#c8923b"], ["madera", "#a67c52"],
    ["rosado", "#f4b6c2"], ["rosa", "#f4b6c2"], ["fucsia", "#c2185b"], ["rojo", "#b3382c"], ["vino", "#6d1f2c"],
    ["naranja", "#e07b39"], ["mostaza", "#d4a72c"], ["amarillo", "#e9c545"], ["crema", "#f3ead7"], ["beige", "#d9c7a8"],
    ["arena", "#d8c3a3"], ["blanco", "#ffffff"], ["gris claro", "#d1d5db"], ["plomo", "#6b7280"], ["gris", "#9ca3af"],
    ["plata", "#c0c4c9"], ["negro", "#1f2328"], ["celeste", "#9cc9e3"], ["turquesa", "#3aa6a0"], ["azul", "#1f4e8c"],
    ["petroleo", "#1f4e5f"], ["verde oliva", "#6b7a3a"], ["oliva", "#6b7a3a"], ["verde", "#3f7a52"], ["lila", "#b9a3d6"],
    ["morado", "#6b3fa0"], ["dorado", "#c9a227"],
  ];
  
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  
  export function colorSwatch(name: string): { background: string } {
    const key = normalize(name);
    const hit = SWATCHES.find(([word]) => key === word) ?? SWATCHES.find(([word]) => key.includes(word));
    if (hit) return { background: hit[1] };
    return { background: "repeating-linear-gradient(45deg,#e5e7eb 0 4px,#f3f4f6 4px 8px)" };
  }