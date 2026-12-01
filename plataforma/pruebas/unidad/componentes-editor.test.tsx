// Campos de color e imagen, pastilla de contraste, tabla y diálogo (plan 2, tarea 7).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CampoColor, valorInicialSelector } from '../../app/componentes/CampoColor';
import { CampoImagen } from '../../app/componentes/CampoImagen';
import { Dialogo } from '../../app/componentes/Dialogo';
import { PastillaContraste } from '../../app/componentes/PastillaContraste';
import { Tabla } from '../../app/componentes/Tabla';
import { ListaTipografias, teclaListaTipografias, VistaListaTipografias } from '../../app/componentes/ListaTipografias';
import { DeslizadoresFoto, textoDeslizador } from '../../app/componentes/DeslizadoresFoto';
import { Segmentado } from '../../app/componentes/Segmentado';
import { CampoColorParroquia } from '../../app/editor/p/[slug]/rotulos/CampoColorParroquia';
import { formatearRazon } from '../../lib/contraste';
import { vistaEditor } from '../../lib/editor/pantallas';
import { CampoCargos, SIN_CARGOS } from '../../app/editor/p/[slug]/rotulos/CampoCargos';
import { moverTitulo } from '../../app/editor/p/[slug]/titulos/ListaTitulos';
import { AYUDA_TITULOS_CAMARA, GrupoTitulos, MAX_TITULO_CAMARA } from '../../app/editor/p/[slug]/titulos/SeccionTitulos';
import { CampoTextoDePantalla } from '../../app/editor/p/[slug]/pantallas/[vista]/CampoTextoDePantalla';
import { OpcionesTransicion, PasosObs } from '../../app/editor/p/[slug]/transicion/OpcionesTransicion';

const html = (e: ReactElement) => renderToStaticMarkup(e);
const nada = () => {};

describe('formatearRazon', () => {
  it('trunca a un decimal y usa coma', () => {
    expect(formatearRazon(8.94)).toBe('8,9:1');
    expect(formatearRazon(4.46)).toBe('4,4:1');
    expect(formatearRazon(21)).toBe('21,0:1');
  });
});

describe('PastillaContraste', () => {
  it('verde si alcanza el mínimo', () => {
    const h = html(<PastillaContraste etiqueta="Texto blanco sobre principal" razon={8.94} bloquea />);
    expect(h).toContain('Texto blanco sobre principal');
    expect(h).toContain('8.9 : 1');
    expect(h).toContain('Se lee bien');
    expect(h).toContain('pv-chip--verde');
  });
  it('ámbar si no alcanza y no bloquea; peligro si bloquea', () => {
    const h = html(<PastillaContraste etiqueta="Sobre oscuro" razon={3.1} bloquea={false} />);
    expect(h).toContain('Solo para títulos');
    expect(h).toContain('pv-chip--ambar');
    const b = html(<PastillaContraste etiqueta="Sobre oscuro" razon={3.1} bloquea />);
    expect(b).toContain('pv-chip--bloquea');
    expect(b).toContain('3.1 : 1');
    expect(b).toContain('No se lee');
  });
});

