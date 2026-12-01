// Leer y borrar los reportes de transmisión desde el editor. Sin dependencias de Next: recibe el cliente con la
// sesión de quien actúa. Quién puede qué lo decide la base (RLS); además todo se busca dentro de la parroquia de la
// ruta, porque un administrador ve los de todas.
import type { SupabaseClient } from '@supabase/supabase-js';
import { RE_UUID } from './admin';
import { comprobarAcceso, conError, fallo, type ConError, type Respuesta } from './borrador';
import { leerResumen, leerSucesos, limitesDeMes, mesDe, type DetalleReporte, type FilaReporte } from './reportes-reglas';

export const MENSAJE_NO_EXISTE_REPORTE = 'No encontramos ese reporte.';

const COLUMNAS = 'id, empezo, termino, tipo_nombre, transmitio, completo, resumen';

interface FilaBase {
  id: string;
  empezo: string;
  termino: string;
  tipo_nombre: string;
  transmitio: string | null;
  completo: boolean;
  resumen: unknown;
}

const armar = (f: FilaBase): FilaReporte => ({
  id: f.id,
  empezo: f.empezo,
  termino: f.termino,
  tipoNombre: f.tipo_nombre,
  transmitio: f.transmitio,
  completo: f.completo,
  resumen: leerResumen(f.resumen),
});

/** La base los borra a los 12 meses de subidos, pero recién al insertar otro: acá ya no se muestran. */
function hace12Meses(): string {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - 12);
  return d.toISOString();
}

export async function listarReportes(sesion: SupabaseClient, slug: string, mes: string): Promise<Respuesta<FilaReporte[] | ConError>> {
  try {
    const acceso = await comprobarAcceso(sesion, slug);
    if (!acceso.ok) return acceso.respuesta;
    const { desde, hasta } = limitesDeMes(mes);
    const { data, error } = await sesion
      .from('reportes')
      .select(COLUMNAS)
      .eq('parroquia_id', acceso.parroquiaId)
      .gte('empezo', desde)
      .lt('empezo', hasta)
      .gte('subido_en', hace12Meses())
      .order('empezo', { ascending: false })
      .order('id');
    if (error) throw error;
    return { estado: 200, cuerpo: (data as FilaBase[]).map(armar) };
  } catch (e) {
    return fallo('listarReportes', e);
  }
}

/** El último mes al que se puede llegar: el actual, o uno futuro si un celular con mala hora dejó un reporte ahí. */
export async function topeDeMes(sesion: SupabaseClient, slug: string, mesActual: string): Promise<string> {
  try {
    const acceso = await comprobarAcceso(sesion, slug);
    if (!acceso.ok) return mesActual;
    const { data, error } = await sesion
      .from('reportes')
      .select('empezo')
      .eq('parroquia_id', acceso.parroquiaId)
      .gte('subido_en', hace12Meses())
      .order('empezo', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    const ultimo = data ? mesDe(data.empezo as string) : null;
    return ultimo !== null && ultimo > mesActual ? ultimo : mesActual;
  } catch (e) {
    fallo('topeDeMes', e);
    return mesActual;
  }
}

export async function unReporte(sesion: SupabaseClient, slug: string, id: string): Promise<Respuesta<DetalleReporte | ConError>> {
  try {
    const acceso = await comprobarAcceso(sesion, slug);
    if (!acceso.ok) return acceso.respuesta;
    if (!RE_UUID.test(id)) return conError(404, MENSAJE_NO_EXISTE_REPORTE);
    const { data, error } = await sesion
      .from('reportes')
      .select(`${COLUMNAS}, sucesos`)
      .eq('parroquia_id', acceso.parroquiaId)
      .eq('id', id)
      .gte('subido_en', hace12Meses())
      .maybeSingle();
    if (error) throw error;
    if (!data) return conError(404, MENSAJE_NO_EXISTE_REPORTE);
    return { estado: 200, cuerpo: { ...armar(data as FilaBase), sucesos: leerSucesos((data as { sucesos: unknown }).sucesos) } };
  } catch (e) {
    return fallo('unReporte', e);
  }
}

export async function borrarReporte(sesion: SupabaseClient, slug: string, id: string): Promise<Respuesta<{ borrado: true } | ConError>> {
  try {
    const acceso = await comprobarAcceso(sesion, slug);
    if (!acceso.ok) return acceso.respuesta;
    if (!RE_UUID.test(id)) return conError(404, MENSAJE_NO_EXISTE_REPORTE);
    const { data, error } = await sesion.from('reportes').delete().eq('parroquia_id', acceso.parroquiaId).eq('id', id).select('id');
    if (error) throw error;
    return data.length === 0 ? conError(404, MENSAJE_NO_EXISTE_REPORTE) : { estado: 200, cuerpo: { borrado: true } };
  } catch (e) {
    return fallo('borrarReporte', e);
  }
}
