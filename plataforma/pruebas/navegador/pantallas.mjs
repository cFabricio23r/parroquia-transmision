// Pruebas de navegador de las pantallas de OBS (plan 4, Tareas 3 y 4): la lista F4 con sus
// miniaturas y la edición de una pantalla F5. Contra `next dev` + Supabase local.
import { chromium } from 'playwright';
import {
  BASE,
  botonLetra,
  camposSinEtiqueta,
  CONFIG_BASE,
  elegirColor,
  elegirLetra,
  entrar,
  espiarSelector,
  esperarEnBase,
  esperarGuardado,
  igual,
  leerConfig,
  letraElegida,
  limpiar,
  opcionesLetra,
  prepararParroquia,
  revisar,
  selectoresAbiertos,
  terminar,
  VIEWPORT,
} from './lib/editor.mjs';

const iguales = (a, b) => {
  const orden = (v) =>
    Array.isArray(v) ? v.map(orden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, orden(v[k])])) : v;
  return JSON.stringify(orden(a)) === JSON.stringify(orden(b));
};
// Ocho pantallas: la de Comunión (lib/editor/pantallas.ts) se sumó al editor antes del rediseño y esta
// prueba todavía decía siete.
const NOMBRES = ['Inicio', 'Portada de la fiesta', 'Portada de evento', 'Avisos', 'Horarios', 'Comunión', 'Gracias', 'Producción', 'Cámara'];
const VISTAS = ['inicio', 'portada', 'evento', 'avisos', 'horarios', 'comunion', 'gracias', 'produccion', 'envivo'];
const DESCRIPCIONES = [
  'Antes de empezar: «En breve comenzamos», con cuenta regresiva.',
  'Para la fiesta patronal y la novena.',
  'Para un evento especial con fecha y lugar.',
  'La pantalla que muestra los avisos fijos durante la transmisión.',
  'La lista de horarios y las redes. Sale de «Horarios y redes».',
  'La pantalla para el momento de la comunión, con la oración de la comunión espiritual.',
  'Al terminar la transmisión.',
  'Cierre: «Una producción de…».',
  'Encima de la cámara: logo y barra.',
];

const navegador = await chromium.launch();
const errores = [];
const nuevaPagina = async (correo) => {
  const pagina = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  pagina.on('pageerror', (e) => errores.push(String(e)));
  await entrar(pagina, correo);
  // La sección llega después de su silueta (loading.tsx): se espera a que se vea su título y a que responda.
  const ir = pagina.goto.bind(pagina);
  pagina.goto = async (...a) => {
    const r = await ir(...a);
    await pagina.locator('h1:visible').first().waitFor({ timeout: 30_000 });
    await pagina.waitForFunction(() => Object.keys(document.querySelector('main button, main input, main a') ?? {}).some((k) => k.startsWith('__react')));
    return r;
  };
  return pagina;
};
const apretado = (pagina, grupo) =>
  pagina.getByRole('group', { name: grupo, exact: true }).locator('button[aria-pressed="true"]').innerText();
const interruptor = (pagina, nombre) => pagina.getByRole('switch', { name: nombre, exact: true });

