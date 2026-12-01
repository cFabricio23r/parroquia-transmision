// Los colores del rediseño del editor (2026-11-30) tal como los devuelve getComputedStyle: `rgb(r, g, b)`.
// Son los valores de app/estilos/tokens.css (tabla «Tokens» del plan): claro por defecto, oscuro con
// `prefers-color-scheme: dark` o <html data-st-tema="oscuro">. No es una prueba (el runner solo corre el primer nivel).

/** `#RRGGBB` → `rgb(r, g, b)`. */
export const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
};
const enRgb = (tabla) => Object.fromEntries(Object.entries(tabla).map(([k, v]) => [k, rgb(v)]));

export const CLARO = enRgb({
  fondo: '#F4FBFF',
  superficie: '#FFFFFF',
  superficie2: '#EAF3FB',
  texto: '#0F1726',
  textoMedio: '#24344D',
  textoSuave: '#51607A',
  borde: '#D9E7F5',
  bordeFuerte: '#7E93AD',
  primario: '#0B4EA2',
  primarioEncima: '#093F85',
  sobrePrimario: '#FFFFFF',
  primarioSuave: '#DFF4FC',
  primarioTexto: '#0B4EA2',
  infoFondo: '#DFF4FC',
  infoTexto: '#0B4EA2',
  campoLectura: '#EAF3FB',
  interruptorApagado: '#7E93AD',
  verde: '#0B6B45',
  verdeChip: '#E3F4EC',
  verdeChipTexto: '#0B6B45',
  ambar: '#8F4A06',
  ambarChip: '#FBE6CC',
  ambarChipTexto: '#8F4A06',
  rojo: '#B3261E',
  rojoBorde: '#F3B8B3',
  rojoFondo: '#FCE9E6',
  gris: '#7E93AD',
  grisChip: '#EAF3FB',
  grisChipTexto: '#24344D',
});

export const OSCURO = enRgb({
  fondo: '#061224',
  superficie: '#0C1B33',
  superficie2: '#122543',
  texto: '#F1F6FB',
  textoMedio: '#C9D6E6',
  textoSuave: '#9DB0C8',
  borde: '#1C3155',
  bordeFuerte: '#4A6796',
  primario: '#61C2E6',
  primarioEncima: '#84D1EE',
  sobrePrimario: '#051733',
  primarioSuave: '#0F3050',
  primarioTexto: '#7CCDEC',
  infoFondo: '#0F3050',
  infoTexto: '#7CCDEC',
  campoLectura: '#122543',
  interruptorApagado: '#4A6796',
  verde: '#4FCB97',
  verdeChip: '#0C2A2A',
  verdeChipTexto: '#4FCB97',
  ambar: '#F0A04A',
  ambarChip: '#2B2114',
  ambarChipTexto: '#F0A04A',
  rojo: '#FF8F88',
  rojoBorde: '#6B2A2A',
  rojoFondo: '#33161C',
  gris: '#4A6796',
  grisChip: '#122543',
  grisChipTexto: '#C9D6E6',
});

/** Luminancia relativa (WCAG) de un `rgb(r, g, b)` o `rgba(...)` opaco. */
export const luminancia = (color) => {
  const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Razón de contraste (WCAG) entre dos colores opacos. */
export const razon = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
