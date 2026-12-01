import { SOBRE, TEMAS, type Colores } from './tema';

function luz(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a: string, b: string): number {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

const PARES: [keyof Colores, keyof Colores][] = [];
for (const fondo of ['fondo', 'superficie', 'superficie2'] as const) {
  for (const texto of ['tinta', 'suave', 'texto2', 'primarioTexto', 'bien', 'aviso', 'peligro'] as const) PARES.push([texto, fondo]);
}
PARES.push(['sobrePrimario', 'primario'], ['primarioTexto', 'primarioSuave'], ['aviso', 'avisoSuave'], ['peligro', 'peligroSuave']);

for (const nombre of ['oscuro', 'claro'] as const) {
  test.each(PARES)(`${nombre}: %s sobre %s llega a 4.5`, (texto, fondo) => {
    expect(contraste(TEMAS[nombre][texto], TEMAS[nombre][fondo])).toBeGreaterThanOrEqual(4.5);
  });
  test(`${nombre}: blanco sobre el rojo de «en vivo» llega a 4.5`, () => {
    expect(contraste('#ffffff', TEMAS[nombre].vivoChip)).toBeGreaterThanOrEqual(4.5);
  });
}

test('lo que va sobre el video no depende del modo', () => {
  expect(contraste(SOBRE.texto, '#051733')).toBeGreaterThanOrEqual(4.5);
});