describe('CampoColor', () => {
  it('muestra la muestra del color y el input monoespaciado', () => {
    const h = html(<CampoColor id="principal" etiqueta="Color principal" valor="#8a1c2b" onCambiar={nada} />);
    expect(h).toContain('background:#8a1c2b');
    expect(h).toContain('id="principal"');
    expect(h).toContain('spellCheck="false"');
    expect(h).toContain('Color principal');
    const malo = html(<CampoColor id="x" etiqueta="X" valor="rojo" onCambiar={nada} />);
    expect(malo).toContain('pv-color-muestra--vacia');
  });
  it('el nombre del input es solo la etiqueta, aunque haya error (aria-labelledby)', () => {
    const h = html(<CampoColor id="principal" etiqueta="Color principal" valor="#8a1" onCambiar={nada} error="Escribe el color como #rrggbb." />);
    expect(h).toContain('<span id="principal-etiqueta" class="pv-campo-etiqueta">Color principal</span>');
    expect(h).toContain('aria-labelledby="principal-etiqueta"');
    expect(h).toContain('aria-describedby="principal-error"');
  });
  it('valorInicialSelector: el valor si es válido, si no el último válido, si no negro', () => {
    expect(valorInicialSelector('#8A1C2B', null)).toBe('#8a1c2b');
    expect(valorInicialSelector('#8a1', '#134c92')).toBe('#134c92');
    expect(valorInicialSelector('', null)).toBe('#000000');
  });
  it('la muestra es un botón con nombre propio', () => {
    const h = html(<CampoColor id="principal" etiqueta="Color principal" valor="#8a1c2b" onCambiar={nada} />);
    expect(h).toContain('<button type="button" class="pv-color-boton" aria-label="Elegir color principal"');
    expect(h).toContain('background:#8a1c2b');
  });
  it('el input de color está fuera del orden de Tab y de los lectores', () => {
    const h = html(<CampoColor id="principal" etiqueta="Color principal" valor="#8a1c2b" onCambiar={nada} />);
    expect(h).toMatch(/<input type="color"[^>]*tabindex="-1"[^>]*aria-hidden="true"/);
    expect(h).toMatch(/<input type="color"[^>]*value="#8a1c2b"/);
  });
  it('el envoltorio ya no es un label', () => {
    const h = html(<CampoColor id="principal" etiqueta="Color principal" valor="#8a1c2b" onCambiar={nada} />);
    expect(h.startsWith('<div class="pv-campo">')).toBe(true);
    expect(h).not.toContain('<label');
  });
});

describe('CampoImagen', () => {
  it('sin src muestra el texto vacío y la etiqueta del alt exacta', () => {
    const h = html(<CampoImagen id="logo" etiqueta="Logo blanco" textoVacio="logo blanco" alt="" onAlt={nada} onCambiar={nada} />);
    expect(h).toContain('Todavía no hay imagen');
    expect(h).toContain('Descripción para lectores de pantalla (alt)');
    expect(h).toContain('Subir imagen</button>');
    expect(h).not.toContain('Elegir de la galería');
    const conGaleria = html(<CampoImagen id="logo" etiqueta="Logo a color" opcional src="/x.png" textoVacio="logo a color" alt="Escudo" onAlt={nada} onCambiar={nada} onElegir={nada} />);
    expect(conGaleria).toContain('Elegir de la galería');
    expect(conGaleria).toContain('>Cambiar</button>');
    expect(conGaleria).toContain('(opcional)');
    expect(conGaleria).toContain('<img alt=""');
  });
});

describe('Tabla', () => {
  it('cabecera con columnheader y la grilla de anchos', () => {
    const h = html(
      <Tabla
        etiqueta="Parroquias"
        columnas={[
          { titulo: 'Parroquia', ancho: '2.2fr' },
          { titulo: 'Link', ancho: '1.4fr' },
          { titulo: 'Estado', ancho: '1.1fr' },
          { titulo: 'Coordinadores', ancho: '1.5fr' },
          { titulo: '', ancho: '230px' },
        ]}
        filas={[{ clave: 'a', celdas: ['A', 'a', 'Borrador', 'María', 'Ver'] }]}
      />,
    );
    expect(h).toContain('grid-template-columns:2.2fr 1.4fr 1.1fr 1.5fr 230px');
    expect(h).toContain('role="table"');
    expect(h).toContain('aria-label="Parroquias"');
    expect((h.match(/role="columnheader"/g) ?? []).length).toBe(5);
    expect((h.match(/role="cell"/g) ?? []).length).toBe(5);
  });
});

describe('Dialogo', () => {
  it('cerrado renderiza <dialog sin open', () => {
    const h = html(
      <Dialogo abierto={false} titulo="Invitar coordinador" onCerrar={nada}>
        <p>x</p>
      </Dialogo>,
    );
    expect(h).toMatch(/^<dialog /);
    expect(h).not.toMatch(/ open/);
    const id = h.match(/aria-labelledby="([^"]+)"/)![1];
    expect(h).toContain(`<h2 id="${id}"`);
  });
  it('ancho 520 suma su clase; sin ancho, solo pv-dialogo', () => {
    const con = html(
      <Dialogo abierto={false} titulo="Subir imagen" onCerrar={nada} ancho={520}>
        <p>x</p>
      </Dialogo>,
    );
    expect(con).toContain('class="pv-dialogo pv-dialogo--520"');
    expect(html(<Dialogo abierto={false} titulo="x" onCerrar={nada}><p>x</p></Dialogo>)).toContain('class="pv-dialogo"');
  });
});

