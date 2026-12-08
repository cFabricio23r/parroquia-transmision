// Rutas PUT/DELETE de /editor/api/[slug]/app/youtube: envoltorio fino sobre lib/app-transmision.ts.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const guardarClaveYoutube = vi.fn();
const quitarClaveYoutube = vi.fn();
vi.mock('../../lib/app-transmision', () => ({ guardarClaveYoutube, quitarClaveYoutube }));
vi.mock('../../lib/supabase/servicio', () => ({ clienteServicio: () => 'servicio' }));
vi.mock('../../lib/supabase/servidor', () => ({ clienteServidor: async () => 'sesion' }));

const { PUT, DELETE } = await import('../../app/editor/api/[slug]/app/youtube/route');
const params = { params: Promise.resolve({ slug: 'prueba' }) };

beforeEach(() => vi.clearAllMocks());

describe('ruta /app/youtube', () => {
  it('PUT pasa el cuerpo a guardarClaveYoutube y responde sin la clave, con no-store', async () => {
    guardarClaveYoutube.mockResolvedValue({ estado: 200, cuerpo: { guardadaEn: '2026-12-08T15:00:00Z' } });
    const res = await PUT(new Request('http://x/y', { method: 'PUT', body: JSON.stringify({ clave: 'abcd' }) }), params);
    expect(guardarClaveYoutube).toHaveBeenCalledWith({ sesion: 'sesion', servicio: 'servicio' }, 'prueba', { clave: 'abcd' });
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.json()).toEqual({ guardadaEn: '2026-12-08T15:00:00Z' });
  });

  it('PUT con cuerpo que no es JSON pasa null', async () => {
    guardarClaveYoutube.mockResolvedValue({ estado: 422, cuerpo: { error: 'x' } });
    const res = await PUT(new Request('http://x/y', { method: 'PUT', body: 'no json' }), params);
    expect(guardarClaveYoutube).toHaveBeenCalledWith(expect.anything(), 'prueba', null);
    expect(res.status).toBe(422);
  });

  it('DELETE llama a quitarClaveYoutube con no-store', async () => {
    quitarClaveYoutube.mockResolvedValue({ estado: 200, cuerpo: {} });
    const res = await DELETE(new Request('http://x/y', { method: 'DELETE' }), params);
    expect(quitarClaveYoutube).toHaveBeenCalledWith({ sesion: 'sesion', servicio: 'servicio' }, 'prueba');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
