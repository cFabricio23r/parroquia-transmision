// Pruebas de navegador del marco del editor (plan 3, Tarea 8): encabezado con el chip del borrador,
// menú con estados, páginas provisionales, parroquia ajena y celular. Contra `next dev` + Supabase local.
import { chromium } from 'playwright';
import {
  BASE,
  camposSinEtiqueta,
  CONFIG_BASE,
  entrar,
  fallar,
  igual,
  limpiar,
  prepararParroquia,
  revisar,
  terminar,
  VIEWPORT,
} from './lib/editor.mjs';
import { CLARO, OSCURO } from './lib/tokens.mjs';

// Rediseño (2026-11-30): «Resumen» suelto y tres grupos con título. «Publicar» ya no es un ítem del menú:
// es el botón «Revisar y publicar» de la barra.
const SECCIONES = [
  'Resumen',
  'Identidad',
  'Patrono y fiesta',
  'Horarios y redes',
  'Avisos fijos',
  'Pantallas',
  'Rótulos y estilo',
  'Títulos en cámara',
  'Transición',
  'Tipos de transmisión',
  'Galería',
  'Semana',
  'App y transmisión',
];
const GRUPOS = {
  Parroquia: ['Identidad', 'Patrono y fiesta', 'Horarios y redes', 'Avisos fijos'],
  'En pantalla': ['Pantallas', 'Rótulos y estilo', 'Títulos en cámara', 'Transición', 'Tipos de transmisión', 'Galería'],
  'Cada semana': ['Semana', 'App y transmisión'],
};
/** Espera a que terminen las transiciones de color (160 ms) después de cambiar de modo. */
const TRANSICION = 400;
/** La página de verdad, ya sin la pantalla de carga (app/editor/p/loading.tsx). */
const lista = async (pagina) => {
  await pagina.locator('main#pv-contenido h1').first().waitFor();
  await pagina.waitForLoadState('networkidle');
};
const chip = (pagina) => pagina.locator('.pv-chip-borrador').innerText();