describe('CampoImagen (plan 3)', () => {
  const base = { id: 'logo', etiqueta: 'Logo blanco (PNG o SVG)', textoVacio: 'logo blanco', alt: 'Escudo', onAlt: nada, onCambiar: nada };
  it('ocupado muestra «Subiendo…» en lugar de los enlaces', () => {
    const h = html(<CampoImagen {...base} ocupado onElegir={nada} />);
    expect(h).toContain('Subiendo…');
    expect(h).toContain('role="status"');
    expect(h).not.toContain('Cambiar');
  });
  it('con error lleva un role=alert con el texto', () => {
    const h = html(<CampoImagen {...base} error="X" />);
    expect(h).toContain('role="alert"');
    expect(h).toContain('id="logo-error"');
    expect(h).toContain('>X<');
  });
});

describe('ListaTipografias como desplegable (mejora 7)', () => {
  const opciones = [
    { valor: 'montserrat', texto: 'Montserrat (la de hoy)' },
    { valor: 'cinzel', texto: 'Cinzel (solemne)' },
    { valor: 'lora', texto: 'Lora (clásica)' },
  ];
  const familias = { montserrat: 'Montserrat', cinzel: 'Cinzel', lora: 'Lora' };
  const cerrada = (nombre: string, valor: string) =>
    html(<ListaTipografias etiqueta="Letra del título" nombre={nombre} opciones={opciones} familias={familias} valor={valor} onCambiar={nada} />);
  const abierta = html(
    <VistaListaTipografias etiqueta="Letra del título" nombre="pv-t" opciones={opciones} familias={familias} valor="cinzel" abierta activa={2} onBoton={nada} onElegir={nada} onTecla={nada} onSalir={nada} />,
  );
  const ids = (h: string) => [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);

  it('cerrada: un combobox con la etiqueta y la elegida en su letra, sin lista ni radios', () => {
    const h = cerrada('pv-t', 'cinzel');
    const boton = h.match(/<button[^>]*>/)?.[0] ?? '';
    expect(boton).toContain('role="combobox"');
    expect(boton).toContain('type="button"');
    expect(boton).toContain('aria-haspopup="listbox"');
    expect(boton).toContain('aria-expanded="false"');
    expect(boton).toContain('aria-labelledby="pv-t-etiqueta"');
    expect(boton).toContain('font-family:Cinzel');
    expect(boton).not.toContain('aria-activedescendant');
    expect(h).toMatch(/id="pv-t-etiqueta"[^>]*>Letra del título</);
    expect(h).toContain('>Cinzel (solemne)<');
    expect(h).not.toContain('role="listbox"');
    expect(h).not.toContain('type="radio"');
  });
  it('abierta: la lista con cada letra en sí misma, la elegida marcada y la activa señalada', () => {
    expect(abierta).toContain('aria-expanded="true"');
    expect(abierta).toContain('aria-controls="pv-t-lista"');
    expect(abierta).toContain('aria-activedescendant="pv-t-op-2"');
    expect(abierta).toMatch(/<ul[^>]*role="listbox"[^>]*aria-labelledby="pv-t-etiqueta"/);
    const ops = abierta.match(/<li[\s\S]*?<\/li>/g) ?? [];
    expect(ops).toHaveLength(3);
    expect(ops.map((o) => o.includes('aria-selected="true"'))).toEqual([false, true, false]);
    expect(ops.map((o) => o.includes('✓'))).toEqual([false, true, false]);
    expect(ops.map((o) => /font-family:(\w+)/.exec(o)?.[1])).toEqual(['Montserrat', 'Cinzel', 'Lora']);
  });
  it('con un valor que ya no está, muestra la primera y no marca ninguna', () => {
    expect(cerrada('pv-t', 'inexistente')).toContain('>Montserrat (la de hoy)<');
  });
  it('dos listas en la misma página no comparten ids', () => {
    const a = ids(cerrada('a', 'cinzel'));
    const b = ids(cerrada('b', 'cinzel'));
    expect(a.length).toBeGreaterThan(1);
    expect(a.filter((x) => b.includes(x))).toEqual([]);
  });
  it('el botón no deja que el navegador lo reabra: Espacio al soltarse (Firefox) ni el foco al apretar (Safari)', () => {
    // La vista no usa hooks: se llama como función para mirar los manejadores del botón.
    const vista = VistaListaTipografias({ etiqueta: 'x', nombre: 'n', opciones, familias, valor: 'lora', abierta: false, activa: 0, onBoton: nada, onElegir: nada, onTecla: nada, onSalir: nada });
    type Nodo = { type?: unknown; props?: Record<string, unknown> & { children?: unknown } };
    const buscar = (n: unknown): Nodo | undefined =>
      Array.isArray(n) ? n.map(buscar).find(Boolean) : (n as Nodo)?.type === 'button' ? (n as Nodo) : (n as Nodo)?.props ? buscar((n as Nodo).props!.children) : undefined;
    const props = buscar(vista)!.props as Record<string, (e: unknown) => void>;
    const frena = (manejador: string, e: object) => {
      let frenado = false;
      props[manejador]?.({ ...e, preventDefault: () => (frenado = true) });
      return frenado;
    };
    expect(frena('onKeyUp', { key: ' ' })).toBe(true);
    expect(frena('onKeyUp', { key: 'Tab' })).toBe(false);
    expect(frena('onMouseDown', {})).toBe(true);
  });
  it('teclado con la lista cerrada: flechas, Enter y Espacio la abren', () => {
    for (const t of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) expect(teclaListaTipografias(t, false, 0, 3), t).toEqual({ abrir: true });
    for (const t of ['a', 'Tab', 'Escape', 'Home']) expect(teclaListaTipografias(t, false, 0, 3), t).toBeNull();
  });
  it('teclado con la lista abierta', () => {
    expect(teclaListaTipografias('ArrowDown', true, 0, 3)).toEqual({ activa: 1 });
    expect(teclaListaTipografias('ArrowDown', true, 2, 3)).toEqual({ activa: 2 });
    expect(teclaListaTipografias('ArrowUp', true, 2, 3)).toEqual({ activa: 1 });
    expect(teclaListaTipografias('ArrowUp', true, 0, 3)).toEqual({ activa: 0 });
    expect(teclaListaTipografias('End', true, 0, 3)).toEqual({ activa: 2 });
    expect(teclaListaTipografias('Home', true, 2, 3)).toEqual({ activa: 0 });
    for (const t of ['Enter', ' ']) expect(teclaListaTipografias(t, true, 1, 3)).toEqual({ elegir: 1, cerrar: true, foco: 'boton' });
    expect(teclaListaTipografias('Escape', true, 1, 3)).toEqual({ cerrar: true, foco: 'boton' });
    expect(teclaListaTipografias('Tab', true, 1, 3)).toEqual({ cerrar: true });
    expect(teclaListaTipografias('a', true, 1, 3)).toBeNull();
  });
});

