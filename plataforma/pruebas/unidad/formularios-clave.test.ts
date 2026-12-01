import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const archivos = (d: string): string[] =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(d, e.name)) : e.name.endsWith('.tsx') ? [join(d, e.name)] : []));

// Un formulario sin `method` se envía por GET si se toca antes de que cargue el JavaScript, y la contraseña
// queda en la URL (y en el historial y los registros del servidor).
describe('formularios con contraseña', () => {
  const conClave = archivos(join(process.cwd(), 'app')).filter((f) => {
    const s = readFileSync(f, 'utf8');
    return s.includes('<CampoClave') && s.includes('<form');
  });
  it('hay al menos cuatro', () => expect(conClave.length).toBeGreaterThanOrEqual(4));
  it.each(conClave)('%s va por POST', (f) => {
    for (const form of readFileSync(f, 'utf8').match(/<form\b[^>]*?onSubmit/g) ?? []) expect(form).toContain('method="post"');
  });
});
