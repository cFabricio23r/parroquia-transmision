// Los reportes en el celular, en archivos privados (DatosApp.kt): el que se está anotando (`reporte-curso`) y los
// terminados sin subir (`reportes-cola`), de todas las parroquias. Ninguna falla sale de acá: anotar nunca molesta.
import type { NativoDatos } from '../semana/almacen';
import { cerrar } from './anotador';
import type { EnCurso, Reporte } from './tipos';

const CURSO = 'reporte-curso';
const COLA = 'reportes-cola';
export const MAX_COLA = 20;

/** Cómo salió de la cola. */
export type Final = 'subido' | 'rechazado';

export interface AlmacenReportes {
  guardarCurso(c: EnCurso): Promise<void>;
  /** Pone el reporte en la cola y borra el curso, en ese orden. */
  terminar(r: Reporte): Promise<void>;
  /** Al arrancar el proceso: si quedó uno en curso, lo cierra como 'cerrada' a su última hora y lo pone en la cola. */
  recuperar(): Promise<void>;
  leerCola(): Promise<Reporte[]>;
  /** Cuántos faltan subir, después de lo que está en fila; falla si no se puede leer. */
  contar(): Promise<number>;
  quitar(id: string, final?: Final): Promise<void>;
  /** null: no salió de la cola en este proceso. */
  final(id: string): Final | null;
  borrarParroquia(parroquiaId: string): Promise<void>;
  borrarTodo(): Promise<void>;
  /** Espera lo que está en fila. */
  esperar(): Promise<void>;
  /** Avisa cada vez que cambia la cola. */
  suscribir(cb: () => void): () => void;
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const esTexto = (v: unknown): v is string => typeof v === 'string' && v !== '';
const esHora = (v: unknown) => esTexto(v) && Number.isFinite(Date.parse(v));

const conLoBasico = (v: unknown): v is Record<string, unknown> =>
  esObjeto(v) && esTexto(v.id) && esTexto(v.parroquiaId) && esTexto(v.usuarioId) && esTexto(v.tipo) && esTexto(v.tipoNombre) &&
  esHora(v.empezo) && Array.isArray(v.sucesos) && v.sucesos.every((s) => esObjeto(s) && esHora(s.t) && esTexto(s.tipo));

const reporteValido = (v: unknown): v is Reporte =>
  conLoBasico(v) && esHora(v.termino) && typeof v.completo === 'boolean' && esObjeto(v.resumen);

const cursoValido = (v: unknown): v is EnCurso =>
  conLoBasico(v) && esHora(v.ultimaHora) && esObjeto(v.cortes) && esObjeto(v.bateria) && esObjeto(v.mbps) && Array.isArray(v.rotulosVistos);

export function crearAlmacenReportes(nativo: NativoDatos): AlmacenReportes {
  // Una sola fila: dos escrituras a la vez se pisarían, y una limpieza va después de lo que ya estaba.
  let fila: Promise<void> = Promise.resolve();
  const oyentes = new Set<() => void>();
  let pendiente: EnCurso | null = null;
  // Los que ya terminaron y los que borró una limpieza: nada de lo que llegue después los revive.
  const cerrados = new Set<string>();
  const borrados = new Set<string>();
  // Los que no se pudieron guardar (celular lleno): se suben igual y se reintenta guardarlos.
  let sueltos: Reporte[] = [];
  const finales = new Map<string, Final>();
  let ultimoCurso: { id: string; parroquiaId: string } | null = null;

  function encolar(fn: () => Promise<void>): Promise<void> {
    fila = fila.then(fn).catch(() => console.warn('reportes: no se pudo guardar'));
    return fila;
  }

  async function leer(n: string): Promise<unknown> {
    const texto = await nativo.leerDatosApp(n);
    if (texto === null) return null;
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }

  async function cola(): Promise<Reporte[]> {
    const v = await leer(COLA);
    return Array.isArray(v) ? v.filter(reporteValido) : [];
  }

  async function curso(): Promise<EnCurso | null> {
    const v = await leer(CURSO);
    return cursoValido(v) ? v : null;
  }

  function avisar() {
    for (const cb of [...oyentes]) cb();
  }

  async function ponerCola(lista: Reporte[]): Promise<void> {
    if (lista.length === 0) await nativo.borrarDatosApp(COLA);
    else await nativo.guardarDatosApp(COLA, JSON.stringify(lista));
    avisar();
  }

  const conSueltos = (lista: Reporte[]) => [...lista, ...sueltos.filter((s) => !lista.some((x) => x.id === s.id))];

  async function agregar(r: Reporte): Promise<void> {
    const lista = await cola();
    if (!lista.some((x) => x.id === r.id)) await ponerCola([...lista, r].slice(-MAX_COLA));
  }

  async function guardarSueltos(): Promise<void> {
    for (const r of [...sueltos]) {
      await agregar(r);
      sueltos = sueltos.filter((x) => x.id !== r.id);
    }
  }

  return {
    guardarCurso(c) {
      if (cerrados.has(c.id) || borrados.has(c.id)) return Promise.resolve();
      ultimoCurso = { id: c.id, parroquiaId: c.parroquiaId };
      const habia = pendiente !== null;
      pendiente = c;
      if (habia) return fila;
      return encolar(async () => {
        const p = pendiente;
        pendiente = null;
        if (p === null || cerrados.has(p.id) || borrados.has(p.id)) return;
        // El archivo del curso puede ser la única copia de uno suelto: primero se guarda ese.
        await guardarSueltos();
        await nativo.guardarDatosApp(CURSO, JSON.stringify(p));
      });
    },

    terminar(r) {
      if (borrados.has(r.id)) return Promise.resolve();
      cerrados.add(r.id);
      return encolar(async () => {
        if (borrados.has(r.id)) return;
        try {
          await agregar(r);
        } catch (e) {
          sueltos = [...sueltos, r].slice(-MAX_COLA);
          avisar();
          throw e;
        }
        const c = await curso();
        if (c === null || c.id === r.id) await nativo.borrarDatosApp(CURSO);
      });
    },

    recuperar() {
      return encolar(async () => {
        const c = await curso();
        if (c !== null && !borrados.has(c.id) && ultimoCurso?.id !== c.id) await agregar(cerrar(c, 'cerrada', new Date(c.ultimaHora)));
        else if (c !== null) return;
        await nativo.borrarDatosApp(CURSO);
      });
    },

    async leerCola() {
      try {
        return conSueltos(await cola());
      } catch {
        return [...sueltos];
      }
    },

    async contar() {
      await fila;
      return conSueltos(await cola()).length;
    },

    quitar(id, final) {
      if (final !== undefined) finales.set(id, final);
      return encolar(async () => {
        sueltos = sueltos.filter((x) => x.id !== id);
        await ponerCola((await cola()).filter((x) => x.id !== id));
      });
    },

    final: (id) => finales.get(id) ?? null,

    borrarParroquia(parroquiaId) {
      if (ultimoCurso?.parroquiaId === parroquiaId) borrados.add(ultimoCurso.id);
      if (pendiente?.parroquiaId === parroquiaId) pendiente = null;
      return encolar(async () => {
        sueltos = sueltos.filter((x) => x.parroquiaId !== parroquiaId);
        if ((await curso())?.parroquiaId === parroquiaId) await nativo.borrarDatosApp(CURSO);
        await ponerCola((await cola()).filter((x) => x.parroquiaId !== parroquiaId));
      });
    },

    borrarTodo() {
      if (ultimoCurso !== null) borrados.add(ultimoCurso.id);
      pendiente = null;
      return encolar(async () => {
        sueltos = [];
        try {
          await nativo.borrarDatosApp(CURSO);
        } finally {
          await ponerCola([]);
        }
      });
    },

    esperar: () => fila,

    suscribir(cb) {
      oyentes.add(cb);
      return () => {
        oyentes.delete(cb);
      };
    },
  };
}

// El módulo nativo se pide al usarlo: así importar este archivo en jest no lo carga.
function transmisor(): NativoDatos {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../../modules/transmisor') as NativoDatos;
}

export const almacenReportes = crearAlmacenReportes({
  leerDatosApp: (n) => transmisor().leerDatosApp(n),
  guardarDatosApp: (n, t) => transmisor().guardarDatosApp(n, t),
  borrarDatosApp: (p) => transmisor().borrarDatosApp(p),
});