describe('DeslizadoresFoto (pantallas más opciones)', () => {
  const h = html(<DeslizadoresFoto titulo="Mover la foto" valores={{ x: 30, y: 50, zoom: 150 }} onCambiar={nada} onVolver={nada} />);
  it('un fieldset con su leyenda, tres rangos con sus límites y etiquetas visibles, y el botón', () => {
    expect(h).toContain('Mover la foto</legend>');
    expect((h.match(/type="range"/g) ?? []).length).toBe(3);
    for (const e of ['Hacia los lados', 'Arriba / abajo', 'Acercar']) expect(h).toContain(`${e}</label>`);
    expect(h).toMatch(/min="0" max="100"[^>]*value="30"/);
    expect(h).toMatch(/min="0" max="100"[^>]*value="50"/);
    expect(h).toMatch(/min="100" max="200"[^>]*value="150"/);
    expect(h).toContain('Volver a como venía</button>');
  });
  it('aria-valuetext en palabras', () => {
    expect(h).toContain('aria-valuetext="Más a la izquierda (30 %)"');
    expect(h).toContain('aria-valuetext="Al medio"');
    expect(h).toContain('aria-valuetext="Más cerca (150 %)"');
    expect(textoDeslizador('x', 50)).toBe('Al centro');
    expect(textoDeslizador('x', 80)).toBe('Más a la derecha (80 %)');
    expect(textoDeslizador('y', 20)).toBe('Más arriba (20 %)');
    expect(textoDeslizador('y', 90)).toBe('Más abajo (90 %)');
    expect(textoDeslizador('zoom', 100)).toBe('Sin acercar');
  });
});