const navegador = await chromium.launch();
try {
  console.log('Entrar y ver el marco');
  const minimo = { nombre: 'Parroquia mínima', lugar: 'Lugar' };
  const P = await prepararParroquia({ config: minimo });
  const contexto = await navegador.newContext({ viewport: VIEWPORT });
  const pagina = await contexto.newPage();
  const erroresJs = [];
  pagina.on('pageerror', (e) => erroresJs.push(e.message));
  await entrar(pagina, P.correo);
  await pagina.waitForURL(`${BASE}/editor/p/${P.slug}`);
  await lista(pagina);
  revisar(await pagina.locator('header').getByText('Parroquia mínima').isVisible(), 'el encabezado dice el nombre de la parroquia');
  revisar(await pagina.getByRole('link', { name: 'Mi cuenta: María López · Coordinador' }).isVisible(), 'el avatar dice «María López · Coordinador» a los lectores');
  igual(await chip(pagina), 'Sin publicar todavía', 'sin versiones, el chip dice «Sin publicar todavía»');

  console.log('Menú');
  const menu = pagina.locator('nav[aria-label="Secciones del editor"]');
  const enlaces = menu.getByRole('link');
  igual(await enlaces.count(), 13, 'el menú tiene 13 enlaces');
  const textos = await enlaces.evaluateAll((l) => l.map((a) => a.querySelector('.pv-menu-item-texto')?.textContent?.trim()));
  igual(JSON.stringify(textos), JSON.stringify(SECCIONES), 'los enlaces están en el orden del diseño');
  // Los tres grupos: cada uno con su título (un texto, no un enlace) y sus secciones en orden.
  const grupos = await menu.getByRole('group').evaluateAll((gs) =>
    gs.map((g) => ({
      nombre: document.getElementById(g.getAttribute('aria-labelledby'))?.textContent?.trim(),
      tituloEsEnlace: Boolean(document.getElementById(g.getAttribute('aria-labelledby'))?.closest('a')),
      items: [...g.querySelectorAll('a')].map((a) => a.querySelector('.pv-menu-item-texto')?.textContent?.trim()),
    })),
  );
  igual(JSON.stringify(Object.fromEntries(grupos.map((g) => [g.nombre, g.items]))), JSON.stringify(GRUPOS), 'tres grupos con sus secciones');
  revisar(grupos.every((g) => !g.tituloEsEnlace), 'los títulos de grupo no son enlaces');
  igual(await menu.locator('.pv-menu-grupo').first().evaluate((e) => getComputedStyle(e).fontSize), '11px', 'títulos de grupo en 11 px');
  igual(await menu.getByRole('link', { name: /^Resumen/ }).getAttribute('aria-current'), 'page', '«Resumen» es la página actual');
  const estados = await enlaces.evaluateAll((l) => l.map((a) => a.querySelector('.pv-solo-lectores')?.textContent ?? null));
  const de = (nombre) => estados[SECCIONES.indexOf(nombre)];
  const conPunto = estados.filter((_, i) => !['Semana', 'App y transmisión'].includes(SECCIONES[i]));
  revisar(conPunto.every((e) => ['Sin errores', 'Revisar', 'Falta algo', 'Opcional'].includes(e)), 'cada ítem salvo Semana y App tiene su estado para lectores');
  igual(de('Transición'), 'Sin errores', '«Transición» tiene punto (edita el borrador, mejora 6)');
  igual(de('Semana'), null, '«Semana» no tiene punto');
  igual(de('App y transmisión'), null, '«App y transmisión» no tiene punto');
  igual(de('Identidad'), 'Falta algo', 'con el borrador mínimo, «Identidad» dice «Falta algo»');
  igual(de('Avisos fijos'), 'Opcional', '«Avisos fijos» dice «Opcional»');
  // «Publicar» salió del menú: está en la barra, como botón, y lleva a la misma página de siempre.
  igual(await menu.getByRole('link', { name: /Publicar/ }).count(), 0, '«Publicar» no es un ítem del menú');
  const revisarYPublicar = pagina.locator('header').getByRole('link', { name: 'Revisar y publicar' });
  revisar(await revisarYPublicar.isVisible(), 'la barra tiene «Revisar y publicar»');
  igual(await revisarYPublicar.getAttribute('href'), `/editor/p/${P.slug}/publicar`, 'que lleva a Publicar');
  igual(await revisarYPublicar.getAttribute('aria-current'), null, 'fuera de Publicar no es la página actual');
  igual(await revisarYPublicar.evaluate((e) => getComputedStyle(e).backgroundColor), CLARO.primario, 'es el botón primario');
  revisar(await pagina.locator('header [role="status"].pv-guardado').isVisible(), 'la barra dice el estado del guardado');
  revisar(await pagina.locator('header').getByRole('button', { name: 'Cambiar entre modo claro y oscuro' }).isVisible(), 'y tiene el botón de modo');
  revisar(
    await menu.getByText('Todo queda como borrador hasta que publicas.').isVisible(),
    'la nota del pie está en el menú',
  );
  revisar(await menu.getByRole('img', { name: 'Hecho por Comunicaciones Parroquia Ciudad Arce' }).isVisible(), 'y debajo, el crédito');
  {
    // El ítem actual: superficie-2 y el texto fuerte, en los dos modos.
    const actual = menu.locator('a[aria-current="page"]');
    const colores = () => actual.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
    igual(JSON.stringify(await colores()), JSON.stringify([CLARO.superficie2, CLARO.texto]), 'el ítem actual con los colores claros');
    await pagina.emulateMedia({ colorScheme: 'dark' });
    await pagina.waitForTimeout(TRANSICION); // los colores cambian con una transición de 160 ms
    igual(JSON.stringify(await colores()), JSON.stringify([OSCURO.superficie2, OSCURO.texto]), 'oscuro: el ítem actual');
    igual(await pagina.locator('header.pv-encabezado').evaluate((e) => getComputedStyle(e).backgroundColor), OSCURO.fondo, 'oscuro: la barra');
    igual(await revisarYPublicar.evaluate((e) => getComputedStyle(e).backgroundColor), OSCURO.primario, 'oscuro: «Revisar y publicar»');
    igual(await pagina.locator('.pv-chip-borrador').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)', 'oscuro: el chip del borrador, sin fondo');
    await pagina.emulateMedia({ colorScheme: 'light' });
    await pagina.waitForTimeout(TRANSICION);
    igual(await pagina.locator('.pv-chip-borrador').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)', 'claro: el chip del borrador, sin fondo');
  }
  await menu.getByRole('link', { name: /^Galería/ }).click();
  await pagina.waitForURL(`${BASE}/editor/p/${P.slug}/galeria`);
  await lista(pagina);
  igual(await menu.getByRole('link', { name: /^Galería/ }).getAttribute('aria-current'), 'page', '«Galería» pasa a ser la actual');

  console.log('Pantallas (plan 4: ya no es provisional)');
  await pagina.goto(`${BASE}/editor/p/${P.slug}/pantallas`);
  await lista(pagina);
  revisar(await pagina.getByRole('heading', { level: 1, name: 'Pantallas', exact: true }).isVisible(), '«Pantallas» tiene su página');
  {
    // «Saltar al contenido»: al abrir una página del editor es lo primero que recibe el foco, y lleva al <main>.
    await pagina.keyboard.press('Tab');
    igual(await pagina.evaluate(() => document.activeElement?.textContent?.trim()), 'Saltar al contenido', 'el primer Tab va a «Saltar al contenido»');
    await pagina.keyboard.press('Enter');
    igual(await pagina.evaluate(() => document.activeElement?.tagName), 'MAIN', 'y Enter lleva el foco al contenido');
    igual(await pagina.evaluate(() => document.activeElement?.id), 'pv-contenido', 'que es el <main> del editor');
  }
  igual((await camposSinEtiqueta(pagina)).length, 0, 'todo campo tiene etiqueta');

  console.log('Chip con versiones');
  const V3igual = await prepararParroquia({ config: CONFIG_BASE, versiones: [{ numero: 3, config: CONFIG_BASE }] });
  const p2 = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(p2, V3igual.correo);
  await p2.goto(`${BASE}/editor/p/${V3igual.slug}`);
  await lista(p2);
  igual(await chip(p2), 'Todo publicado · versión 3', 'con la versión 3 igual al borrador: «Todo publicado · versión 3»');
  const V3distinta = await prepararParroquia({
    config: { ...CONFIG_BASE, avisos: [{ texto: 'Colecta' }] },
    versiones: [{ numero: 3, config: { ...CONFIG_BASE, lugar: 'Otro lugar' } }],
  });
  const p3 = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(p3, V3distinta.correo);
  await p3.goto(`${BASE}/editor/p/${V3distinta.slug}`);
  await lista(p3);
  igual(await chip(p3), '2 cambios sin publicar', 'con lugar y avisos distintos: «2 cambios sin publicar»');

  console.log('Parroquia ajena');
  await pagina.goto(`${BASE}/editor/p/${V3igual.slug}`);
  await lista(pagina);
  revisar(await pagina.getByText('No encontramos esa parroquia').isVisible(), 'una parroquia de otro coordinador muestra «No encontramos esa parroquia»');

  console.log('Celular');
  await pagina.setViewportSize({ width: 700, height: 900 });
  await pagina.goto(`${BASE}/editor/p/${P.slug}`);
  await lista(pagina);
  revisar(await pagina.getByText(/El editor está pensado para una computadora/).isVisible(), 'a 700 px se ve la caja de información');
  // El aviso no bloquea: el menú sigue ahí (en una tira que se desliza) y cada ítem mide 44 px de alto.
  const altos = await pagina.locator('nav[aria-label="Secciones del editor"] a').evaluateAll((l) => l.map((a) => a.getBoundingClientRect().height));
  igual(altos.length, 13, 'a 700 px el menú sigue con sus 13 enlaces');
  revisar(altos.every((h) => h >= 44), `cada ítem del menú mide 44 px o más (el menor mide ${Math.min(...altos)})`);
  igual(await pagina.evaluate(() => document.documentElement.scrollWidth), 700, 'la página no se corre de lado');

  igual(erroresJs.length, 0, 'sin errores de JavaScript' + (erroresJs.length ? ': ' + erroresJs.join(' | ') : ''));
} catch (e) {
  console.error(e);
  fallar();
} finally {
  await navegador.close();
  await limpiar();
}
process.exit(terminar('el marco del editor'));
