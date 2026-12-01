// La tarea 'reportes' del sincronizador: sube los terminados, uno por uno, con la cuenta que los transmitió. Nunca en
// vivo. El id lo puso la app, así que repetir no duplica. Solo se descarta lo que la base rechaza por su contenido.
import type { SesionApp } from '../sesion/sesion';
import type { Limpiezas, Sincronizador } from '../sincronizar/sincronizar';
import type { ClienteSupabase, Resultado } from '../supabase/cliente';
import type { AlmacenReportes } from './almacen';
import type { Reporte } from './tipos';

export type ResultadoSubida = 'nada' | 'subido' | 'queda' | 'saltada';

export interface Subida {
  subir(): Promise<ResultadoSubida>;
  enCurso(): boolean;
}

export function filaDe(r: Reporte): Record<string, unknown> {
  return {
    id: r.id,
    parroquia_id: r.parroquiaId,
    transmitio: r.transmitio,
    tipo: r.tipo,
    tipo_nombre: r.tipoNombre,
    empezo: r.empezo,
    termino: r.termino,
    completo: r.completo,
    resumen: r.resumen,
    sucesos: r.sucesos,
  };
}

/** Plazo, «muy temprano» y límite de pedidos. */
const PASAJEROS: readonly number[] = [408, 425, 429];

/** 'descartar': el contenido no sirve. 'sigue': este queda (parroquia desactivada, por ejemplo) y se prueba el otro. */
function clasificar(r: Resultado<unknown>, deAuth: boolean): 'ok' | 'descartar' | 'sigue' | 'cortar' {
  if (r.ok) return 'ok';
  const e = r.error;
  if (deAuth || e.tipo === 'sin-conexion' || e.tipo === 'sesion-invalida') return 'cortar';
  if (e.tipo !== 'servidor') return 'sigue';
  if (PASAJEROS.includes(e.estado)) return 'cortar';
  const codigo = e.codigo ?? '';
  if (/^22/.test(codigo) || codigo === '23514' || codigo === '23502') return 'descartar';
  // PGRST…: lo que no calza es la app con la base (una columna que falta), no el reporte.
  return e.estado === 400 && codigo === '' ? 'descartar' : 'sigue';
}

export function crearSubida(d: {
  almacen: AlmacenReportes;
  cuentaId(): string | null;
  enVivo(): boolean;
  sesion: SesionApp;
  cliente: ClienteSupabase;
}): Subida {
  let corriendo: Promise<ResultadoSubida> | null = null;

  async function subirUno(r: Reporte) {
    let deFn: Resultado<unknown> | null = null;
    const x = await d.sesion.conSesion<unknown>(async (s) => {
      deFn = s.usuarioId === r.usuarioId
        ? await d.cliente.insertarSiFalta<unknown>(s, 'reportes', [filaDe(r)], 'id')
        : { ok: false, error: { tipo: 'permiso' } };
      return deFn;
    });
    return clasificar(x, x !== deFn);
  }

  async function correr(): Promise<ResultadoSubida> {
    const probados = new Set<string>();
    let quedan = false;
    for (;;) {
      await d.almacen.esperar();
      const cuenta = d.cuentaId();
      const r = (await d.almacen.leerCola()).find((x) => x.usuarioId === cuenta && !probados.has(x.id));
      if (!r) return quedan ? 'queda' : probados.size > 0 ? 'subido' : 'nada';
      if (d.enVivo()) return 'saltada';
      probados.add(r.id);
      const k = await subirUno(r);
      if (k === 'cortar') return 'queda';
      if (k === 'sigue') {
        quedan = true;
        continue;
      }
      if (k === 'descartar') console.warn('reportes: uno no sirve y se descartó');
      await d.almacen.quitar(r.id);
    }
  }

  return {
    subir() {
      corriendo ??= correr()
        .catch((): ResultadoSubida => {
          console.warn('reportes: subida cortada');
          return 'queda';
        })
        .finally(() => {
          corriendo = null;
        });
      return corriendo;
    },
    enCurso: () => corriendo !== null,
  };
}

/** `ya`: al volver la red. Recupera lo que quedó en curso si el proceso se cerró de golpe. */
export function registrarReportes(
  s: Sincronizador,
  l: Limpiezas,
  subida: Pick<Subida, 'subir'>,
  almacen: AlmacenReportes,
): { ya(): void } {
  void almacen.recuperar();
  s.registrarTarea('reportes', ['abrir', 'antes-de-iniciar', 'al-terminar'], async () => {
    await subida.subir();
  });
  l.registrar('reportes', (a) => (a.tipo === 'parroquia' ? almacen.borrarParroquia(a.parroquia.id) : almacen.borrarTodo()));
  return {
    ya() {
      void subida.subir();
    },
  };
}