describe('Segmentado y CampoColorParroquia deshabilitados (Minimal)', () => {
  it('Segmentado con deshabilitado: botones disabled y la nota visible', () => {
    const h = html(
      <Segmentado etiqueta="Esquinas" opciones={[{ valor: 'rectas', texto: 'Rectas' }]} valor="rectas" onCambiar={nada} deshabilitado nota="El diseño Minimal no tiene caja" />,
    );
    expect(h).toContain('disabled=""');
    expect(h).toContain('El diseño Minimal no tiene caja');
    const sin = html(<Segmentado etiqueta="Esquinas" opciones={[{ valor: 'rectas', texto: 'Rectas' }]} valor="rectas" onCambiar={nada} />);
    expect(sin).not.toContain('disabled');
  });
  it('CampoColorParroquia con deshabilitado: el select queda disabled', () => {
    const h = html(
      <CampoColorParroquia id="rotulos-lado" etiqueta="Fondo del rótulo" opciones={[{ valor: '', texto: 'Como viene', hex: null }]} valor="" onCambiar={nada} deshabilitado />,
    );
    expect(h).toMatch(/<select[^>]*disabled=""/);
  });
});

describe('CampoTextoDePantalla (Comunión, 2026-11-27)', () => {
  const [, titulo, oracion] = vistaEditor('comunion')!.textos;
  it('la oración es un <textarea> de hasta 600, con su ayuda', () => {
    const h = html(<CampoTextoDePantalla campo={oracion} valor={'Creo, Jesús mío,\nAmén.'} onCambiar={nada} />);
    expect(h).toContain('<textarea');
    expect(h).toContain('maxLength="600"');
    expect(h).toContain('Oración');
    expect(h).toContain('Enter hace un salto de línea.');
    expect(h).toContain('aria-describedby="pantalla-comunion_oracion-ayuda"');
    expect(h).not.toContain('<input');
  });
  it('el título sigue siendo un <input> de hasta 200', () => {
    const h = html(<CampoTextoDePantalla campo={titulo} valor="Comunión espiritual" onCambiar={nada} />);
    expect(h).toContain('<input');
    expect(h).toContain('maxLength="200"');
    expect(h).not.toContain('<textarea');
  });
});

