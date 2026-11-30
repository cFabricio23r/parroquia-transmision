// Tokens, fuentes y modos de la página de inicio (app/estilos/sitio.css). Valores de la maqueta L-landing.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '..', '..', 'app', 'estilos', 'sitio.css'), 'utf8');
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tiene = (nombre: string, valor: string) => new RegExp(`${escapar(nombre)}:\\s*${escapar(valor)}\\s*;`, 'i').test(css);

const OSCURO: [string, string][] = [
  ['--st-fondo', '#061224'],
  ['--st-superficie', '#0C1B33'],
  ['--st-superficie-2', '#122543'],
  ['--st-linea', '#1C3155'],
  ['--st-linea-2', '#4A6796'],
  ['--st-tinta', '#F1F6FB'],
  ['--st-primario', '#61C2E6'],
  ['--st-vivo', '#FF5449'],
];
const CLARO: [string, string][] = [
  ['--st-fondo', '#F4FBFF'],
  ['--st-primario', '#0B4EA2'],
];

describe('sitio.css', () => {
  it('define los tokens del modo oscuro en .sitio', () => {
    for (const [n, v] of OSCURO) expect(tiene(n, v), `${n}: ${v}`).toBe(true);
  });
  it('define los tokens del modo claro', () => {
    for (const [n, v] of CLARO) expect(tiene(n, v), `${n}: ${v}`).toBe(true);
  });
  it('define el modo claro para el sistema y para data-st-tema', () => {
    expect(css).toMatch(/@media\s*\(prefers-color-scheme:\s*light\)/);
    expect(css).toContain('html[data-st-tema="claro"] .sitio');
    expect(css).toContain('html[data-st-tema="oscuro"] .sitio');
  });
  it('sirve las siete fuentes desde /sitio/fuentes y ninguna desde otro sitio', () => {
    expect((css.match(/url\('\/sitio\/fuentes\/[a-z0-9-]+\.woff2'\)/g) ?? []).length).toBe(7);
    expect(css).not.toMatch(/https?:\/\//);
  });
  it('no toca las variables del editor', () => {
    expect(css).not.toContain('--pv-');
  });
  it('respeta prefers-reduced-motion', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });
});
