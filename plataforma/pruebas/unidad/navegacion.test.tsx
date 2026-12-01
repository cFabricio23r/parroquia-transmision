// Menú lateral, pestañas, interruptor y segmentado (plan 2, tarea 6).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Interruptor } from '../../app/componentes/Interruptor';
import { MenuLateral } from '../../app/componentes/MenuLateral';
import { Pestanas } from '../../app/componentes/Pestanas';
import { Segmentado } from '../../app/componentes/Segmentado';

const html = (e: ReactElement) => renderToStaticMarkup(e);
const nada = () => {};

describe('MenuLateral', () => {
  it('ítem actual, ítem sin estado y pie', () => {
    const h = html(
      <MenuLateral
        items={[
          { href: '/a', texto: 'Resumen', estado: 'listo' },
          { href: '/b', texto: 'Identidad', estado: 'listo', actual: true },
          { href: '/c', texto: 'Publicar' },
        ]}
        pie="Todo se guarda solo como borrador."
      />,
    );
    expect(h).toContain('aria-label="Secciones del editor"');
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);
    expect(h).toMatch(/aria-current="page"[^>]*><span class="pv-menu-item-texto">Identidad/);
    const publicar = h.slice(h.indexOf('>Publicar'));
    expect(publicar.slice(0, publicar.indexOf('</a>'))).not.toContain('pv-punto');
    // «Sin errores» no lleva punto: solo lo que pide algo.
    expect(h).not.toContain('pv-punto ');
    expect(h).toContain('Todo se guarda solo como borrador.');
    expect(h).toContain('pv-menu-pie');
    // Sin grupos ni crédito (administración, muestrario): el menú plano de siempre.
    expect(h).not.toContain('pv-menu-grupo');
    expect(h).not.toContain('Hecho por');
  });
  it('con grupos: el título de cada grupo, no interactivo, y sus ítems en orden', () => {
    const h = html(
      <MenuLateral
        items={[
          { href: '/r', texto: 'Resumen', estado: 'listo' },
          { href: '/i', texto: 'Identidad', estado: 'listo', actual: true, grupo: 'Parroquia' },
          { href: '/p', texto: 'Patrono y fiesta', estado: 'falta', grupo: 'Parroquia' },
          { href: '/pa', texto: 'Pantallas', estado: 'listo', grupo: 'En pantalla' },
          { href: '/s', texto: 'Semana', grupo: 'Cada semana' },
        ]}
      />,
    );
    const titulos = [...h.matchAll(/<span class="pv-menu-grupo" id="([^"]+)">([^<]+)<\/span>/g)];
    expect(titulos.map((m) => m[2])).toEqual(['Parroquia', 'En pantalla', 'Cada semana']);
    // Cada grupo se anuncia con su título, y el título no es un enlace ni un botón.
    for (const m of titulos) expect(h).toContain(`role="group" aria-labelledby="${m[1]}"`);
    expect(new Set(titulos.map((m) => m[1])).size).toBe(3);
    expect(h).not.toMatch(/<(a|button)[^>]*pv-menu-grupo/);
    const orden = ['>Resumen', '>Parroquia<', '>Identidad', '>Patrono y fiesta', '>En pantalla<', '>Pantallas', '>Cada semana<', '>Semana'].map((t) =>
      h.indexOf(t),
    );
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    // Resumen queda fuera de los grupos.
    expect(h.indexOf('>Resumen')).toBeLessThan(h.indexOf('role="group"'));
    // Los puntos y la página actual, como siempre.
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);
    expect(h).toMatch(/aria-current="page"[^>]*><span class="pv-menu-item-texto">Identidad/);
    expect((h.match(/pv-punto /g) ?? []).length).toBe(1);
    expect(h).toContain('pv-punto--falta');
    expect((h.match(/class="pv-menu-item"/g) ?? []).length).toBe(5);
  });
  it('al pie: la nota y, debajo, el crédito con el isotipo', () => {
    const h = html(<MenuLateral items={[{ href: '/a', texto: 'Resumen' }]} pie="Todo se guarda solo como borrador." credito />);
    const pie = h.slice(h.indexOf('pv-menu-pie'));
    expect(pie).toContain('Todo se guarda solo como borrador.');
    expect(pie).toContain('aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"');
    expect(pie.indexOf('Todo se guarda solo')).toBeLessThan(pie.indexOf('Hecho por'));
    expect(pie).toContain('pv-credito');
  });
});

describe('Pestanas', () => {
  it('etiqueta por defecto y un solo aria-current', () => {
    const h = html(
      <Pestanas
        items={[
          { href: '/editor/admin', texto: 'Parroquias', actual: true },
          { href: '/editor/admin/coordinadores', texto: 'Coordinadores' },
          { href: '/editor/admin/registro', texto: 'Registro' },
        ]}
      />,
    );
    expect(h).toContain('aria-label="Secciones"');
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);
  });
});

describe('Interruptor', () => {
  it('role=switch con su estado y etiqueta', () => {
    const h = html(<Interruptor etiqueta="Logo" activo={false} onCambiar={nada} />);
    expect(h).toContain('role="switch"');
    expect(h).toContain('aria-checked="false"');
    expect(h).toContain('aria-label="Logo"');
    expect(h).toContain('type="button"');
    expect(html(<Interruptor etiqueta="Logo" activo onCambiar={nada} />)).toContain('aria-checked="true"');
  });
});

describe('Segmentado', () => {
  it('un solo botón presionado y el grupo apunta a su etiqueta', () => {
    const h = html(
      <Segmentado
        etiqueta="Fondo"
        opciones={[
          { valor: 'colores', texto: 'Colores de la parroquia' },
          { valor: 'foto', texto: 'Foto de la galería' },
          { valor: 'liso', texto: 'Color liso' },
        ]}
        valor="foto"
        onCambiar={nada}
      />,
    );
    expect((h.match(/aria-pressed="true"/g) ?? []).length).toBe(1);
    expect((h.match(/aria-pressed="false"/g) ?? []).length).toBe(2);
    const id = h.match(/aria-labelledby="([^"]+)"/)![1];
    expect(h).toContain(`id="${id}"`);
    expect(h).toContain('role="group"');
  });
});