describe('GrupoTitulos (W-titulos)', () => {
  it('una fila por título con su tirador y su lápiz, la ayuda y el conteo fuera del h2', () => {
    const h = html(<GrupoTitulos titulos={['1ª Semana de Adviento', 'Fiesta']} onCambiar={nada} />);
    expect(h).toContain('>1ª Semana de Adviento</span>');
    expect(h).toContain('aria-label="Mover Fiesta: usa las flechas arriba y abajo"');
    expect(h).toContain('aria-label="Editar 1ª Semana de Adviento"');
    expect(h).toContain(AYUDA_TITULOS_CAMARA);
    expect(h).toContain('Nuevo título');
    expect(h).toMatch(/<h2 id="pv-titulos-camara-titulo"[^>]*>Títulos<\/h2><span class="pv-conteo">2 de 12<span class="pv-solo-lectores"> títulos<\/span><\/span>/);
    expect(h).not.toContain('<input');
  });
  it('la fila abierta: campo de hasta 40, subir, bajar y quitar', () => {
    const h = html(<GrupoTitulos titulos={['Uno', 'Dos']} onCambiar={nada} abiertoInicial={0} />);
    expect(h).toContain('aria-label="Título 1"');
    expect(h).toContain(`maxLength="${MAX_TITULO_CAMARA}"`);
    expect(MAX_TITULO_CAMARA).toBe(40);
    expect(h).toContain('value="Uno"');
    expect(h).toMatch(/aria-label="Subir el título 1"[^>]*disabled/);
    expect(h).not.toMatch(/aria-label="Bajar el título 1"[^>]*disabled/);
    expect(h).toContain('aria-label="Quitar el título 1"');
  });
  it('con 12 no deja agregar', () => {
    const boton = (n: number) => {
      const h = html(<GrupoTitulos titulos={Array(n).fill('x')} onCambiar={nada} />);
      const fin = h.indexOf('Nuevo título');
      return h.slice(h.lastIndexOf('<button', fin), fin);
    };
    expect(boton(12)).toContain('disabled');
    expect(boton(11)).not.toContain('disabled');
  });
  it('vacía, explica qué pasa', () => {
    expect(html(<GrupoTitulos titulos={[]} onCambiar={nada} />)).toContain(
      'Todavía no hay títulos. Si no agregas ninguno, la barra muestra el del tipo de transmisión.',
    );
  });
  it('moverTitulo cambia de lugar sin tocar la lista original', () => {
    const l = Object.freeze(['a', 'b', 'c']) as string[];
    expect(moverTitulo(l, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moverTitulo(l, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moverTitulo(l, 0, 3)).toBe(l);
    expect(moverTitulo(l, 1, 1)).toBe(l);
  });
});

describe('CampoCargos (W-rotulos)', () => {
  it('cada cargo es una ficha que se puede quitar, y «Agregar cargo»', () => {
    const h = html(<CampoCargos cargos={['Celebrante', 'Diácono']} onCambiar={nada} />);
    expect(h).toContain('aria-label="Cargos sugeridos"');
    for (const c of ['Celebrante', 'Diácono']) expect(h).toContain(`aria-label="Quitar ${c}"`);
    expect(h).toContain('Agregar cargo');
    expect(h).not.toContain(SIN_CARGOS);
  });
  it('sin cargos dice qué sugiere el panel', () => {
    expect(html(<CampoCargos cargos={[]} onCambiar={nada} />)).toContain(SIN_CARGOS);
  });
});

describe('OpcionesTransicion y PasosObs (mejora 6)', () => {
  const pulsado = (h: string, texto: string) => {
    const fin = h.indexOf('>' + texto + '<');
    return h.slice(h.lastIndexOf('<button', fin), fin).includes('aria-pressed="true"');
  };
  it('el grupo Duración de 1 a 5 s, y 2 s marcada por defecto', () => {
    const h = html(<OpcionesTransicion borrador={{}} onCambiar={nada} />);
    expect(h).toContain('Duración');
    for (const t of ['1 s', '2 s', '3 s', '4 s', '5 s']) expect(h).toContain('>' + t + '<');
    expect(pulsado(h, '2 s')).toBe(true);
    expect(pulsado(h, '3 s')).toBe(false);
    expect(pulsado(h, 'Con el isotipo')).toBe(true);
  });
  it('la elección guardada queda marcada', () => {
    const h = html(<OpcionesTransicion borrador={{ patrono: { imagen: { src: 'medios/p.png' } }, transicion: { version: 'patrono', duracion: 3 } }} onCambiar={nada} />);
    expect(pulsado(h, '3 s')).toBe(true);
    expect(pulsado(h, 'Con el patrono')).toBe(true);
  });
  it('sin imagen del patrono, esa versión está deshabilitada con la nota', () => {
    const h = html(<OpcionesTransicion borrador={{}} onCambiar={nada} />);
    const fin = h.indexOf('>Con el patrono<');
    expect(h.slice(h.lastIndexOf('<button', fin), fin)).toContain('disabled');
    expect(h).toContain('Sube la imagen del patrono en Patrono y fiesta para usar esta versión.');
  });
  it('mientras se arma el video, versión y duración no se pueden cambiar', () => {
    const h = html(<OpcionesTransicion borrador={{ patrono: { imagen: { src: 'medios/p.png' } } }} onCambiar={nada} deshabilitado />);
    for (const t of ['Con el isotipo', 'Con el patrono', '1 s', '2 s', '3 s']) {
      const fin = h.indexOf('>' + t + '<');
      expect(h.slice(h.lastIndexOf('<button', fin), fin), t).toContain('disabled');
    }
    const libre = html(<OpcionesTransicion borrador={{ patrono: { imagen: { src: 'medios/p.png' } } }} onCambiar={nada} />);
    const fin = libre.indexOf('>3 s<');
    expect(libre.slice(libre.lastIndexOf('<button', fin), fin)).not.toContain('disabled');
  });
  it('el paso de OBS dice la mitad de la duración', () => {
    expect(html(<PasosObs duracion={3} />)).toContain('Elige el archivo descargado y pon <b>Punto de transición</b> en 1500 ms.');
    expect(html(<PasosObs duracion={1} />)).toContain('</b> en 500 ms.');
    expect(html(<PasosObs duracion={2} />)).toContain('</b> en 1000 ms.');
    expect(html(<PasosObs duracion={2} />).match(/<li>/g)).toHaveLength(4);
  });
});
