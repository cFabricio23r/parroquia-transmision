// Ancho de celular (360, 375 y 390 px; revisión fix2 · acceso): el encabezado del editor entra sin cortar
// «Parroquia en Vivo» ni el subtítulo, el chip del borrador va en una línea con el estado del guardado al
// lado y de la cuenta se ve el avatar (revisión de QA del rediseño: el nombre cortado no decía nada; sigue
// en el nombre accesible del enlace). En la administración, la caja que recomienda la computadora, el
// nombre de quien entra y ninguna página se corre de lado. Zonas de toque de 44 px.
import { chromium } from 'playwright';
import { BASE, CLAVE, entrar, igual, limpiar, prepararParroquia, revisar, servicio, sufijo, terminar, fallar } from './lib/editor.mjs';

const AVISO_ADMIN =
  'La administración está pensada para una computadora. Desde el celular puedes mirar, pero para trabajar usa una pantalla más grande.';

/** Medidas del encabezado: cada parte dentro de la pantalla, sin recortes y en cuántas líneas. */
const medirEncabezado = (p) =>
  p.evaluate(() => {
    const parte = (s) => {
      const e = document.querySelector(s);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      const linea = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      return {
        visible: cs.display !== 'none' && r.width > 0 && r.height > 0,
        dentro: r.left >= -0.5 && r.right <= innerWidth + 0.5,
        recortado: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1,
        lineas: Math.round((r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / linea),
        abajo: r.bottom,
        centro: (r.top + r.bottom) / 2,
        ancho: r.width,
        alto: r.height,
      };
    };
    const enc = document.querySelector('header.pv-encabezado').getBoundingClientRect();
    return {
      encabezado: enc.bottom,
      titulo: parte('.pv-encabezado-titulo'),
      sub: parte('.pv-encabezado-sub'),
      chip: parte('.pv-chip-borrador'),
      guardado: parte('.pv-guardado'),
      publicar: parte('.pv-encabezado-publicar'),
      modo: parte('.pv-boton-icono'),
      cuenta: parte('a.pv-usuario'),
      nombre: parte('.pv-usuario-etiqueta'),
      avatar: parte('.pv-avatar'),
      anchoPagina: document.documentElement.scrollWidth,
      ancho: innerWidth,
    };
  });

const navegador = await chromium.launch();
try {
  const p = await prepararParroquia();
  for (const ancho of [360, 375, 390]) {
    console.log(`Editor a ${ancho} px`);
    const pg = await (await navegador.newContext({ viewport: { width: ancho, height: 812 } })).newPage();
    await entrar(pg, p.correo);
    await pg.goto(`${BASE}/editor/p/${p.slug}`);
    await pg.locator('.pv-chip-borrador').waitFor();
    const m = await medirEncabezado(pg);
    revisar(m.titulo.visible && m.titulo.dentro && !m.titulo.recortado, '«Parroquia en Vivo» se ve entero');
    igual(m.titulo.lineas, 1, '«Parroquia en Vivo» en una línea');
    revisar(m.sub.visible && m.sub.dentro && !m.sub.recortado, 'el subtítulo se ve entero');
    revisar(m.chip.visible && m.chip.dentro, 'el chip del borrador se ve');
    igual(m.chip.lineas, 1, 'el chip del borrador en una línea');
    // El estado del guardado se ve también en el celular, en la misma fila que el chip.
    revisar(m.guardado.visible && m.guardado.dentro && !m.guardado.recortado, 'el estado del guardado se ve');
    revisar(Math.abs(m.guardado.centro - m.chip.centro) <= 2, `el estado del guardado va en la fila del chip (centros ${m.guardado.centro} y ${m.chip.centro})`);
    igual(await pg.locator('.pv-guardado').getAttribute('role'), 'status', 'y sigue siendo un role="status"');
    // De la cuenta queda el avatar: el nombre, cortado, no decía nada. El enlace conserva su nombre accesible.
    revisar(!m.nombre.visible, 'el nombre de quien edita no se dibuja (iría cortado)');
    revisar(m.avatar.visible && m.avatar.dentro, 'se ve su avatar');
    const cuenta = pg.locator('header a.pv-usuario');
    igual(await cuenta.getAttribute('aria-label'), 'Mi cuenta: María López · Coordinador', 'el enlace de la cuenta sigue diciendo quién es');
    igual(await cuenta.getAttribute('title'), 'María López · Coordinador', 'y lo muestra al pasar el puntero');
    revisar(m.publicar.visible && m.publicar.dentro && !m.publicar.recortado, '«Revisar y publicar» se ve entero');
    // Zonas de toque: 44 px.
    revisar(m.publicar.alto >= 44, `«Revisar y publicar» mide 44 px de alto o más (mide ${m.publicar.alto})`);
    revisar(m.modo.ancho >= 44 && m.modo.alto >= 44, `el botón de modo mide 44 × 44 o más (mide ${m.modo.ancho}x${m.modo.alto})`);
    revisar(m.cuenta.alto >= 44, `el enlace de la cuenta mide 44 px de alto o más (mide ${m.cuenta.alto})`);
    const altosMenu = await pg.locator('nav[aria-label="Secciones del editor"] a').evaluateAll((l) => l.map((a) => a.getBoundingClientRect().height));
    revisar(altosMenu.length === 12 && altosMenu.every((h) => h >= 44), `los 12 ítems del menú miden 44 px o más (el menor mide ${Math.min(...altosMenu)})`);
    for (const k of ['titulo', 'sub', 'chip', 'guardado', 'publicar', 'modo', 'avatar'])
      revisar(m[k].abajo <= m.encabezado + 0.5, `${k} dentro de la barra`);
    igual(m.anchoPagina, m.ancho, 'la página no se corre de lado');
    if (ancho === 375) {
      // Los botones compactos de una imagen («Cambiar», «Elegir de la galería») y los campos de color: 44 px.
      await pg.goto(`${BASE}/editor/p/${p.slug}/identidad`);
      await pg.getByRole('heading', { level: 1 }).first().waitFor();
      const compactos = await pg.locator('.pv-imagen-acciones .pv-boton--compacto').evaluateAll((l) => l.map((b) => `${b.textContent.trim()}: ${b.getBoundingClientRect().height}`));
      revisar(compactos.length > 0 && compactos.every((t) => Number(t.split(': ')[1]) >= 44), `Identidad: los botones compactos de imagen miden 44 px o más (${compactos.join(', ')})`);
      const colores = await pg.locator('.pv-color .pv-color-input').evaluateAll((l) => l.map((c) => c.getBoundingClientRect().height));
      revisar(colores.length === 3 && colores.every((h) => h >= 44), `Identidad: los tres campos de color miden 44 px o más (${colores.join(', ')})`);
      igual(await pg.evaluate(() => document.documentElement.scrollWidth), ancho, 'Identidad: la página no se corre de lado');
      await pg.goto(`${BASE}/editor/p/${p.slug}/rotulos`);
      await pg.locator('.pv-color-select').first().waitFor();
      const selects = await pg.locator('.pv-color-select').evaluateAll((l) => l.map((c) => c.getBoundingClientRect().height));
      revisar(selects.length === 2 && selects.every((h) => h >= 44), `Rótulos: los dos desplegables de color miden 44 px o más (${selects.join(', ')})`);
      igual(await pg.evaluate(() => document.documentElement.scrollWidth), ancho, 'Rótulos: la página no se corre de lado');
    }
    await pg.context().close();
  }

  console.log('Administración a 375 px');
  const { data: u, error } = await servicio.auth.admin.createUser({ email: `celular-admin-${sufijo()}@prueba.test`, password: CLAVE, email_confirm: true });
  if (error) throw error;
  try {
    await servicio.from('administradores').insert({ usuario_id: u.user.id });
    const pa = await (await navegador.newContext({ viewport: { width: 375, height: 812 } })).newPage();
    await pa.goto(`${BASE}/editor/entrar`);
    await pa.getByLabel('Correo').fill(u.user.email);
    await pa.getByLabel('Contraseña', { exact: true }).fill(CLAVE);
    await pa.getByRole('button', { name: 'Entrar', exact: true }).click();
    // 60 s: la base local compartida junta cientos de parroquias de pruebas viejas y C1 de un admin tarda.
    await pa.waitForURL((url) => !url.pathname.startsWith('/editor/entrar'), { timeout: 60_000 });
    for (const [ruta, nombre] of [
      ['/editor/admin', 'Parroquias'],
      ['/editor/admin/coordinadores', 'Coordinadores'],
      ['/editor/admin/registro', 'Registro'],
    ]) {
      await pa.goto(`${BASE}${ruta}`, { timeout: 60_000 });
      await pa.locator('h1').first().waitFor();
      const aviso = pa.locator('.pv-info', { hasText: AVISO_ADMIN });
      revisar(await aviso.isVisible(), `${nombre}: la caja que recomienda la computadora`);
      igual(await pa.evaluate(() => document.documentElement.scrollWidth), 375, `${nombre}: la página no se corre de lado`);
      const m = await medirEncabezado(pa);
      revisar(m.titulo.visible && !m.titulo.recortado && m.titulo.lineas === 1, `${nombre}: «Parroquia en Vivo» entero y en una línea`);
      revisar(m.nombre.visible && m.nombre.dentro, `${nombre}: se ve el nombre de quien entra`);
    }
    // La tabla se desplaza dentro de su caja, no la página.
    await pa.goto(`${BASE}/editor/admin/coordinadores`, { timeout: 60_000 });
    const tabla = pa.locator('[role="table"]').first();
    await tabla.waitFor();
    revisar(await tabla.evaluate((e) => getComputedStyle(e).overflowX === 'auto' && e.clientWidth <= innerWidth), 'Coordinadores: la tabla se desplaza dentro de su caja');
    await pa.context().close();
    const pe = await (await navegador.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await pe.goto(`${BASE}/editor/entrar`);
    await pe.getByLabel('Correo').fill(u.user.email);
    await pe.getByLabel('Contraseña', { exact: true }).fill(CLAVE);
    await pe.getByRole('button', { name: 'Entrar', exact: true }).click();
    await pe.waitForURL((url) => !url.pathname.startsWith('/editor/entrar'), { timeout: 60_000 });
    await pe.goto(`${BASE}/editor/admin`, { timeout: 60_000 });
    await pe.locator('h1').first().waitFor();
    revisar(!(await pe.locator('.pv-info', { hasText: AVISO_ADMIN }).isVisible()), 'en la computadora la caja no aparece');
    igual(Math.round((await pe.locator('header.pv-encabezado').boundingBox()).height), 64, 'en la computadora el encabezado sigue en 64 px');
    await pe.context().close();
  } finally {
    await servicio.from('administradores').delete().eq('usuario_id', u.user.id);
    await servicio.auth.admin.deleteUser(u.user.id);
  }
} catch (e) {
  console.error(e);
  fallar();
} finally {
  await limpiar();
  await navegador.close();
}
process.exit(terminar('ancho de celular'));
