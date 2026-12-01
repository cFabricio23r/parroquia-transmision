// Catálogo de las secciones del editor (spec, secciones 3 y 5): orden del menú, ruta, bloques del
// borrador que edita cada una, vista previa y disposición. Puro: lo usan el servidor y el cliente.

import type { NombreIcono } from '../../app/componentes/Icono';

export type IdSeccion =
  | 'resumen'
  | 'identidad'
  | 'patrono'
  | 'pantallas'
  | 'rotulos'
  | 'titulos'
  | 'transicion'
  | 'tipos'
  | 'galeria'
  | 'horarios-y-redes'
  | 'avisos'
  | 'semana'
  | 'app'
  | 'reportes'
  | 'publicar';

export type Bloque =
  | 'nombre'
  | 'nombreCorto'
  | 'lugar'
  | 'colores'
  | 'logos'
  | 'fachada'
  | 'patrono'
  | 'fiesta'
  | 'galeria'
  | 'pantallas'
  | 'estiloPantallas'
  | 'rotulos'
  | 'tipos'
  | 'horarios'
  | 'redes'
  | 'avisos'
  | 'titulosCamara'
  | 'transicion';

/** Las claves del borrador que el editor puede cambiar, en este orden. */
export const BLOQUES: readonly Bloque[] = [
  'nombre',
  'nombreCorto',
  'lugar',
  'colores',
  'logos',
  'fachada',
  'patrono',
  'fiesta',
  'galeria',
  'pantallas',
  'estiloPantallas',
  'rotulos',
  'tipos',
  'horarios',
  'redes',
  'avisos',
  'titulosCamara',
  'transicion',
];

export interface VistaPreviaSeccion {
  pagina: 'pantalla' | 'rotulos' | 'produccion' | 'transicion';
  vista: string;
  titulo: string;
  conSelectorTipo: boolean;
  tipoFijo?: string;
  /** Estado extra para la página (rótulo, celebrante, capas…), además del `tipo` (plan 4, Decisión 6). */
  estado?: Record<string, unknown>;
}

/** La portada de la fiesta se ve en el editor aunque al aire todavía no toque (comun.js, enFiesta). */
export const FIESTA_PRUEBA: Record<string, unknown> = { fiestaPrueba: true };

export type Disposicion = 'una-columna' | 'dos-columnas' | 'avisos';

export interface Seccion {
  id: IdSeccion;
  texto: string;
  /** Ícono del menú y del Resumen. */
  icono: NombreIcono;
  ruta: string;
  bloques: Bloque[];
  conPunto: boolean;
  vistaPrevia: VistaPreviaSeccion | null;
  disposicion: Disposicion;
  /** Grupo del menú lateral. `null`: Resumen (va arriba, suelto) y Publicar (es el botón de la barra). */
  grupo: IdGrupoMenu | null;
}

export type IdGrupoMenu = 'parroquia' | 'en-pantalla' | 'cada-semana';

/**
 * El menú lateral: Resumen arriba y después estos tres grupos, con sus secciones en este orden.
 * «Publicar» no está: se llega con «Revisar y publicar» de la barra (su sección y su ruta no cambian).
 */
export const GRUPOS_MENU: readonly { id: IdGrupoMenu; titulo: string; secciones: readonly IdSeccion[] }[] = [
  { id: 'parroquia', titulo: 'Parroquia', secciones: ['identidad', 'patrono', 'horarios-y-redes', 'avisos'] },
  { id: 'en-pantalla', titulo: 'En pantalla', secciones: ['pantallas', 'rotulos', 'titulos', 'transicion', 'tipos', 'galeria'] },
  { id: 'cada-semana', titulo: 'Cada semana', secciones: ['semana', 'app', 'reportes'] },
];

