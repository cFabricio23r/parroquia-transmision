// Tokens, fuentes y modos de la página de inicio (app/estilos/sitio.css). Valores de la maqueta L-landing.
import { existsSync, readFileSync } from 'node:fs';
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
  it('define los tokens del modo oscuro en el bloque base de .sitio', () => {
    const base = css.slice(css.indexOf('\n.sitio {'), css.indexOf('@media (prefers-color-scheme: light)'));
    expect(base.length).toBeGreaterThan(200);
    for (const [n, v] of OSCURO) expect(new RegExp(`${escapar(n)}:\\s*${escapar(v)}\\s*;`, 'i').test(base), `${n}: ${v}`).toBe(true);
  });
  it('define los tokens del modo claro', () => {
    for (const [n, v] of CLARO) expect(tiene(n, v), `${n}: ${v}`).toBe(true);
  });
  it('define el modo claro para el sistema y para data-st-tema', () => {
    expect(css).toMatch(/@media\s*\(prefers-color-scheme:\s*light\)/);
    expect(css).toContain('html[data-st-tema="claro"] .sitio');
    expect(css).toContain('html[data-st-tema="oscuro"] .sitio');
  });
  it('sirve las seis fuentes desde /sitio/fuentes, todas existen y ninguna viene de otro sitio', () => {
    const urls = [...css.matchAll(/url\('\/sitio\/fuentes\/([a-z0-9-]+\.woff2)'\)/g)].map((m) => m[1]);
    expect(urls).toHaveLength(6);
    for (const u of urls) expect(existsSync(resolve(__dirname, '..', '..', 'estaticos', 'sitio', 'fuentes', u)), u).toBe(true);
    expect(css).not.toMatch(/https?:\/\//);
  });
  it('no toca las variables del editor', () => {
    expect(css).not.toContain('--pv-');
  });
  it('respeta prefers-reduced-motion, también en el desplazamiento suave', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{ html:has\(\.sitio\) \{ scroll-behavior: smooth; \} \}/);
    expect(css.match(/scroll-behavior:\s*smooth/g)).toHaveLength(1);
  });
  it('todo selector vive bajo .sitio: nada de aquí puede tocar el editor', () => {
    const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const selectores = [...sinComentarios.matchAll(/(?:^|[{}])\s*([^{}@]+?)\s*\{/g)].map((m) => m[1].trim()).filter((s) => !/^(from|to|\d+%)/.test(s));
    expect(selectores.length).toBeGreaterThan(150);
    for (const grupo of selectores) {
      for (const s of grupo.split(',').map((x) => x.trim())) {
        expect(/^\.sitio\b|^html(\[[^\]]+\]|:not\(\[data-st-tema\]\))?(:has\(\.sitio\)| \.sitio)/.test(s), s).toBe(true);
      }
    }
  });
});
