// Los archivos propios de la plataforma (estaticos/) llegan a public/ sin borrar lo que copió vicaria.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copiarEstaticos } from '../../herramientas/copiar-vicaria.mjs';

const origen = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'estaticos');

describe('copiarEstaticos', () => {
  let destino: string;
  beforeEach(() => { destino = mkdtempSync(path.join(tmpdir(), 'estaticos-')); });
  afterEach(() => { rmSync(destino, { recursive: true, force: true }); });

  it('copia estaticos/ dentro de public/ sin borrar lo que ya había', () => {
    writeFileSync(path.join(destino, 'pantalla.html'), 'x');
    copiarEstaticos(origen, destino);
    expect(existsSync(path.join(destino, 'pantalla.html'))).toBe(true);
    for (const f of [
      'sitio/img/misa-evangelio.jpg',
      'sitio/img/pantalla-inicio.jpg',
      'sitio/img/compartir.jpg',
      'sitio/fuentes/newsreader-latin-600-normal.woff2',
      'sitio/fuentes/hanken-grotesk-latin-400-normal.woff2',
    ]) {
      expect(existsSync(path.join(destino, f)), f).toBe(true);
    }
  });

  it('no copia LEEME.md', () => {
    copiarEstaticos(origen, destino);
    expect(existsSync(path.join(destino, 'LEEME.md'))).toBe(false);
  });
});