const SECCIONES_BASE: readonly Omit<Seccion, 'grupo'>[] = [
  { id: 'resumen', icono: 'home', texto: 'Resumen', ruta: '', bloques: [], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  {
    id: 'identidad',
    icono: 'shield',
    texto: 'Identidad',
    ruta: 'identidad',
    bloques: ['nombre', 'nombreCorto', 'lugar', 'colores', 'logos', 'fachada'],
    conPunto: true,
    vistaPrevia: { pagina: 'pantalla', vista: 'inicio', titulo: 'Vista previa · Inicio', conSelectorTipo: true },
    disposicion: 'dos-columnas',
  },
  {
    id: 'patrono',
    icono: 'star',
    texto: 'Patrono y fiesta',
    ruta: 'patrono',
    bloques: ['patrono', 'fiesta'],
    conPunto: true,
    vistaPrevia: {
      pagina: 'pantalla',
      vista: 'portada',
      titulo: 'Vista previa · Portada',
      conSelectorTipo: false,
      tipoFijo: 'patronal',
      estado: FIESTA_PRUEBA,
    },
    disposicion: 'dos-columnas',
  },
  { id: 'pantallas', icono: 'monitor', texto: 'Pantallas', ruta: 'pantallas', bloques: ['pantallas', 'estiloPantallas'], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  { id: 'rotulos', icono: 'caption', texto: 'Rótulos y estilo', ruta: 'rotulos', bloques: ['rotulos'], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  { id: 'titulos', icono: 'banner', texto: 'Títulos en cámara', ruta: 'titulos', bloques: ['titulosCamara'], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  {
    id: 'transicion',
    icono: 'shuffle',
    texto: 'Transición',
    ruta: 'transicion',
    bloques: ['transicion'],
    conPunto: true,
    // `vista` es la versión («logo» o «patrono»): PanelVistaPrevia la toma del borrador (mejora 6).
    vistaPrevia: { pagina: 'transicion', vista: 'logo', titulo: 'Vista previa · Transición', conSelectorTipo: false },
    disposicion: 'dos-columnas',
  },
  { id: 'tipos', icono: 'layers', texto: 'Tipos de transmisión', ruta: 'tipos', bloques: ['tipos'], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  { id: 'galeria', icono: 'image', texto: 'Galería', ruta: 'galeria', bloques: ['galeria'], conPunto: true, vistaPrevia: null, disposicion: 'una-columna' },
  {
    id: 'horarios-y-redes',
    icono: 'clock',
    texto: 'Horarios y redes',
    ruta: 'horarios-y-redes',
    bloques: ['horarios', 'redes'],
    conPunto: true,
    vistaPrevia: { pagina: 'pantalla', vista: 'horarios', titulo: 'Vista previa · Horarios', conSelectorTipo: false },
    disposicion: 'dos-columnas',
  },
  {
    id: 'avisos',
    icono: 'megaphone',
    texto: 'Avisos fijos',
    ruta: 'avisos',
    bloques: ['avisos'],
    conPunto: true,
    vistaPrevia: { pagina: 'pantalla', vista: 'avisos', titulo: 'Vista previa · Avisos', conSelectorTipo: false },
    disposicion: 'avisos',
  },
  // 3b: fuera del borrador (Decisión 16): lee y escribe la semana al momento, sin publicar.
  { id: 'semana', icono: 'calendar', texto: 'Semana', ruta: 'semana', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna' },
  // 3c: fuera del borrador (Decisión 8): sin bloques, sin punto y sin tarjeta en el Resumen.
  { id: 'app', icono: 'phone', texto: 'App y transmisión', ruta: 'app-y-transmision', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna' },
  // Fuera del borrador: lo que sube la app al terminar cada transmisión.
  { id: 'reportes', icono: 'chart', texto: 'Reportes', ruta: 'reportes', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna' },
  { id: 'publicar', icono: 'upload', texto: 'Publicar', ruta: 'publicar', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna' },
];

/** Las secciones en el orden del catálogo (el del Resumen), cada una con su grupo del menú. */
export const SECCIONES: readonly Seccion[] = SECCIONES_BASE.map((s) => ({
  ...s,
  grupo: GRUPOS_MENU.find((g) => g.secciones.includes(s.id))?.id ?? null,
}));

/** Las entradas del menú lateral en orden: Resumen (sin grupo) y las secciones de cada grupo con su título. */
export function seccionesDelMenu(): { seccion: Seccion; grupo?: string }[] {
  const de = (id: IdSeccion) => SECCIONES.find((s) => s.id === id) as Seccion;
  return [{ seccion: de('resumen') }, ...GRUPOS_MENU.flatMap((g) => g.secciones.map((id) => ({ seccion: de(id), grupo: g.titulo })))];
}

/** Secciones que no editan el borrador: no tienen estado ni punto (3c `app`, 3b `semana`, `reportes`). */
export const SECCIONES_SIN_BORRADOR = ['publicar', 'app', 'semana', 'reportes'] as const;
/** El nombre que usa el plan 3b para la misma lista. */
export const SECCIONES_FUERA_DEL_BORRADOR = SECCIONES_SIN_BORRADOR;
export type IdSeccionBorrador = Exclude<IdSeccion, (typeof SECCIONES_SIN_BORRADOR)[number]>;
export function usaBorrador(id: IdSeccion): id is IdSeccionBorrador {
  return !(SECCIONES_SIN_BORRADOR as readonly IdSeccion[]).includes(id);
}

export const NOMBRES_VISTAS: Record<string, string> = {
  inicio: 'Inicio',
  portada: 'Portada de la fiesta',
  evento: 'Portada de evento',
  avisos: 'Avisos',
  comunion: 'Comunión',
  gracias: 'Gracias',
  produccion: 'Producción',
  envivo: 'Cámara',
  horarios: 'Horarios',
};

export function seccion(id: IdSeccion): Seccion {
  return SECCIONES.find((s) => s.id === id) as Seccion;
}

/** La sección de una ruta del editor; una ruta desconocida cae en Resumen. */
export function seccionDeRuta(pathname: string, slug: string): Seccion {
  const base = `/editor/p/${slug}`;
  const resto = pathname.startsWith(base) ? pathname.slice(base.length).replace(/^\/+/, '') : '';
  const primero = resto.split('/')[0] ?? '';
  return SECCIONES.find((s) => s.ruta !== '' && s.ruta === primero) ?? SECCIONES[0];
}

export function seccionDeBloque(b: Bloque): IdSeccion {
  return (SECCIONES.find((s) => s.bloques.includes(b)) as Seccion).id;
}

export function hrefSeccion(slug: string, id: IdSeccion): string {
  const r = seccion(id).ruta;
  return r ? `/editor/p/${slug}/${r}` : `/editor/p/${slug}`;
}

// ---- Vista previa por ruta (plan 4, Tarea 1) ----

/** Las 8 pantallas que el editor deja personalizar, en el orden de F4. */
export const VISTAS_EDITOR: readonly string[] = ['inicio', 'portada', 'evento', 'avisos', 'comunion', 'gracias', 'produccion', 'envivo'];

export interface VistaDeRuta {
  vistaPrevia: VistaPreviaSeccion | null;
  disposicion: Disposicion;
  /** Ancho de la columna del formulario en `dos-columnas`. */
  anchoFormulario: number;
}

const CAPAS_VISIBLES = { mostrarLogo: true, mostrarEnVivo: true, mostrarBarra: true };

/** Decisión 6: la vista previa de cada pantalla de F5 (y de su miniatura en F4). */
function vistaPreviaDePantalla(vista: string): VistaPreviaSeccion | null {
  const titulo = `Vista previa · ${NOMBRES_VISTAS[vista] ?? vista}`;
  switch (vista) {
    case 'inicio':
    case 'avisos':
    case 'comunion':
    case 'gracias':
      return { pagina: 'pantalla', vista, titulo, conSelectorTipo: true };
    case 'horarios':
      return { pagina: 'pantalla', vista: 'horarios', titulo, conSelectorTipo: false };
    case 'portada':
      return { pagina: 'pantalla', vista: 'portada', titulo, conSelectorTipo: false, tipoFijo: 'patronal', estado: FIESTA_PRUEBA };
    case 'evento':
      return { pagina: 'pantalla', vista: 'portada', titulo, conSelectorTipo: false, tipoFijo: 'evento' };
    case 'produccion':
      return { pagina: 'produccion', vista: '', titulo, conSelectorTipo: false };
    case 'envivo':
      return {
        pagina: 'rotulos',
        vista: '',
        titulo,
        conSelectorTipo: false,
        tipoFijo: 'dominical',
        estado: { rotulo: 'ninguno', ...CAPAS_VISIBLES },
      };
    default:
      return null;
  }
}

/** Decisión 7: el rótulo de persona con un celebrante de ejemplo. */
const VISTA_ROTULOS: VistaPreviaSeccion = {
  pagina: 'rotulos',
  vista: '',
  titulo: 'Vista previa · Celebrante',
  conSelectorTipo: false,
  tipoFijo: 'dominical',
  estado: { rotulo: 'persona', celebrante: 'P. Juan Pérez', celebranteRol: 'CELEBRANTE', ...CAPAS_VISIBLES },
};

/** La cámara sin rótulo: así se ve la barra, con el título del tipo. */
const VISTA_TITULOS: VistaPreviaSeccion = {
  pagina: 'rotulos',
  vista: '',
  titulo: 'Vista previa · Cámara',
  conSelectorTipo: false,
  tipoFijo: 'dominical',
  estado: { rotulo: 'ninguno', ...CAPAS_VISIBLES },
};

const VISTA_TIPO: VistaPreviaSeccion = { pagina: 'pantalla', vista: 'inicio', titulo: 'Vista previa · Inicio', conSelectorTipo: false };

const SIN_VISTA_PREVIA = (): VistaDeRuta => ({ vistaPrevia: null, disposicion: 'una-columna', anchoFormulario: 560 });

/**
 * La vista previa, la disposición y el ancho del formulario según la ruta completa: `/pantallas` no
 * tiene vista previa, `/pantallas/gracias` muestra Gracias, `/tipos/<x>` muestra Inicio con ese tipo.
 */
export function vistaPreviaDeRuta(pathname: string, slug: string): VistaDeRuta {
  const base = `/editor/p/${slug}`;
  const resto = pathname.startsWith(base) ? pathname.slice(base.length).replace(/^\/+/, '').replace(/\/+$/, '') : '';
  const [primero = '', segundo] = resto.split('/');
  if (primero === 'pantallas') {
    if (segundo === undefined) return SIN_VISTA_PREVIA();
    const vp = VISTAS_EDITOR.includes(segundo) ? vistaPreviaDePantalla(segundo) : null;
    return vp ? { vistaPrevia: vp, disposicion: 'dos-columnas', anchoFormulario: 520 } : SIN_VISTA_PREVIA();
  }
  if (primero === 'titulos') return { vistaPrevia: VISTA_TITULOS, disposicion: 'dos-columnas', anchoFormulario: 540 };
  if (primero === 'rotulos') return { vistaPrevia: VISTA_ROTULOS, disposicion: 'dos-columnas', anchoFormulario: 540 };
  if (primero === 'tipos') {
    if (segundo === undefined) return SIN_VISTA_PREVIA();
    return { vistaPrevia: VISTA_TIPO, disposicion: 'dos-columnas', anchoFormulario: 560 };
  }
  const s = seccionDeRuta(pathname, slug);
  return { vistaPrevia: s.vistaPrevia, disposicion: s.disposicion, anchoFormulario: 560 };
}

/** La vista previa de la miniatura de una pantalla en F4 (la misma de F5). */
export function vistaPreviaDeVista(vista: string): VistaPreviaSeccion | null {
  return vista === 'horarios' || VISTAS_EDITOR.includes(vista) ? vistaPreviaDePantalla(vista) : null;
}

/**
 * «App y transmisión» y lo que cuelga de ella («¿Dónde sale la misa?», la vuelta de Facebook): no es borrador y su
 * encabezado lleva solo el estado del guardado, sin el chip «Borrador · N cambios sin publicar» (D13; artboards C1,
 * C3 y C4 del lienzo de Facebook). «Reportes», igual.
 */
export function sinChipBorrador(pathname: string, slug: string): boolean {
  return (['app', 'reportes'] as const).some((id) => {
    const base = `/editor/p/${slug}/${seccion(id).ruta}`;
    return pathname === base || pathname.startsWith(`${base}/`);
  });
}
