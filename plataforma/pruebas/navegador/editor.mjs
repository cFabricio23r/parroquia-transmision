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
  'Transición',
  'Tipos de transmisión',
  'Galería',
  'Transmisiones de la semana',
  'App y transmisión',
];
const GRUPOS = {
  Parroquia: ['Identidad', 'Patrono y fiesta', 'Horarios y redes', 'Avisos fijos'],
  'En pantalla': ['Pantallas', 'Rótulos y estilo', 'Transición', 'Tipos de transmisión', 'Galería'],
  'Cada semana': ['Transmisiones de la semana', 'App y transmisión'],
};
/** Espera a que terminen las transiciones de color (160 ms) después de cambiar de modo. */
const TRANSICION = 400;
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
  revisar(await pagina.getByText('Editor · Parroquia mínima').isVisible(), 'el encabezado dice «Editor · <nombre>»');
  revisar(await pagina.getByText('María López · Coordinador').isVisible(), 'el encabezado dice «María López · Coordinador»');
  igual(await chip(pagina), 'Borrador · sin publicar todavía', 'sin versiones, el chip dice «Borrador · sin publicar todavía»');

  console.log('Menú');
  const menu = pagina.locator('nav[aria-label="Secciones del editor"]');
  const enlaces = menu.getByRole('link');
  igual(await enlaces.count(), 12, 'el menú tiene 12 enlaces');
  const textos = await enlaces.evaluateAll((l) => l.map((a) => a.childNodes[0]?.textContent?.trim()));
  igual(JSON.stringify(textos), JSON.stringify(SECCIONES), 'los enlaces están en el orden del diseño');
  // Los tres grupos: cada uno con su título (un texto, no un enlace) y sus secciones en orden.
  const grupos = await menu.getByRole('group').evaluateAll((gs) =>
    gs.map((g) => ({
      nombre: document.getElementById(g.getAttribute('aria-labelledby'))?.textContent?.trim(),
      tituloEsEnlace: Boolean(document.getElementById(g.getAttribute('aria-labelledby'))?.closest('a')),
      items: [...g.querySelectorAll('a')].map((a) => a.childNodes[0]?.textContent?.trim()),
    })),
  );
  igual(JSON.stringify(Object.fromEntries(grupos.map((g) => [g.nombre, g.items]))), JSON.stringify(GRUPOS), 'tres grupos con sus secciones');
  revisar(grupos.every((g) => !g.tituloEsEnlace), 'los títulos de grupo no son enlaces');
  igual(await menu.locator('.pv-menu-grupo').first().evaluate((e) => getComputedStyle(e).fontSize), '12px', 'títulos de grupo en 12 px');
  igual(await menu.getByRole('link', { name: /^Resumen/ }).getAttribute('aria-current'), 'page', '«Resumen» es la página actual');
  const estados = await enlaces.evaluateAll((l) => l.map((a) => a.querySelector('.pv-solo-lectores')?.textContent ?? null));
  const de = (nombre) => estados[SECCIONES.indexOf(nombre)];
  const conPunto = estados.filter((_, i) => !['Transmisiones de la semana', 'App y transmisión'].includes(SECCIONES[i]));
  revisar(conPunto.every((e) => ['Sin errores', 'Revisar', 'Falta algo', 'Opcional'].includes(e)), 'cada ítem salvo Semana y App tiene su estado para lectores');
  igual(de('Transición'), 'Sin errores', '«Transición» tiene punto (edita el borrador, mejora 6)');
  igual(de('Transmisiones de la semana'), null, '«Transmisiones de la semana» no tiene punto');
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
    await menu.getByText('Todo se guarda solo como borrador. En OBS no cambia nada hasta que publiques. App y transmisión se guarda al tocar Guardar y no necesita Publicar.').isVisible(),
    'la nota del pie está en el menú',
  );
  revisar(await menu.getByRole('img', { name: 'Hecho por Comunicaciones Parroquia Ciudad Arce' }).isVisible(), 'y debajo, el crédito');
  {
    // El ítem actual: fondo «primario suave» y texto «primario»; en oscuro, sus equivalentes.
    const actual = menu.locator('a[aria-current="page"]');
    const colores = () => actual.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
    igual(JSON.stringify(await colores()), JSON.stringify([CLARO.primarioSuave, CLARO.primarioTexto]), 'el ítem actual con los colores claros');
    await pagina.emulateMedia({ colorScheme: 'dark' });
    await pagina.waitForTimeout(TRANSICION); // los colores cambian con una transición de 160 ms
    igual(JSON.stringify(await colores()), JSON.stringify([OSCURO.primarioSuave, OSCURO.primarioTexto]), 'oscuro: el ítem actual');
    igual(await pagina.locator('header.pv-encabezado').evaluate((e) => getComputedStyle(e).backgroundColor), OSCURO.superficie, 'oscuro: la barra');
    igual(await revisarYPublicar.evaluate((e) => getComputedStyle(e).backgroundColor), OSCURO.primario, 'oscuro: «Revisar y publicar»');
    igual(await pagina.locator('.pv-chip-borrador').evaluate((e) => getComputedStyle(e).backgroundColor), OSCURO.ambarChip, 'oscuro: el chip del borrador');
    await pagina.emulateMedia({ colorScheme: 'light' });
    await pagina.waitForTimeout(TRANSICION);
    igual(await pagina.locator('.pv-chip-borrador').evaluate((e) => getComputedStyle(e).backgroundColor), CLARO.ambarChip, 'claro: el chip del borrador');
  }
  await menu.getByRole('link', { name: /^Galería/ }).click();
  await pagina.waitForURL(`${BASE}/editor/p/${P.slug}/galeria`);
  igual(await menu.getByRole('link', { name: /^Galería/ }).getAttribute('aria-current'), 'page', '«Galería» pasa a ser la actual');

  console.log('Pantallas (plan 4: ya no es provisional)');
  await pagina.goto(`${BASE}/editor/p/${P.slug}/pantallas`);
  revisar(await pagina.getByRole('heading', { level: 1, name: 'Pantallas de OBS' }).isVisible(), '«Pantallas» tiene su página');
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
  igual(await chip(p2), 'Al día con la versión 3', 'con la versión 3 igual al borrador: «Al día con la versión 3»');
  const V3distinta = await prepararParroquia({
    config: { ...CONFIG_BASE, avisos: [{ texto: 'Colecta' }] },
    versiones: [{ numero: 3, config: { ...CONFIG_BASE, lugar: 'Otro lugar' } }],
  });
  const p3 = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(p3, V3distinta.correo);
  await p3.goto(`${BASE}/editor/p/${V3distinta.slug}`);
  igual(await chip(p3), 'Borrador · 2 cambios sin publicar', 'con lugar y avisos distintos: «Borrador · 2 cambios sin publicar»');

  console.log('Parroquia ajena');
  await pagina.goto(`${BASE}/editor/p/${V3igual.slug}`);
  revisar(await pagina.getByText('No encontramos esa parroquia').isVisible(), 'una parroquia de otro coordinador muestra «No encontramos esa parroquia»');

  console.log('Celular');
  await pagina.setViewportSize({ width: 700, height: 900 });
  await pagina.goto(`${BASE}/editor/p/${P.slug}`);
  revisar(await pagina.getByText(/El editor está pensado para una computadora/).isVisible(), 'a 700 px se ve la caja de información');
  // El aviso no bloquea: el menú sigue ahí (en una tira que se desliza) y cada ítem mide 44 px de alto.
  const altos = await pagina.locator('nav[aria-label="Secciones del editor"] a').evaluateAll((l) => l.map((a) => a.getBoundingClientRect().height));
  igual(altos.length, 12, 'a 700 px el menú sigue con sus 12 enlaces');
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