try {
  console.log('F4 · Pantallas de OBS');
  const conPantallas = {
    ...CONFIG_BASE,
    pantallas: { inicio: { modo: 'personalizada', distribucion: 'derecha' }, portada: { modo: 'personalizada' }, horarios: { modo: 'personalizada' } },
  };
  const P = await prepararParroquia({ config: conPantallas });
  const pagina = await nuevaPagina(P.correo);
  const antes = await leerConfig(P.id);
  await pagina.goto(`${BASE}/editor/p/${P.slug}/pantallas`);
  igual(await pagina.locator('h1').innerText(), 'Pantallas', 'el título es «Pantallas»');
  revisar(await pagina.getByText('Las 8 pantallas completas y la cámara, como salen en OBS y en la app.', { exact: false }).first().waitFor({ timeout: 15_000 }).then(() => true, () => false), 'el texto de la cabeza');
  const tarjetas = pagina.locator('main article');
  igual(await tarjetas.count(), 9, 'hay 9 tarjetas: las 8 que se editan y Horarios');
  igual(JSON.stringify(await tarjetas.locator('h2').allInnerTexts()), JSON.stringify(NOMBRES), 'los nombres, en orden');
  const descripciones = await tarjetas.locator('.pv-pantalla-descripcion').allInnerTexts();
  igual(JSON.stringify(descripciones), JSON.stringify(DESCRIPCIONES), 'las descripciones exactas');
  const estados = await tarjetas.locator('.pv-pantalla-textos').evaluateAll((l) => l.map((t) => [...t.children].find((h) => h.matches('.pv-chip, .pv-pantalla-estado'))?.textContent ?? ''));
  igual(
    JSON.stringify(estados),
    JSON.stringify(['Personalizada', 'Personalizada', 'Como viene', 'Como viene', 'Con tus horarios', 'Como viene', 'Como viene', 'Como viene', 'Con la capa de rótulos']),
    '«Inicio» y «Portada de la fiesta» personalizadas, el resto como viene',
  );
  for (let i = 0; i < NOMBRES.length; i++) {
    const enlace = pagina.getByRole('link', { name: `Editar ${NOMBRES[i]}`, exact: true });
    igual(await enlace.getAttribute('href'), VISTAS[i] === 'horarios' ? `/editor/p/${P.slug}/horarios-y-redes` : `/editor/p/${P.slug}/pantallas/${VISTAS[i]}`, `«Editar ${NOMBRES[i]}» lleva a su pantalla`);
  }
  const marcos = pagina.locator('main article iframe');
  igual(await marcos.count(), 9, 'hay 9 miniaturas');
  const atributos = await marcos.evaluateAll((l) => l.map((m) => [m.getAttribute('aria-hidden'), m.getAttribute('loading'), m.getAttribute('tabindex')].join('|')));
  revisar(atributos.every((a) => a === 'true|lazy|-1'), `las miniaturas son aria-hidden, lazy y sin foco (${atributos[0]})`);
  const caja = await marcos.first().boundingBox();
  revisar(Math.abs(caja.width - 230) <= 2, `la primera miniatura mide 230 de ancho (mide ${caja.width})`);
  const nombreVisto = await pagina
    .frameLocator('main article:first-child iframe')
    .locator('body')
    .getByText(/Parroquia San José/i)
    .first()
    .waitFor({ timeout: 15_000 })
    .then(() => true, () => false);
  revisar(nombreVisto, 'la miniatura de Inicio muestra el nombre del borrador');
  await pagina.waitForTimeout(1200);
  revisar(iguales(await leerConfig(P.id), antes), 'abrir la lista no cambió la base');
  await pagina.getByRole('link', { name: 'Editar Gracias', exact: true }).click();
  await pagina.waitForURL(`${BASE}/editor/p/${P.slug}/pantallas/gracias`);
  igual(
    await pagina.getByRole('navigation', { name: 'Secciones del editor' }).getByRole('link', { name: /^Pantallas/ }).getAttribute('aria-current'),
    'page',
    'en Gracias, «Pantallas» sigue siendo la actual en el menú',
  );

  console.log('F5 · Editar una pantalla: etiquetas y estado inicial');
  const Q = await prepararParroquia({ config: CONFIG_BASE });
  const p1 = await nuevaPagina(Q.correo);
  await p1.goto(`${BASE}/editor/p/${Q.slug}/pantallas/inicio`);
  const migas = p1.getByRole('navigation', { name: 'Ruta' });
  igual(await migas.getByRole('link', { name: 'Pantallas' }).getAttribute('href'), `/editor/p/${Q.slug}/pantallas`, 'la miga «Pantallas» lleva a la lista');
  igual(await migas.locator('[aria-current="page"]').innerText(), 'Inicio', 'la miga actual es «Inicio»');
  igual(await p1.locator('h1').innerText(), 'Inicio', 'el título es «Inicio»');
  const botones = async (grupo) => p1.getByRole('group', { name: grupo, exact: true }).locator('button').allInnerTexts();
  igual(JSON.stringify(await botones('Tipo de fondo')), JSON.stringify(['Colores de la parroquia', 'Foto de la galería', 'Color liso']), 'los botones de «Tipo de fondo»');
  igual(
    JSON.stringify(await botones('Imagen grande')),
    JSON.stringify(['La del tipo de transmisión', 'Siempre la misma', 'Sin imagen']),
    'los botones de «Imagen grande»',
  );
  igual(
    JSON.stringify(await botones('Distribución')),
    JSON.stringify(['Imagen a la derecha', 'Imagen a la izquierda', 'Centrado']),
    'los botones de «Distribución»',
  );
  igual(await apretado(p1, 'Tipo de fondo'), 'Colores de la parroquia', 'apretado «Colores de la parroquia»');
  igual(await apretado(p1, 'Imagen grande'), 'La del tipo de transmisión', 'apretado «La del tipo de transmisión»');
  igual(await apretado(p1, 'Distribución'), 'Imagen a la izquierda', 'apretado «Imagen a la izquierda»');
  igual(await interruptor(p1, 'Mostrar el isotipo de la parroquia').getAttribute('aria-checked'), 'true', '«Mostrar el isotipo de la parroquia» encendido');
  igual(await interruptor(p1, 'Mostrar la cuenta regresiva').getAttribute('aria-checked'), 'true', '«Cuenta regresiva» encendido');
  igual(await interruptor(p1, 'Mostrar la franja del lema').getAttribute('aria-checked'), 'true', '«Franja del lema» encendido');
  igual(await interruptor(p1, 'Mostrar las redes sociales').getAttribute('aria-checked'), 'false', '«Redes sociales» apagado');
  revisar(
    await p1.getByText('Cada tipo de transmisión puede tener el suyo; este es el que se usa si no.').isVisible(),
    '«Texto de arriba» tiene su ayuda',
  );
  igual(await p1.getByRole('button', { name: 'Volver a como venía' }).count(), 0, 'sin personalizar no hay «Volver a como venía»');
  igual((await camposSinEtiqueta(p1)).length, 0, 'todo campo tiene etiqueta');

  console.log('F5 · Escritura en la base y vista previa');
  await p1.getByRole('button', { name: 'Imagen a la derecha' }).click();
  await interruptor(p1, 'Mostrar la franja del lema').click();
  await interruptor(p1, 'Mostrar las redes sociales').click();
  await p1.getByLabel('Texto de arriba').fill('En breve comenzamos');
  await esperarGuardado(p1);
  const esperado = { modo: 'personalizada', distribucion: 'derecha', ocultar: ['franja'], mostrar: ['redes'], textos: { inicio_titulo: 'En breve comenzamos' } };
  const c1 = await esperarEnBase(Q.id, (c) => iguales(c.pantallas?.inicio, esperado));
  revisar(iguales(c1.pantallas?.inicio, esperado), `la base tiene pantallas.inicio (${JSON.stringify(c1.pantallas?.inicio)})`);
  const visto = await p1
    .frameLocator('iframe.pv-previa-marco')
    .locator('body')
    .getByText(/En breve comenzamos/i)
    .first()
    .waitFor({ timeout: 8000 })
    .then(() => true, () => false);
  revisar(visto, 'la vista previa muestra «En breve comenzamos»');
  revisar(await p1.getByRole('button', { name: 'Volver a como venía' }).isVisible(), 'aparece «Volver a como venía»');

  console.log('F5 · Vista previa fija');
  const alBorde = () =>
    p1.evaluate(() => {
      const main = document.querySelector('.pv-editor-main');
      main.scrollTop = main.scrollHeight;
      return Math.round(document.querySelector('.pv-previa').getBoundingClientRect().top - main.getBoundingClientRect().top);
    });
  await p1.setViewportSize({ width: 1920, height: 1080 });
  await p1.locator('.pv-previa--fija').waitFor({ timeout: 5000 });
  igual(await alBorde(), 24, 'con el formulario abajo de todo, la vista previa sigue a 24 px del borde');
  await p1.setViewportSize({ width: 1920, height: 480 });
  await p1.locator('.pv-previa--fija').waitFor({ state: 'detached', timeout: 5000 });
  revisar((await alBorde()) < 0, 'en una ventana baja, donde no entra entera, no se fija');
  await p1.setViewportSize(VIEWPORT);

  console.log('F5 · Galería vacía');
  await p1.getByRole('button', { name: 'Foto de la galería' }).click();
  revisar(await p1.getByText('Todavía no hay fotos en la galería.').isVisible(), 'sin galería avisa «Todavía no hay fotos en la galería.»');
  revisar(await p1.getByRole('link', { name: 'Ir a Galería' }).isVisible(), 'con el enlace «Ir a Galería»');
  igual(await apretado(p1, 'Tipo de fondo'), 'Colores de la parroquia', '«Foto de la galería» no queda apretado');

  console.log('F5 · Volver a como venía');
  await p1.getByRole('button', { name: 'Volver a como venía' }).click();
  const dialogo = p1.getByRole('dialog', { name: 'Volver a como venía' });
  revisar(
    await dialogo.getByText('La pantalla de Inicio vuelve a verse como viene. Lo que cambiaste aquí se borra.').isVisible(),
    'el diálogo explica qué pasa',
  );
  await dialogo.getByRole('button', { name: 'Sí, volver' }).click();
  await esperarGuardado(p1);
  const c2 = await esperarEnBase(Q.id, (c) => !c.pantallas);
  igual(c2.pantallas, undefined, '«Sí, volver» quita pantallas.inicio (y el bloque, que quedó vacío)');

  console.log('F5 · Producción y Cámara');
  await p1.goto(`${BASE}/editor/p/${Q.slug}/pantallas/produccion`);
  igual(await p1.getByRole('group', { name: 'Tipo de fondo', exact: true }).count(), 0, 'Producción no tiene «Tipo de fondo»');
  igual(await p1.getByRole('group', { name: 'Imagen grande', exact: true }).count(), 0, 'ni «Imagen grande»');
  igual(await p1.getByRole('group', { name: 'Distribución', exact: true }).count(), 0, 'ni «Distribución»');
  revisar(await interruptor(p1, 'Mostrar el isotipo de la parroquia').isVisible(), 'tiene el isotipo');
  revisar(
    (await p1.getByLabel('Texto de arriba').isVisible()) && (await p1.getByLabel('Nombre del equipo').isVisible()),
    'tiene «Texto de arriba» y «Nombre del equipo»',
  );
  revisar((await p1.locator('iframe.pv-previa-marco').getAttribute('src')).includes('produccion.html'), 'la vista previa es produccion.html');
  await p1.getByLabel('Nombre del equipo').fill('Pastoral juvenil');
  const vistoProd = await p1
    .frameLocator('iframe.pv-previa-marco')
    .locator('body')
    .getByText(/Pastoral juvenil/i)
    .first()
    .waitFor({ timeout: 10_000 })
    .then(() => true, () => false);
  revisar(vistoProd, '«Pastoral juvenil» se ve en la vista previa');
  await esperarGuardado(p1);
  await p1.goto(`${BASE}/editor/p/${Q.slug}/pantallas/envivo`);
  await interruptor(p1, 'Mostrar «EN VIVO»').click();
  await esperarGuardado(p1);
  const c3 = await esperarEnBase(Q.id, (c) => c.pantallas?.envivo?.ocultar?.includes('envivo'));
  igual(JSON.stringify(c3.pantallas?.envivo?.ocultar), JSON.stringify(['envivo']), 'apagar «EN VIVO» escribe ocultar: [envivo]');

  console.log('F5 · Vista inválida');
  await p1.goto(`${BASE}/editor/p/${Q.slug}/pantallas/horarios`);
  revisar(await p1.getByRole('heading', { name: 'Esa pantalla no existe' }).isVisible(), '/pantallas/horarios dice «Esa pantalla no existe»');

  console.log('F5 · «Siempre la misma», «Color liso» y el punto del menú');
  const R = await prepararParroquia({
    config: { ...CONFIG_BASE, galeria: [{ id: 'img-virgen', src: 'medios/virgen.png', alt: 'Virgen', nombre: 'Virgen del Rosario' }] },
  });
  const p2 = await nuevaPagina(R.correo);
  await espiarSelector(p2);
  await p2.goto(`${BASE}/editor/p/${R.slug}/pantallas/inicio`);
  await p2.getByRole('button', { name: 'Siempre la misma' }).click();
  await esperarGuardado(p2);
  let c4 = await esperarEnBase(R.id, (c) => c.pantallas?.inicio?.imagen === 'fachada');
  igual(c4.pantallas?.inicio?.imagen, 'fachada', 'sin imagen del patrono, «Siempre la misma» escribe la fachada');
  await p2.getByLabel('¿Cuál imagen?').selectOption({ label: 'Virgen del Rosario' });
  await esperarGuardado(p2);
  c4 = await esperarEnBase(R.id, (c) => c.pantallas?.inicio?.imagen === 'galeria:img-virgen');
  igual(c4.pantallas?.inicio?.imagen, 'galeria:img-virgen', 'elegir «Virgen del Rosario» escribe galeria:<id>');
  await p2.getByLabel('¿Cuál imagen?').selectOption({ label: 'Imagen del patrono' });
  await p2
    .waitForFunction(
      () =>
        [...document.querySelectorAll('nav[aria-label="Secciones del editor"] a')]
          .find((a) => a.textContent.startsWith('Pantallas'))
          ?.textContent.includes('Revisar'),
      null,
      { timeout: 5000 },
    )
    .catch(() => {});
  igual(
    await p2.getByRole('navigation', { name: 'Secciones del editor' }).getByRole('link', { name: /^Pantallas/ }).locator('.pv-solo-lectores').innerText(),
    'Revisar',
    'con el patrono sin imagen, el punto de «Pantallas» dice «Revisar»',
  );
  const AVISO_PATRONO = 'La pantalla de Inicio usa la imagen del patrono, pero no hay una';
  revisar(await p2.getByRole('region', { name: 'Para revisar' }).getByText(AVISO_PATRONO).isVisible(), 'F5 explica el ámbar en su caja «Para revisar»');
  revisar(await p2.getByText('Súbela en Patrono y fiesta o elige otra imagen.').isVisible(), 'con qué hacer');
  await esperarGuardado(p2);
  await esperarEnBase(R.id, (c) => c.pantallas?.inicio?.imagen === 'patrono');
  await p2.goto(`${BASE}/editor/p/${R.slug}/pantallas`);
  revisar(await p2.getByRole('region', { name: 'Para revisar' }).getByText(AVISO_PATRONO).isVisible(), 'F4 muestra la misma caja');
  await p2.goto(`${BASE}/editor/p/${R.slug}/pantallas/inicio`);
  await p2.getByRole('button', { name: 'Color liso' }).click();
  await esperarGuardado(p2);
  c4 = await esperarEnBase(R.id, (c) => c.pantallas?.inicio?.fondo?.tipo === 'color');
  revisar(iguales(c4.pantallas?.inicio?.fondo, { tipo: 'color', color: '#4b0f18' }), `«Color liso» escribe el oscuro (${JSON.stringify(c4.pantallas?.inicio?.fondo)})`);
  await p2.getByLabel('Color del fondo', { exact: true }).fill('#ffff00');
  revisar(await p2.getByText('El texto blanco no se lee sobre este color. Elige uno más oscuro.').isVisible(), 'un color claro muestra el error');
  await p2.waitForTimeout(1500);
  igual((await leerConfig(R.id)).pantallas?.inicio?.fondo?.color, '#4b0f18', 'y la base sigue con el oscuro');
  await p2.getByRole('button', { name: 'Elegir color del fondo' }).click();
  igual((await selectoresAbiertos(p2)).at(-1)?.campo, 'pantalla-color', '«Elegir color del fondo» abre el selector');
  await elegirColor(p2, 'pantalla-color', '#123456');
  igual(await p2.getByLabel('Color del fondo', { exact: true }).inputValue(), '#123456', 'elegir un color oscuro lo pone en el texto');
  await esperarGuardado(p2);
  revisar(
    iguales((await esperarEnBase(R.id, (c) => c.pantallas?.inicio?.fondo?.color === '#123456')).pantallas?.inicio?.fondo, { tipo: 'color', color: '#123456' }),
    'y se guarda igual que escrito a mano',
  );
  igual((await camposSinEtiqueta(p2)).length, 0, 'todo campo tiene etiqueta (con los selects a la vista)');

  console.log('F5 · Config viejo');
  const viejo = { modo: 'personalizada', ocultar: ['chispas'], imagen: 'santo' };
  const V = await prepararParroquia({ config: { ...CONFIG_BASE, pantallas: { gracias: viejo } } });
  const p3 = await nuevaPagina(V.correo);
  const antesV = await leerConfig(V.id);
  await p3.goto(`${BASE}/editor/p/${V.slug}/pantallas/gracias`);
  await p3.waitForTimeout(1500);
  revisar(iguales(await leerConfig(V.id), antesV), 'abrir la pantalla no cambió la base');
  igual(
    await p3.getByLabel('¿Cuál imagen?').locator('option:checked').innerText(),
    'La del santo del día (se elige en el panel)',
    'el select muestra la del santo',
  );
  await interruptor(p3, 'Mostrar los horarios').click();
  await esperarGuardado(p3);
  const c5 = await esperarEnBase(V.id, (c) => c.pantallas?.gracias?.mostrar?.includes('horarios'));
  revisar(
    iguales(c5.pantallas?.gracias, { modo: 'personalizada', ocultar: ['chispas'], imagen: 'santo', mostrar: ['horarios'] }),
    `encender «Horarios» conserva chispas y santo (${JSON.stringify(c5.pantallas?.gracias)})`,
  );

  console.log('Pantallas más opciones · Estilo de todas las pantallas');
  const E = await prepararParroquia({
    config: {
      ...CONFIG_BASE,
      patrono: { ...CONFIG_BASE.patrono, imagen: { src: 'medios/patrono.png', alt: 'San José' } },
      galeria: [{ id: 'img-taller', src: 'medios/taller.png', alt: 'El taller', nombre: 'El taller' }],
    },
  });
  const p4 = await nuevaPagina(E.correo);
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas`);
  const bloque = p4.getByRole('region', { name: 'Estilo de todas las pantallas' });
  revisar(await bloque.waitFor({ timeout: 15_000 }).then(() => true, () => false), 'la lista tiene el bloque «Estilo de todas las pantallas»');
  for (const g of ['Letra del título', 'Letra de los textos']) {
    const radios = bloque.getByRole('radiogroup', { name: g, exact: true });
    igual(await radios.getByRole('radio').count(), 3, `«${g}» muestra tres letras`);
    igual(await radios.getByRole('radio', { checked: true }).count(), 1, 'y la elegida está entre ellas');
  }
  revisar(await bloque.getByRole('group', { name: 'Tamaño del isotipo', exact: true }).isVisible(), 'con «Tamaño del isotipo»');
  revisar(
    await bloque.getByText('La letra del título cambia Inicio, Portada, Evento, Gracias, Avisos y Horarios').isVisible(),
    'debajo, la línea de a qué alcanza',
  );
  revisar(await bloque.getByText('Producción y la Cámara no cambian.').isVisible(), 'y que Producción y EN VIVO no cambian');
  revisar(await bloque.getByText('Cada pantalla puede tener su propia letra y tamaño en su editor.', { exact: false }).isVisible(), 'y que cada pantalla puede cambiar su letra');
  const letraTitulo = bloque.getByRole('radiogroup', { name: 'Letra del título', exact: true });
  await letraTitulo.getByRole('button', { name: /^Más letras/ }).click();
  igual(await letraTitulo.getByRole('radio').count(), 9, '«Más letras» muestra las 9');
  await letraTitulo.getByRole('radio', { name: /^Cinzel/ }).check();
  await esperarGuardado(p4);
  const c6 = await esperarEnBase(E.id, (c) => c.estiloPantallas?.letraTitulo === 'cinzel');
  igual(c6.estiloPantallas?.letraTitulo, 'cinzel', 'elegir Cinzel guarda estiloPantallas.letraTitulo');
  const conCinzel = await p4
    .frameLocator('main article:first-child iframe')
    .locator('#escenario.letra-titulo-cinzel')
    .waitFor({ state: 'attached', timeout: 15_000 })
    .then(() => true, () => false);
  revisar(conCinzel, 'la miniatura de Inicio usa la letra Cinzel');
  await bloque.getByRole('group', { name: 'Tamaño del isotipo', exact: true }).getByRole('button', { name: 'Grande' }).click();
  await esperarGuardado(p4);
  await esperarEnBase(E.id, (c) => c.estiloPantallas?.logo === 'grande');
  await letraTitulo.getByRole('radio', { name: /^Montserrat/ }).check();
  await esperarGuardado(p4);
  const c7 = await esperarEnBase(E.id, (c) => c.estiloPantallas && !('letraTitulo' in c.estiloPantallas));
  revisar(iguales(c7.estiloPantallas, { logo: 'grande' }), `volver a Montserrat borra la clave (${JSON.stringify(c7.estiloPantallas)})`);
  igual(
    await p4.locator('main article', { hasText: 'Personalizada' }).count(),
    0,
    'el estilo no hace «Personalizada» ninguna pantalla',
  );
  igual((await camposSinEtiqueta(p4)).length, 0, 'todo campo de la lista tiene etiqueta');

  console.log('Pantallas más opciones · Tamaño de los textos');
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/inicio`);
  for (const g of ['Tamaño del título', 'Tamaño de la frase']) {
    igual(JSON.stringify(await p4.getByRole('group', { name: g, exact: true }).locator('button').allInnerTexts()), JSON.stringify(['Muy chico', 'Chico', 'Normal', 'Grande']), `Inicio tiene «${g}»`);
    igual(await apretado(p4, g), 'Normal', `«${g}» empieza en Normal`);
  }
  await p4.getByRole('group', { name: 'Tamaño del título', exact: true }).getByRole('button', { name: 'Grande' }).click();
  await esperarGuardado(p4);
  const c8 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.tamanos?.titulo === 'grande');
  revisar(iguales(c8.pantallas?.inicio, { modo: 'personalizada', tamanos: { titulo: 'grande' } }), `«Grande» guarda tamanos.titulo y la hace personalizada (${JSON.stringify(c8.pantallas?.inicio)})`);
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/avisos`);
  igual(await p4.getByRole('group', { name: 'Tamaño del título', exact: true }).count(), 1, 'Avisos tiene «Tamaño del título»');
  igual(await p4.getByRole('group', { name: 'Tamaño de la frase', exact: true }).count(), 0, 'y no «Tamaño de la frase»');

  console.log('Letra y tamaño por pantalla');
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/inicio`);
  const letraTituloPv = p4.getByRole('group', { name: 'Letra del título', exact: true });
  igual(await letraTituloPv.count(), 1, 'Inicio tiene «Letra del título»');
  igual(await p4.getByRole('group', { name: 'Letra de la frase', exact: true }).count(), 1, 'Inicio tiene «Letra de la frase»');
  igual(await letraElegida(p4, 'Letra del título'), 'Como las demás pantallas', '«Letra del título» empieza en «Como las demás pantallas»');
  await elegirLetra(p4, 'Letra del título', 'Lora');
  await esperarGuardado(p4);
  const cl9 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.letras?.titulo === 'lora');
  revisar(iguales(cl9.pantallas?.inicio?.letras, { titulo: 'lora' }), `«Lora» guarda letras.titulo (${JSON.stringify(cl9.pantallas?.inicio)})`);
  await elegirLetra(p4, 'Letra del título', 'Como las demás pantallas');
  await esperarGuardado(p4);
  const cl10 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio && !c.pantallas.inicio.letras);
  revisar(!cl10.pantallas.inicio.letras, '«Como las demás pantallas» quita letras');
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/avisos`);
  igual(await p4.getByRole('group', { name: 'Letra del título', exact: true }).count(), 1, 'Avisos tiene «Letra del título»');
  igual(await p4.getByRole('group', { name: 'Letra de la frase', exact: true }).count(), 0, 'Avisos no tiene «Letra de la frase»');
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/produccion`);
  revisar((await letraElegida(p4, 'Letra del nombre')).startsWith('Montserrat'), 'Producción: «Letra del nombre» empieza en Montserrat');
  await botonLetra(p4, 'Letra del nombre').click();
  revisar((await opcionesLetra(p4, 'Letra del nombre').count()) > 0, 'Producción: la lista de letras se abre');
  igual(await opcionesLetra(p4, 'Letra del nombre').filter({ hasText: 'Como las demás pantallas' }).count(), 0, 'Producción no ofrece «Como las demás pantallas»');
  await p4.keyboard.press('Escape');
  await p4.getByRole('group', { name: 'Tamaño del nombre', exact: true }).getByRole('button', { name: 'Muy chico' }).click();
  await esperarGuardado(p4);
  const cl11 = await esperarEnBase(E.id, (c) => c.pantallas?.produccion?.tamanos?.titulo === 'muy-chico');
  revisar(cl11.pantallas.produccion.modo === 'personalizada', 'Producción «Muy chico» guarda tamanos.titulo');
  await elegirLetra(p4, 'Letra del nombre', 'Oswald');
  await esperarGuardado(p4);
  await esperarEnBase(E.id, (c) => c.pantallas?.produccion?.letras?.titulo === 'oswald');
  revisar(true, 'Producción «Oswald» guarda letras.titulo');

  console.log('Pantallas más opciones · Mover la foto');
  await p4.goto(`${BASE}/editor/p/${E.slug}/pantallas/inicio`);
  const mover = p4.getByRole('group', { name: 'Mover la foto', exact: true });
  igual(await mover.count(), 0, 'con «La del tipo de transmisión» no hay «Mover la foto»');
  await p4.getByRole('button', { name: 'Siempre la misma' }).click();
  await esperarGuardado(p4);
  await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.imagen === 'patrono');
  revisar(await mover.isVisible(), 'con «Siempre la misma» (patrono) aparece «Mover la foto»');
  const lados = mover.getByRole('slider', { name: 'Hacia los lados' });
  igual(await lados.inputValue(), '50', '«Hacia los lados» empieza al centro');
  await lados.focus();
  await p4.keyboard.press('ArrowRight');
  await p4.keyboard.press('ArrowRight');
  await esperarGuardado(p4);
  const c9 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.encuadre?.imagen?.de === 'patrono');
  const e9 = c9.pantallas?.inicio?.encuadre?.imagen ?? {};
  revisar(e9.de === 'patrono' && e9.x !== 50 && e9.y === 20 && e9.zoom === 100, `con el teclado guarda el encuadre del patrono (${JSON.stringify(e9)})`);
  await mover.getByRole('button', { name: 'Volver a como venía' }).click();
  await esperarGuardado(p4);
  const c10 = await esperarEnBase(E.id, (c) => !c.pantallas?.inicio?.encuadre);
  igual(c10.pantallas?.inicio?.encuadre, undefined, '«Volver a como venía» de la foto borra el encuadre');
  igual(c10.pantallas?.inicio?.modo, 'personalizada', 'y la pantalla sigue personalizada');
  await lados.focus();
  await p4.keyboard.press('ArrowLeft');
  await esperarGuardado(p4);
  await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.encuadre?.imagen?.de === 'patrono');
  await p4.getByLabel('¿Cuál imagen?').selectOption({ label: 'Fachada' });
  await esperarGuardado(p4);
  const c11 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.imagen === 'fachada');
  igual(c11.pantallas?.inicio?.encuadre, undefined, 'cambiar a la fachada borra el encuadre del patrono');
  igual(await lados.inputValue(), '50', 'y los deslizadores vuelven al centro');

  console.log('Pantallas más opciones · Mover la foto del fondo');
  igual(await p4.getByRole('group', { name: 'Mover la foto del fondo', exact: true }).count(), 0, 'con los colores de la parroquia no hay «Mover la foto del fondo»');
  await p4.getByRole('button', { name: 'Foto de la galería' }).click();
  await esperarGuardado(p4);
  await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.fondo?.tipo === 'imagen');
  const moverFondo = p4.getByRole('group', { name: 'Mover la foto del fondo', exact: true });
  revisar(await moverFondo.isVisible(), 'con una foto de la galería de fondo aparece «Mover la foto del fondo»');
  await moverFondo.getByRole('slider', { name: 'Arriba / abajo' }).focus();
  await p4.keyboard.press('ArrowUp');
  await esperarGuardado(p4);
  const c12 = await esperarEnBase(E.id, (c) => c.pantallas?.inicio?.encuadre?.fondo);
  const e12 = c12.pantallas?.inicio?.encuadre?.fondo ?? {};
  revisar(e12.de === 'galeria:img-taller' && e12.y !== 50, `el fondo guarda su encuadre (${JSON.stringify(e12)})`);
  igual((await camposSinEtiqueta(p4)).length, 0, 'todo campo tiene etiqueta (con los deslizadores a la vista)');
} finally {
  await navegador.close();
  await limpiar();
}
igual(errores.length, 0, `sin errores de JavaScript (${errores.slice(0, 2).join(' | ')})`);
terminar('pantallas');
