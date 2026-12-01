// Pruebas de navegador de «Reportes», contra `next dev` + Supabase local.
import { chromium } from 'playwright';
import { BASE, entrar, igual, limpiar, prepararParroquia, revisar, servicio, terminar, VIEWPORT } from './lib/editor.mjs';

const esperar = async (cond, timeout = 10_000) => {
  const limite = Date.now() + timeout;
  for (;;) {
    const v = await cond().catch(() => false);
    if (v || Date.now() > limite) return v;
    await new Promise((ok) => setTimeout(ok, 250));
  }
};

const CAPTURAS = process.env.CAPTURAS;
const captura = async (pagina, nombre, op = {}) => CAPTURAS && pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, ...op });

// El mes pasado de El Salvador, a las 9:00 a. m. (15:00 UTC): nunca choca con el límite de 12 meses.
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/El_Salvador' }).format(new Date());
const [anio, numeroMes] = hoy.split('-').map(Number);
const MES = new Date(Date.UTC(anio, numeroMes - 2, 1)).toISOString().slice(0, 7);
const momento = (dia, hora) => `${MES}-${dia}T${hora}Z`;

const navegador = await chromium.launch();
try {
  const P = await prepararParroquia();
  const otra = await prepararParroquia({ nombre: 'Otra Persona' });
  const fila = (parroquia, extra, resumen = {}) => ({
    id: crypto.randomUUID(),
    parroquia_id: parroquia.id,
    usuario_id: parroquia.usuarioId,
    transmitio: 'María López',
    tipo: 'dominical',
    tipo_nombre: 'Misa dominical',
    empezo: momento('15', '15:00:00'),
    termino: momento('15', '16:12:40'),
    completo: true,
    resumen: {
      duracionSeg: 4360, motivo: 'despedida', recortado: false, rotulos: { salieron: 6, total: 6 }, cortes: { cuantos: 1, segundos: 7 },
      bateria: { inicio: 92, fin: 68, cargo: false }, tempMax: 38.4, mbps: { promedio: 4.2, minimo: 2.1 }, ...resumen,
    },
    sucesos: [
      { t: momento('15', '15:00:04'), tipo: 'empezo' },
      { t: momento('15', '15:02:31'), tipo: 'escena', texto: 'Cámara' },
      { t: momento('15', '15:12:40'), tipo: 'rotulo', texto: 'Salmo', seg: 192 },
      { t: momento('15', '15:31:18'), tipo: 'corte', seg: 7 },
      { t: momento('15', '15:40:00'), tipo: 'titulo', texto: '<b>Santa Misa</b>' },
      { t: momento('15', '16:12:40'), tipo: 'termino', texto: 'con despedida' },
    ],
    ...extra,
  });
  const filas = [
    fila(P, {}),
    fila(P, { tipo_nombre: 'Hora Santa', transmitio: null, empezo: momento('12', '01:00:00'), termino: momento('12', '02:00:12') }, { duracionSeg: 3612, cortes: { cuantos: 0, segundos: 0 } }),
    fila(P, { tipo_nombre: 'Misa entre semana', completo: false, empezo: momento('10', '00:30:00'), termino: momento('10', '01:10:00') }, { duracionSeg: 2400, motivo: 'conexion' }),
  ];
  const ajena = fila(otra, {});
  const { error } = await servicio.from('reportes').insert([...filas, ajena]);
  if (error) throw error;

  const pagina = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  pagina.on('pageerror', (e) => revisar(false, `error de JavaScript: ${e.message}`));
  await entrar(pagina, P.correo);
  const base = `${BASE}/editor/p/${P.slug}/reportes`;

  console.log('Mes actual, vacío');
  await pagina.goto(base);
  igual(await pagina.locator('h1').innerText(), 'Reportes', 'el h1');
  revisar(await esperar(() => pagina.getByText('No hay reportes este mes. Cada transmisión hecha con la app deja uno al terminar.').isVisible()), 'el texto de mes vacío');
  igual(await pagina.getByRole('link', { name: 'Mes siguiente' }).getAttribute('aria-disabled'), 'true', '«Mes siguiente» apagada');
  igual(await pagina.locator('.pv-chip-borrador').count(), 0, 'sin el chip del borrador');
  revisar((await pagina.locator('.pv-menu-item[aria-current="page"]').innerText()).trim() === 'Reportes', 'el menú marca «Reportes»');

  console.log('Mes anterior, con tres');
  const enfocado = () => pagina.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await pagina.getByRole('link', { name: 'Mes anterior' }).focus();
  await pagina.keyboard.press('Enter');
  revisar(await esperar(() => pagina.getByRole('table').isVisible()), 'la tabla');
  revisar(await esperar(async () => (await enfocado()) === 'Mes anterior'), 'el foco sigue en «Mes anterior»');
  const nombreMes = await pagina.locator('#rep-mes').innerText();
  revisar(await esperar(async () => (await pagina.title()) === `Reportes de ${nombreMes.toLowerCase()} · Parroquia en Vivo`), 'el mes va en el título');
  await pagina.getByRole('link', { name: 'Mes siguiente' }).focus();
  await pagina.keyboard.press('Enter');
  revisar(await esperar(async () => (await pagina.locator('#rep-mes').innerText()) !== nombreMes && (await enfocado()) === 'Mes siguiente'), 'al llegar al último mes el foco no se pierde');
  await pagina.getByRole('link', { name: 'Mes anterior' }).click();
  revisar(await esperar(() => pagina.getByRole('table').isVisible()), 'y vuelve');
  revisar(pagina.url().endsWith(`?mes=${MES}`), 'el mes va en la dirección');
  igual(await pagina.getByRole('row').count(), 4, 'cabeza y tres filas');
  igual(await pagina.getByRole('columnheader').count(), 5, 'cinco columnas con título');
  const datos = await pagina.locator('.rep-valor').allInnerTexts();
  igual(datos.join('|'), '3|2 h 53 min|0:57:37|2', 'los cuatro datos');
  revisar(await pagina.getByText('Se perdió').isVisible(), '«Se perdió»');
  await captura(pagina, 'lista-claro');

  console.log('Detalle');
  await pagina.getByRole('link', { name: 'Misa dominical' }).click();
  revisar(await esperar(() => pagina.getByRole('heading', { level: 1, name: 'Misa dominical' }).isVisible()), 'abre el detalle');
  igual(await pagina.locator('.rep-hora').first().innerText(), '9:00:04 a. m.', 'hora de El Salvador con segundos');
  igual(await pagina.locator('.rep-suceso:visible').count(), 6, 'los seis sucesos');
  igual(await pagina.locator('.rep-que b b').count(), 0, 'el texto de la app no es HTML');
  await captura(pagina, 'detalle-claro', { fullPage: true });
  const filtroSenal = pagina.getByRole('button', { name: 'Señal · 1' });
  await filtroSenal.click();
  igual(await filtroSenal.getAttribute('aria-pressed'), 'true', 'el filtro queda marcado');
  igual(await pagina.locator('.rep-suceso:visible').count(), 1, 'y deja uno');

  console.log('Impresión');
  await pagina.evaluate(() => document.documentElement.setAttribute('data-st-tema', 'oscuro'));
  await captura(pagina, 'detalle-oscuro');
  await pagina.emulateMedia({ media: 'print' });
  igual(await pagina.locator('.rep-suceso:visible').count(), 6, 'al imprimir sale todo, aunque haya un filtro');
  for (const s of ['.pv-encabezado', '.pv-menu', '.rep-filtros', '.pv-seccion-cabeza-acciones', '.pv-migas']) revisar(!(await pagina.locator(s).first().isVisible()), `sin ${s}`);
  revisar(await pagina.locator('.rep-impreso').isVisible(), 'con el nombre de la parroquia');
  igual(await pagina.locator('.rep-detalle h1').evaluate((e) => getComputedStyle(e).color), 'rgb(15, 23, 38)', 'en claro aunque el editor esté en oscuro');
  if (CAPTURAS) await pagina.pdf({ path: `${CAPTURAS}/detalle.pdf`, format: 'Letter' });
  await captura(pagina, 'detalle-impreso', { fullPage: true });
  await pagina.emulateMedia({ media: null });

  console.log('Celular');
  await pagina.setViewportSize({ width: 375, height: 812 });
  await captura(pagina, 'detalle-celular', { fullPage: true });
  igual(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'el detalle no se sale de lado');
  await pagina.goto(`${base}?mes=${MES}`);
  await pagina.getByRole('table').waitFor();
  igual(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'la lista no se sale de lado');
  igual(await pagina.locator('.rep-tabla tbody tr').first().evaluate((e) => getComputedStyle(e).display), 'block', 'las filas son tarjetas');
  revisar(await pagina.getByText('Transmitió').first().isVisible(), 'la lista sigue con sus datos');
  await captura(pagina, 'lista-celular', { fullPage: true });
  await pagina.setViewportSize(VIEWPORT);

  console.log('No encontrado');
  for (const id of ['no-es-un-id', crypto.randomUUID(), ajena.id]) {
    await pagina.goto(`${base}/${id}`);
    revisar(await esperar(() => pagina.getByRole('heading', { name: 'No encontramos ese reporte' }).isVisible()), `«No encontramos ese reporte» con ${id === ajena.id ? 'uno de otra parroquia' : id}`);
    revisar(await pagina.locator('.pv-menu').isVisible(), 'dentro del marco');
  }
  igual(await pagina.getByRole('link', { name: 'Ver los reportes' }).getAttribute('href'), `/editor/p/${P.slug}/reportes`, 'con enlace a Reportes');

  console.log('Borrar');
  await pagina.goto(`${base}/${filas[0].id}`);
  await pagina.getByRole('button', { name: 'Borrar reporte' }).click();
  const dialogo = pagina.locator('dialog[open]');
  revisar(await dialogo.getByText('Se borra para todos y no se puede recuperar.').isVisible(), 'pide confirmación');
  await captura(pagina, 'borrar');
  await pagina.route('**/editor/api/**/reportes/**', (r) => r.abort());
  await dialogo.getByRole('button', { name: 'Borrar' }).click();
  revisar(await esperar(() => dialogo.getByRole('alert').isVisible()), 'sin red se ve el error');
  await pagina.unroute('**/editor/api/**/reportes/**');
  await dialogo.getByRole('button', { name: 'Borrar' }).click();
  revisar(await esperar(async () => pagina.url().endsWith(`/reportes?mes=${MES}`)), 'al borrar vuelve a la lista del mismo mes');
  revisar(await esperar(async () => (await pagina.getByRole('row').count()) === 3), 'sin el borrado');
  igual((await servicio.from('reportes').select('id').eq('id', filas[0].id)).data.length, 0, 'y no está en la base');
} finally {
  await navegador.close();
  await limpiar();
}
terminar('Reportes');
