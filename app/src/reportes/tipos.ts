// El reporte de una transmisión: lo que se sube a la tabla `reportes` al terminar.
import type { Escena } from '../estado/transmision';
import type { PanelVisto } from './panel';

export type TipoSuceso =
  | 'empezo' | 'escena' | 'rotulo' | 'titulo' | 'transmision' | 'corte' | 'facebook' | 'calor' | 'bateria' | 'microfono' | 'youtube' | 'termino';

/** `t`: hora ISO del celular. `seg`: cuánto duró (rótulo o corte). */
export interface Suceso { t: string; tipo: TipoSuceso; texto?: string; seg?: number }

export type Motivo = 'despedida' | 'ahora' | 'conexion' | 'corte' | 'cerrada';

export interface Resumen {
  duracionSeg: number;
  motivo: Motivo;
  recortado: boolean;
  rotulos: { salieron: number; total: number | null };
  cortes: { cuantos: number; segundos: number };
  /** De 0 a 100. */
  bateria: { inicio: number | null; fin: number | null; cargo: boolean | null };
  tempMax: number | null;
  mbps: { promedio: number | null; minimo: number | null };
}

export interface Reporte {
  id: string;
  parroquiaId: string;
  /** La cuenta que transmitió: solo se sube con ella. */
  usuarioId: string;
  transmitio: string | null;
  tipo: string;
  tipoNombre: string;
  empezo: string;
  termino: string;
  completo: boolean;
  resumen: Resumen;
  sucesos: Suceso[];
}

/** El que se está anotando: alcanza para seguirlo o cerrarlo. */
export interface EnCurso {
  id: string;
  parroquiaId: string;
  usuarioId: string;
  transmitio: string | null;
  tipo: string;
  tipoNombre: string;
  totalRotulos: number | null;
  empezo: string;
  ultimaHora: string;
  sucesos: Suceso[];
  recortado: boolean;
  escena: Escena;
  /** Lo último que mandó el panel; null si todavía nada. */
  panel: PanelVisto | null;
  /** El que se ve ahora. `hasta` 0: hasta que lo quiten. */
  rotulo: { id: string; nombre: string; desde: number; hasta: number } | null;
  rotulosVistos: string[];
  corteDesde: number | null;
  cortes: { cuantos: number; segundos: number };
  bateria: { inicio: number | null; fin: number | null; cargo: boolean | null; avisada: boolean };
  tempMax: number | null;
  calor: number;
  mbps: { suma: number; cuantos: number; minimo: number | null };
  silenciado: boolean;
}
