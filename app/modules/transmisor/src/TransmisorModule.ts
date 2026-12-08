import { NativeModule, requireNativeModule } from 'expo';

import type { Calidad, EstiloFinal, Microfono } from '../../../src/ajustes/ajustes';
import type { Giro } from '../../../src/estado/orientacion';
import type { Escena } from '../../../src/estado/transmision';
import { TransmisorModuleEvents } from './Transmisor.types';
import type { BateriaCruda } from '../../../src/estado/bateria';

/** Lo que usan los avisos cada 10 s. `bateria` es null si el sistema no la da (Tarea 9h). */
export type MedidaAvisos = {
  termico: number | null;
  temperatura: number | null;
  fpsVideo: number | null;
  bateria: BateriaCruda | null;
};

declare class TransmisorModule extends NativeModule<TransmisorModuleEvents> {
  version(): Promise<string>;
  prepararVista(calidad: Calidad, microfono: Microfono): Promise<void>;
  /**
   * `url` es servidor + clave. La clave va aparte solo para taparla si aparece en un texto.
   * `urlYoutube` es la URL completa de YouTube (servidor + clave); '' = solo Facebook (Tarea 6).
   */
  iniciar(url: string, clave: string, urlYoutube: string): Promise<void>;
  terminar(): Promise<void>;
  /** Transición del logo a la escena; resuelve al terminar (unos 2 s). */
  cambiarEscena(escena: Escena): Promise<void>;
  /** Escribe el estado en las escenas cargadas (y en las que se carguen después). */
  actualizarEstado(json: string): Promise<void>;
  /** Datos del sistema para los avisos y el registro (Tarea 9). */
  medir(): Promise<MedidaNativa>;
  /** El estado térmico, la temperatura y los fps, sin leer la memoria (para los avisos, cada 10 s). */
  medirAvisos(): Promise<MedidaAvisos>;
  /** Rango del zoom de la cámara; null si la cámara está apagada o no tiene zoom (Tarea 9g). */
  rangoZoom(): Promise<{ min: number; max: number } | null>;
  /** Pone el zoom; el nativo lo deja dentro del rango. */
  ponerZoom(nivel: number): Promise<void>;
  /** Cambia el bitrate de video en vivo (kbps); no hace nada si no se transmite. */
  fijarBitrate(kbps: number): Promise<void>;
  /** Silencia o abre el micrófono (2026-11-27). Al dejar el aire vuelve a quedar abierto. */
  silenciarMicrofono(si: boolean): Promise<void>;
  /** Brillo de la ventana (0 a 1; -1 = el del sistema). Sin actividad no hace nada. */
  fijarBrillo(nivel: number): Promise<void>;
  /** Archivo nuevo del registro (deja los últimos 10). */
  abrirRegistro(nombre: string, encabezado: string): Promise<void>;
  anotarRegistro(linea: string): Promise<void>;
  cerrarRegistro(): Promise<void>;
  /** Ruta absoluta del registro más nuevo, o null. */
  ultimoRegistro(): Promise<string | null>;
  /** true si No molestar está activo; null si no se sabe. */
  noMolestarActivo(): Promise<boolean | null>;
  /** Abre la pantalla de No molestar del sistema (o los Ajustes). false si no pudo. */
  abrirNoMolestar(): Promise<boolean>;
  /** Fija la orientación de la pantalla del operador (Tarea 9c). */
  fijarOrientacion(orientacion: Giro): Promise<void>;
  /** Zonas seguras del momento, en dp (Tarea 9c). */
  zonasSeguras(): Promise<ZonasSeguras>;
  /** Estilo de la escena Producción; la recarga si ya está cargada (Tarea 9d). */
  fijarEstiloFinal(estilo: EstiloFinal): Promise<void>;
  /** La plataforma y la parroquia de la capa y del panel (etapa 3a). Rechaza EN_VIVO con la copia congelada. */
  fijarParroquia(origen: string, slug: string): Promise<void>;
  /** Cierre de sesión: olvida la parroquia, libera la capa y vacía el almacenamiento web. Rechaza EN_VIVO. */
  limpiarTodo(): Promise<void>;
  /** Congela la copia guardada (en vivo) o la suelta. `iniciar` ya la congela. */
  fijarEnVivo(enVivo: boolean): Promise<void>;
  /** Baja las páginas y los medios a copias/<slug>/nueva/ y la cambia por la actual. Rechaza EN_VIVO si está congelada. */
  descargarCopia(slug: string, config: string, medios: string[]): Promise<unknown>;
  /** { version, guardadaEn } de la copia actual de esa parroquia, o null. */
  fijarTransicion(tipo: string, duracion: number): Promise<void>;
  estadoCopia(slug: string): Promise<unknown>;
  /** Rechazan EN_VIVO con la copia congelada. */
  borrarCopia(slug: string): Promise<void>;
  borrarCopias(): Promise<void>;
  /** Vuelve a cargar las escenas que estén cargadas. */
  recargarEscenas(): Promise<void>;
  /** Archivos de datos de la app (etapa 3b), en filesDir/datos-app/. null si no existe. */
  leerDatosApp(nombre: string): Promise<string | null>;
  guardarDatosApp(nombre: string, texto: string): Promise<void>;
  /** Con «-» al final, un prefijo; si no, el nombre exacto. */
  borrarDatosApp(prefijo: string): Promise<void>;
}

export type ZonasSeguras = { top: number; bottom: number; left: number; right: number };

export type MedidaNativa = {
  /** PowerManager.getCurrentThermalStatus(), null antes de Android 10. */
  termico: number | null;
  /** Temperatura de la batería, °C. */
  temperatura: number | null;
  memoriaMb: number | null;
  fpsVideo: number | null;
  fpsCapa: number | null;
  /** Diagnóstico del envío (desde la muestra anterior); null sin transmisión. */
  videoEnviados?: number | null;
  videoDescartados?: number | null;
  cola?: number | null;
  kbpsCodificador?: number | null;
};

// Carga el módulo nativo «Transmisor» (solo Android).
export default requireNativeModule<TransmisorModule>('Transmisor');
