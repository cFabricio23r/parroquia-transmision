// Sigue cada transmisión y arma su reporte: anota, guarda en el celular y, al terminar, lo deja en la cola.
// Nada de lo que falle acá sale de este archivo: anotar nunca frena la transmisión.
import type { EstadoYoutube } from '../../modules/transmisor/src/eventos';
import type { AlPaso } from '../estado/tienda';
import type { EstadoTransmision } from '../estado/transmision';
import type { Medida } from '../registro/registro';
import type { AlmacenReportes } from './almacen';
import * as anotador from './anotador';
import type { PanelVisto } from './panel';
import type { EnCurso, Motivo, Reporte } from './tipos';

export type Ultimo = { estado: 'curso' } | { estado: 'terminado'; reporte: Reporte } | null;

export interface Seguidor {
  alPaso: AlPaso;
  alPanel(p: PanelVisto): void;
  alReloj(): void;
  alMedida(m: Medida): void;
  alMicrofono(silenciado: boolean): void;
  /** Un aviso de YouTube (Tarea 7). */
  alYoutube(e: EstadoYoutube): void;
  /** Este arranque sale con la clave de respaldo. */
  alRespaldo(): void;
  /** Una limpieza borró los datos (de todo, o de una parroquia): lo que se seguía ya no se escribe. */
  soltar(parroquiaId?: string): void;
  ultimo(): Ultimo;
}

export function crearSeguidor(d: {
  almacen: Pick<AlmacenReportes, 'guardarCurso' | 'terminar'>;
  identidad(): { parroquiaId: string; usuarioId: string; transmitio: string | null } | null;
  panel(): PanelVisto | null;
  nuevoId(): string;
  ahora(): Date;
}): Seguidor {
  let curso: EnCurso | null = null;
  let ultimo: Ultimo = null;
  let motivo: Motivo | null = null;
  let respaldo = false;

  function seguro(fn: () => void) {
    try {
      fn();
    } catch {
      console.warn('reportes: no se pudo anotar');
    }
  }

  /** Cambia el que se sigue y lo guarda, solo si algo cambió. */
  function cambiar(fn: (c: EnCurso) => EnCurso) {
    seguro(() => {
      if (curso === null) return;
      const n = fn(curso);
      if (n === curso) return;
      curso = n;
      void d.almacen.guardarCurso(n);
    });
  }

  /**
   * `youtube`: lo que YouTube ya avisó mientras se iniciaba. Ese aviso llegó sin reporte en curso
   * y el módulo nativo solo avisa cuando cambia, así que se anota aquí o se pierde.
   */
  function empezar(youtube: EstadoTransmision['youtube']) {
    const quien = d.identidad();
    ultimo = null;
    curso = null;
    if (quien === null) return;
    const ahora = d.ahora();
    curso = anotador.empezar({ ...quien, id: d.nuevoId(), panel: d.panel(), respaldo, ahora });
    if (youtube !== null && youtube !== 'conectando') curso = anotador.alYoutubeReporte(curso, youtube, ahora);
    ultimo = { estado: 'curso' };
    void d.almacen.guardarCurso(curso);
  }

  function cerrar() {
    if (curso === null) return;
    const c = curso;
    curso = null;
    ultimo = null;
    const reporte = anotador.cerrar(c, motivo ?? 'corte', d.ahora());
    ultimo = { estado: 'terminado', reporte };
    void d.almacen.terminar(reporte);
  }

  return {
    alPaso(antes, ev, despues) {
      seguro(() => {
        if (ev.tipo === 'iniciar') {
          respaldo = false;
          motivo = null;
        }
        if (antes.fase === 'iniciando' && despues.fase === 'en_vivo') {
          empezar(despues.youtube);
          return;
        }
        motivo = anotador.motivoDe(antes, ev, despues, motivo);
        if (despues.fase === 'terminado' || despues.fase === 'preparando') {
          cerrar();
          return;
        }
        cambiar((c) => anotador.alPaso(c, antes, ev, despues, d.ahora()));
      });
    },
    alPanel: (p) => cambiar((c) => anotador.alPanel(c, p, d.ahora())),
    alReloj: () => cambiar((c) => anotador.alReloj(c, d.ahora())),
    alMedida: (m) => cambiar((c) => anotador.alMedida(c, m, d.ahora())),
    alMicrofono: (s) => cambiar((c) => anotador.alMicrofono(c, s, d.ahora())),
    alYoutube: (e) => cambiar((c) => anotador.alYoutubeReporte(c, e, d.ahora())),
    alRespaldo() {
      respaldo = true;
    },
    soltar(parroquiaId) {
      const de = curso?.parroquiaId ?? (ultimo?.estado === 'terminado' ? ultimo.reporte.parroquiaId : undefined);
      if (parroquiaId !== undefined && de !== parroquiaId) return;
      curso = null;
      ultimo = null;
    },
    ultimo: () => ultimo,
  };
}
