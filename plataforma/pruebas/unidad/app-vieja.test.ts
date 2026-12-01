// La app instalada antes de la lista única baja también guardadas*.js; si una sola página le da 404 no guarda nada de
// la copia y se queda sin actualizar. Esos nombres siguen respondiendo.
import { describe, expect, it } from 'vitest';
import config from '../../next.config';

type Regla = { source: string; destination: string };

describe('las páginas que pide la app vieja', () => {
  it('guardadas-sync.js es semana-sync.js (panel.html la usa si no tiene esta) y las otras dos no dan 404', async () => {
    const reglas = (await config.rewrites!()) as Regla[];
    const destino = (archivo: string) => reglas.find((r) => r.source === '/:slug/' + archivo)?.destination;
    expect(destino('guardadas-sync.js')).toBe('/semana-sync.js');
    expect(destino('guardadas.js')).toBe('/semana.js');
    expect(destino('guardadas-nucleo.js')).toBe('/semana.js');
  });
});
