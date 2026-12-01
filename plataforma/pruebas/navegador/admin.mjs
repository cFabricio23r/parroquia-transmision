// Pruebas de navegador de la administración (plan 5: marco, D1, D2 y D3), contra `next dev` + Supabase
// local. Slugs y correos con sufijo aleatorio; todo lo creado se borra al final.
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';
import { BASE, CLAVE, VIEWPORT, camposSinEtiqueta, entrar, igual, revisar, servicio, sufijo, terminar } from './lib/editor.mjs';
import { CLARO, OSCURO } from './lib/tokens.mjs';

const creadas = { parroquias: [], usuarios: [], correos: [] };
const estilo = (loc, prop) => loc.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), prop);
const punto = (loc) => loc.evaluate((e) => getComputedStyle(e, '::before').backgroundColor);
const idActivo = (pg) => pg.evaluate(() => document.activeElement?.id ?? null);
/** Las acciones de servidor van por POST a la página: con `abortar` se corta la conexión; si no, se retienen hasta `quitar()`. */
async function interceptarAcciones(pg, ruta, abortar) {
  let soltar;
  const espera = new Promise((ok) => (soltar = ok));
  const filtro = (u) => u.pathname === ruta;
  await pg.route(filtro, async (r) => {
    if (r.request().method() !== 'POST') return r.continue();
    if (abortar) return r.abort();
    await espera;
    return r.continue().catch(() => {});
  });
  return {
    quitar: async () => {
      soltar();
      await pg.unroute(filtro);
    },
  };
}
const enPantalla = (loc) =>
  loc.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
  });

async function crearUsuario(prefijo, nombre) {
  const correo = `${prefijo}-${sufijo()}@prueba.test`;
  const { data, error } = await servicio.auth.admin.createUser({ email: correo, password: CLAVE, email_confirm: true });
  if (error) throw error;
  creadas.usuarios.push(data.user.id);
  if (nombre) {
    const { error: ep } = await servicio.from('perfiles').upsert({ usuario_id: data.user.id, nombre });
    if (ep) throw ep;
  }
  return { id: data.user.id, correo };
}
async function crearParroquia(nombre, config) {
  const slug = `adm-${sufijo()}`;
  const nombreFinal = `${nombre} ${slug}`;
  const { data, error } = await servicio.from('parroquias').insert({ slug, nombre: nombreFinal }).select('id, slug, nombre').single();
  if (error) throw error;
  creadas.parroquias.push(data.id);
  const { error: eb } = await servicio.from('borradores').insert({ parroquia_id: data.id, config: config ?? { nombre: nombreFinal, lugar: 'Lugar de prueba' } });
  if (eb) throw eb;
  return data;
}
async function hacerMiembro(parroquiaId, usuarioId) {
  const { error } = await servicio.from('miembros').insert({ parroquia_id: parroquiaId, usuario_id: usuarioId });
  if (error) throw error;
}
async function limpiar() {
  for (const id of creadas.parroquias) await servicio.from('parroquias').delete().eq('id', id);
  for (const correo of creadas.correos) await servicio.from('invitaciones').delete().eq('correo', correo);
  for (const id of creadas.usuarios) await servicio.auth.admin.deleteUser(id);
}

const navegador = await chromium.launch();
const nuevaPagina = async () => {
  const contexto = await navegador.newContext({ viewport: VIEWPORT });
  const pagina = await contexto.newPage();
  pagina.on('pageerror', (e) => revisar(false, `error de JavaScript: ${e.message}`));
  return pagina;
};

try {
  const admin = await crearUsuario('adm-admin', 'María Admin');
  const { error: ea } = await servicio.from('administradores').insert({ usuario_id: admin.id });
  if (ea) throw ea;
  const p = await nuevaPagina();
  await entrar(p, admin.correo);

  // ---------------- Marco ----------------
  console.log('Marco del admin');
  await p.goto(`${BASE}/editor/admin`);
  revisar((await p.locator('header.pv-encabezado').textContent()).includes('Administración de la vicaría'), 'encabezado con «Administración de la vicaría»');
  const nav = p.locator('nav[aria-label="Secciones"]');
  igual(await nav.locator('a').allTextContents().then((t) => t.join('|')), 'Parroquias|Personas|Registro', 'las tres pestañas');
  const actual = nav.locator('a[aria-current="page"]');
  igual(await actual.textContent(), 'Parroquias', 'Parroquias es la actual');
  revisar((await estilo(actual, 'box-shadow')).includes(CLARO.primario), 'la actual con la línea azul');
  igual(await estilo(p.locator('main'), 'padding'), '24px 32px 28px', 'main con relleno 24 32 28');
  igual((await camposSinEtiqueta(p)).length, 0, 'D1 sin campos sin etiqueta');
  await p.goto(`${BASE}/editor/admin/coordinadores`);
  igual(await p.locator('nav[aria-label="Secciones"] a[aria-current="page"]').textContent(), 'Personas', 'en D2 la actual es Personas');
  igual((await camposSinEtiqueta(p)).length, 0, 'D2 sin campos sin etiqueta');
  await p.goto(`${BASE}/editor/admin/registro`);
  igual(await p.locator('nav[aria-label="Secciones"] a[aria-current="page"]').textContent(), 'Registro', 'en D3 la actual es Registro');
  igual((await camposSinEtiqueta(p)).length, 0, 'D3 sin campos sin etiqueta');

  const vieja = await crearParroquia('Vieja');
  await p.goto(`${BASE}/editor/admin/parroquia/${vieja.slug}`);
  await p.waitForURL((u) => u.pathname === '/editor/admin/coordinadores', { timeout: 15_000 });
  igual(new URL(p.url()).search, `?parroquia=${vieja.slug}`, 'la ruta vieja redirige a Personas filtrado');

  const coord = await crearUsuario('adm-coord', 'Coord Prueba');
  await hacerMiembro(vieja.id, coord.id);
  const pc = await nuevaPagina();
  await entrar(pc, coord.correo);
  await pc.goto(`${BASE}/editor/admin`);
  revisar((await pc.locator('main').getByRole('alert').textContent()).includes('Solo un administrador puede hacer esto'), 'un coordinador ve el aviso de solo admin');
  revisar(await pc.getByRole('link', { name: 'Volver' }).isVisible(), 'y el botón Volver');
  igual(await pc.locator('nav[aria-label="Secciones"]').count(), 0, 'sin pestañas para el coordinador');
  {
    // Ronda 2: el aviso del layout no basta; las páginas tampoco pueden mandar datos en el HTML ni en el RSC.
    const ajena = await crearParroquia('Ajena');
    const victima = await crearUsuario('adm-victima', 'Víctima Ajena');
    await hacerMiembro(ajena.id, victima.id);
    const invitada = `adm-invitada-${sufijo()}@prueba.test`;
    creadas.correos.push(invitada);
    {
      const { error } = await servicio.from('invitaciones').insert({
        correo: invitada,
        rol: 'coordinador',
        parroquia_id: ajena.id,
        token_hash: `prueba-${sufijo()}`,
        vence_en: new Date(Date.now() + 86_400_000).toISOString(),
      });
      if (error) throw error;
      const { error: er } = await servicio.from('registro').insert({ parroquia_id: ajena.id, usuario_id: null, accion: 'invitar', detalle: { correo: invitada } });
      if (er) throw er;
    }
    for (const ruta of ['/editor/admin', '/editor/admin/coordinadores', '/editor/admin/registro']) {
      for (const [modo, headers] of [
        ['HTML', {}],
        ['RSC', { RSC: '1' }],
      ]) {
        const r = await pc.request.get(`${BASE}${ruta}`, { headers });
        const cuerpo = await r.text();
        revisar(
          ![victima.correo, invitada, ajena.slug].some((t) => cuerpo.includes(t)),
          `${modo} de ${ruta} para un coordinador: sin correos ni parroquias ajenas`,
        );
      }
    }
  }
  await pc.context().close();

  const anonima = await nuevaPagina();
  await anonima.goto(`${BASE}/editor/admin`);
  await anonima.waitForURL((u) => u.pathname === '/editor/entrar', { timeout: 15_000 });
  revisar(true, 'sin sesión va a entrar');
  await anonima.context().close();

  // ---------------- D1 · Parroquias ----------------
  console.log('D1 · Parroquias');
  const pub = await crearParroquia('Publicada', { nombre: 'Publicada', lugar: 'Lugar del borrador', colores: {} });
  {
    const { error } = await servicio.from('versiones').insert({ parroquia_id: pub.id, numero: 1, config: { nombre: pub.nombre, lugar: 'Lugar uno' } });
    if (error) throw error;
  }
  const sinConf = await crearParroquia('Sin configurar');
  const correoInv = `adm-inv-${sufijo()}@prueba.test`;
  creadas.correos.push(correoInv);
  {
    const { error } = await servicio.from('invitaciones').insert({
      correo: correoInv,
      rol: 'coordinador',
      parroquia_id: sinConf.id,
      token_hash: `prueba-${sufijo()}`,
      vence_en: new Date(Date.now() + 86_400_000).toISOString(),
    });
    if (error) throw error;
  }
  const deAna = await crearParroquia('De Ana', { nombre: 'De Ana', lugar: 'Lugar de Ana', colores: {} });
  const ana = await crearUsuario('adm-ana', 'Ana Pérez');
  await hacerMiembro(deAna.id, ana.id);

  await p.goto(`${BASE}/editor/admin`);
  igual(await p.locator('main h1').textContent(), 'Parroquias de la vicaría', 'h1 de D1');
  revisar(await p.getByRole('button', { name: 'Nueva parroquia' }).isVisible(), 'botón «Nueva parroquia»');
  const cabecera = p.locator('[role="table"] [role="columnheader"]');
  igual((await cabecera.allInnerTexts()).slice(0, 6).join('|'), 'PARROQUIA|LINK|ESTADO|PERSONAS|FACEBOOK|EN LA APP', 'cabecera de la tabla');
  const fila = (pq) => p.locator('[role="row"]', { hasText: pq.slug });
  const chipPub = fila(pub).locator('.pv-chip').first();
  igual(await chipPub.textContent(), 'Publicada · v1', 'chip de la publicada');
  igual(await estilo(chipPub, 'border-top-color'), CLARO.bordeFuerte, 'chip con borde');
  igual(await punto(chipPub), CLARO.verde, 'y el punto verde');
  {
    // Modo oscuro (el del sistema): el mismo chip, la barra y la pestaña actual con los colores oscuros.
    await p.emulateMedia({ colorScheme: 'dark' });
    igual(await punto(chipPub), OSCURO.verde, 'oscuro: punto del chip');
    igual(await estilo(p.locator('header.pv-encabezado'), 'background-color'), OSCURO.fondo, 'oscuro: barra');
    revisar((await estilo(p.locator('nav[aria-label="Secciones"] a[aria-current="page"]'), 'box-shadow')).includes(OSCURO.primario), 'oscuro: la pestaña actual');
    await p.emulateMedia({ colorScheme: 'light' });
  }
  const lugarPub = fila(pub).locator('.pv-admin-sub');
  igual(await lugarPub.textContent(), 'Lugar uno', 'el lugar sale de la versión publicada');
  igual(await estilo(lugarPub, 'font-size'), '12px', 'lugar en 12 px');
  revisar((await estilo(fila(pub).locator('.pv-admin-slug'), 'font-family')).includes('monospace'), 'slug en monoespaciada');
  igual(await fila(pub).locator('.pv-admin-slug').textContent(), `/${pub.slug}`, 'el link con su barra');
  igual(await fila(sinConf).locator('.pv-chip').first().textContent(), 'Sin configurar', 'chip «Sin configurar»');
  revisar((await fila(sinConf).textContent()).includes('0: invitación enviada'), 'columna Personas: 0 e «invitación enviada» para el lector');
  igual(await fila(deAna).locator('.pv-chip').first().textContent(), 'Borrador', 'chip «Borrador»');
  revisar((await fila(deAna).textContent()).includes('1: Ana Pérez'), 'columna Personas: 1, y quién es');
  {
    // «Ver la guía»: los pasos completos (con los de Meta) en un diálogo.
    const guia = p.getByRole('button', { name: 'Ver la guía' });
    await guia.click();
    const dlgGuia = p.getByRole('dialog', { name: 'Conectar Facebook' });
    igual(await dlgGuia.locator('ol li').count(), 3, 'la guía de Facebook trae los tres pasos');
    revisar((await dlgGuia.textContent()).includes('«tester»'), 'con la invitación de Meta');
    await dlgGuia.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
    revisar(await guia.evaluate((e) => e === document.activeElement), 'el foco vuelve a «Ver la guía»');
  }
  igual(await p.getByRole('link', { name: `Ver ${pub.nombre}` }).getAttribute('href'), `/editor/p/${pub.slug}`, '«Ver» lleva al editor');

  // «Visible en la app» (etapa 3a, Decisión 14): empieza apagado, se prende, se anuncia y queda guardado.
  {
    const interruptor = p.getByRole('switch', { name: `Visible en la app: ${pub.nombre}` });
    igual(await interruptor.getAttribute('aria-checked'), 'false', '«Visible en la app» empieza apagado');
    await interruptor.click();
    const anuncioVisible = p.getByRole('status').filter({ hasText: 'ya sale en la app' });
    await anuncioVisible.waitFor({ timeout: 15_000 });
    igual(await anuncioVisible.textContent(), `${pub.nombre} ya sale en la app.`, 'anuncia que ya sale en la app');
    await p.waitForFunction(
      (nombre) => document.querySelector(`[role="switch"][aria-label="Visible en la app: ${nombre}"]`)?.getAttribute('aria-checked') === 'true',
      pub.nombre,
      { timeout: 15_000 },
    );
    revisar(true, 'el interruptor pasa a encendido');
    await p.reload();
    igual(
      await p.getByRole('switch', { name: `Visible en la app: ${pub.nombre}` }).getAttribute('aria-checked'),
      'true',
      'al recargar sigue encendido',
    );
    igual((await camposSinEtiqueta(p)).length, 0, 'D1 con el interruptor, sin campos sin etiqueta');
  }

  // Nueva parroquia
  const botonNueva = p.getByRole('button', { name: 'Nueva parroquia' });
  await botonNueva.click();
  const dlgNueva = p.getByRole('dialog', { name: 'Nueva parroquia' });
  revisar(await dlgNueva.isVisible(), 'abre el diálogo «Nueva parroquia»');
  igual(await estilo(dlgNueva, 'width'), '480px', 'diálogo de 480 px');
  await dlgNueva.getByRole('button', { name: 'Crear parroquia' }).click();
  await dlgNueva.locator('#nueva-nombre-error').waitFor({ timeout: 15_000 }).catch(() => {});
  igual(
    (await dlgNueva.locator('.pv-campo-error').allTextContents()).join('|'),
    'Escribe el nombre de la parroquia.|Escribe el lugar.',
    'vacío: errores en Nombre y Lugar, en orden, sin culpar al Link',
  );
  igual(await idActivo(p), 'nueva-nombre', 'con errores, el foco va al primer campo inválido (Nombre)');
  await dlgNueva.getByLabel('Nombre de la parroquia').fill('Santa Lucía Mártir');
  igual(await dlgNueva.locator('#nueva-nombre-error').count(), 0, 'escribir el nombre quita su error');
  await dlgNueva.getByLabel('Nombre de la parroquia').fill('');
  const suf = sufijo();
  await dlgNueva.getByLabel('Nombre de la parroquia').fill(`Parroquia Santa Lucía ${suf}`);
  igual(await dlgNueva.getByLabel('Link').inputValue(), `santa-lucia-${suf}`, 'el link se sugiere del nombre');
  revisar(
    (await dlgNueva.textContent()).includes(`Va en la dirección: …/santa-lucia-${suf}/pantalla.html. No se puede cambiar después.`),
    'la ayuda del link muestra la dirección',
  );
  await dlgNueva.getByRole('button', { name: 'Crear parroquia' }).click();
  await p.waitForTimeout(800);
  revisar((await dlgNueva.locator('#nueva-lugar-error').count()) === 1, 'sin lugar: error en el campo Lugar');
  igual(await idActivo(p), 'nueva-lugar', 'y el foco va a Lugar, que lee su error');
  await dlgNueva.getByLabel('Lugar').fill('Chalchuapa, Santa Ana');
  igual(await dlgNueva.locator('#nueva-lugar-error').count(), 0, 'escribir el lugar quita su error');
  await dlgNueva.getByRole('button', { name: 'Crear parroquia' }).click();
  await p.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 15_000 });
  const filaNueva = p.locator('[role="row"]', { hasText: `santa-lucia-${suf}` });
  await filaNueva.waitFor({ timeout: 15_000 });
  igual(await filaNueva.locator('.pv-chip').first().textContent(), 'Sin configurar', 'la nueva aparece «Sin configurar»');
  revisar(
    (await p.getByRole('status').filter({ hasText: 'Creaste' }).textContent()).includes(
      `Creaste Parroquia Santa Lucía ${suf}. Ahora puedes invitar a quien la va a configurar.`,
    ),
    'anuncia «Creaste …»',
  );
  igual(
    await p.getByRole('status').filter({ hasText: 'Creaste' }).getByRole('link', { name: 'Invitar persona' }).getAttribute('href'),
    `/editor/admin/coordinadores?parroquia=santa-lucia-${suf}`,
    'con el enlace «Invitar persona»',
  );
  igual(await p.evaluate(() => document.activeElement?.textContent), 'Nueva parroquia', 'el foco vuelve al botón que abrió el diálogo');
  {
    const { data } = await servicio.from('parroquias').select('id').eq('slug', `santa-lucia-${suf}`).single();
    if (data) creadas.parroquias.push(data.id);
  }

  // Desactivar
  const botonDes = p.getByRole('button', { name: `Desactivar ${deAna.nombre}` });
  const masDe = (pq) => p.getByRole('button', { name: `Más acciones de ${pq.nombre}` });
  revisar(!(await botonDes.isVisible()), '«Desactivar» espera dentro de «Más acciones»');
  await masDe(deAna).click();
  revisar(await enPantalla(botonDes), '«Más acciones» muestra «Desactivar»');
  await p.keyboard.press('Escape');
  revisar(!(await botonDes.isVisible()), 'Escape cierra el menú');
  await masDe(deAna).click();
  await botonDes.click();
  const dlgDes = p.getByRole('dialog', { name: 'Desactivar parroquia' });
  igual(
    await dlgDes.locator('p').first().textContent(),
    `¿Desactivar «${deAna.nombre}»? Desactivar no borra nada: el link deja de funcionar y sus coordinadores pierden el acceso. Se puede reactivar.`,
    'texto del diálogo «Desactivar parroquia»',
  );
  await dlgDes.getByRole('button', { name: 'Cancelar' }).click();
  igual(await fila(deAna).locator('.pv-chip').first().textContent(), 'Borrador', 'Cancelar no cambia nada');
  igual(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), `Más acciones de ${deAna.nombre}`, 'el foco vuelve a «Más acciones»');
  await masDe(deAna).click();
  await botonDes.click();
  await dlgDes.getByRole('button', { name: 'Sí, desactivar' }).click();
  const chipEs = (slug, texto) =>
    p.waitForFunction(
      ([s, t]) => [...document.querySelectorAll('[role="row"]')].find((r) => r.textContent.includes(s))?.querySelector('.pv-chip')?.textContent === t,
      [slug, texto],
      { timeout: 15_000 },
    );
  await chipEs(deAna.slug, 'Desactivada');
  revisar(true, 'chip «Desactivada»');
  const focoEn = (n) =>
    p.waitForFunction((x) => document.activeElement?.getAttribute('aria-label') === x, n, { timeout: 15_000 }).catch(() => {});
  await focoEn(`Reactivar ${deAna.nombre}`);
  igual(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), `Reactivar ${deAna.nombre}`, 'tras desactivar, el foco va a «Reactivar» de esa fila');
  revisar(await enPantalla(p.getByRole('status').filter({ hasText: 'quedó desactivada' })), 'el anuncio de la desactivación se ve en pantalla');
  igual((await fila(deAna).getByRole('button').allTextContents()).join('|'), 'Reactivar', 'solo el botón «Reactivar»');
  igual(await estilo(fila(deAna).locator('b').first(), 'color'), CLARO.grisChipTexto, 'nombre en gris');

  const pa = await nuevaPagina();
  await pa.goto(`${BASE}/editor/entrar`);
  await pa.getByLabel('Correo').fill(ana.correo);
  await pa.getByLabel('Contraseña', { exact: true }).fill(CLAVE);
  await pa.getByRole('button', { name: 'Entrar', exact: true }).click();
  await pa.waitForURL((u) => !u.pathname.startsWith('/editor/entrar'), { timeout: 15_000 });
  revisar((await pa.locator('main').textContent()).includes('Sin parroquia asignada'), 'Ana en /editor: «Sin parroquia asignada»');
  await pa.goto(`${BASE}/editor/p/${deAna.slug}`);
  revisar((await pa.locator('main').textContent()).includes('No encontramos esa parroquia'), 'Ana en su editor: no encontrada');

  await p.goto(`${BASE}/editor`);
  const filaC1 = p.locator('li', { hasText: deAna.nombre });
  igual(await filaC1.locator('.pv-chip').textContent(), 'Desactivada', 'C1 del admin: chip «Desactivada»');

  await p.goto(`${BASE}/editor/admin`);
  {
    // Revisión fix2: el error de una acción de fila salía muy arriba, fuera de la pantalla.
    await p.setViewportSize({ width: VIEWPORT.width, height: 200 });
    const corte = await interceptarAcciones(p, '/editor/admin', true);
    const reactivar = p.getByRole('button', { name: `Reactivar ${deAna.nombre}` });
    // Una lista larga arriba de la fila (como con muchas parroquias): el margen la empuja hacia abajo.
    await p.locator('main [role="table"]').evaluate((e) => (e.style.marginTop = '1500px'));
    await reactivar.evaluate((e) => e.scrollIntoView({ block: 'end' }));
    revisar(await p.evaluate(() => window.scrollY > 1000), 'D1: la fila quedó abajo (la página está desplazada)');
    await reactivar.click();
    const alerta = p.locator('main').getByRole('alert');
    await alerta.waitFor({ timeout: 15_000 });
    revisar(await enPantalla(alerta), 'D1: el error de «Reactivar» se ve en pantalla aunque la fila esté abajo');
    await corte.quitar();
    await p.setViewportSize(VIEWPORT);
    await p.reload();
  }
  await p.getByRole('button', { name: `Reactivar ${deAna.nombre}` }).click();
  const anuncio = p.getByRole('status').filter({ hasText: 'activa otra vez' });
  await anuncio.waitFor({ timeout: 15_000 });
  igual(await anuncio.textContent(), `${deAna.nombre} está activa otra vez. Vuelve a salir en OBS después del próximo despliegue.`, 'anuncia la reactivación');
  await chipEs(deAna.slug, 'Borrador');
  revisar(true, 'vuelve a «Borrador»');
  await focoEn(`Más acciones de ${deAna.nombre}`);
  igual(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), `Más acciones de ${deAna.nombre}`, 'tras reactivar, el foco va a «Más acciones» de esa fila');
  revisar(await enPantalla(anuncio), 'el anuncio de la reactivación se ve en pantalla');
  await pa.goto(`${BASE}/editor/p/${deAna.slug}`);
  revisar(!(await pa.locator('body').textContent()).includes('No encontramos esa parroquia'), 'Ana vuelve a entrar al editor');
  await pa.context().close();
  igual((await camposSinEtiqueta(p)).length, 0, 'D1 sin campos sin etiqueta al final');

  // ---------------- D2 · Personas ----------------
  console.log('D2 · Personas');
  const A = await crearParroquia('Alfa');
  const B = await crearParroquia('Beta');
  const anaD2 = await crearUsuario('adm-ana2', 'Ana Pérez');
  await hacerMiembro(A.id, anaD2.id);
  {
    const anonimo = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const { error } = await anonimo.auth.signInWithPassword({ email: anaD2.correo, password: CLAVE }); // ya entró una vez
    if (error) throw error;
  }
  const vigente = `adm-vig-${sufijo()}@prueba.test`;
  const vencida = `adm-ven-${sufijo()}@prueba.test`;
  creadas.correos.push(vigente, vencida);
  for (const [correo, parroquia, dias] of [
    [vigente, A, 5],
    [vencida, B, -1],
  ]) {
    const { error } = await servicio.from('invitaciones').insert({
      correo,
      rol: 'coordinador',
      parroquia_id: parroquia.id,
      token_hash: `prueba-${sufijo()}`,
      vence_en: new Date(Date.now() + dias * 86_400_000).toISOString(),
    });
    if (error) throw error;
  }

  const Delta = await crearParroquia('Delta');
  const marioD = await crearUsuario('adm-mario', 'Mario Delta');
  await hacerMiembro(Delta.id, marioD.id);
  const invDelta = `adm-del-${sufijo()}@prueba.test`;
  creadas.correos.push(invDelta);
  {
    const { error } = await servicio.from('invitaciones').insert({
      correo: invDelta,
      rol: 'coordinador',
      parroquia_id: Delta.id,
      token_hash: `prueba-${sufijo()}`,
      vence_en: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    });
    if (error) throw error;
    const { error: ed } = await servicio.from('parroquias').update({ desactivada_en: new Date().toISOString() }).eq('id', Delta.id);
    if (ed) throw ed;
  }

  await p.goto(`${BASE}/editor/admin/coordinadores`);
  igual(await p.locator('main h1').textContent(), 'Personas con acceso', 'h1 de D2');
  {
    // Revisión fix2: las filas de una parroquia desactivada no dicen «Activo» ni ofrecen «Reenviar» (fallaría).
    const filaMario = p.locator('[role="row"]', { hasText: marioD.correo });
    igual(await filaMario.locator('.pv-chip').textContent(), 'Parroquia desactivada', 'miembro de una desactivada: «Parroquia desactivada»');
    igual(await filaMario.locator('.pv-chip').getAttribute('class'), 'pv-chip pv-chip--gris', 'chip gris');
    const filaInvDelta = p.locator('[role="row"]', { hasText: invDelta });
    igual(await filaInvDelta.locator('.pv-chip').textContent(), 'Parroquia desactivada', 'invitación de una desactivada: «Parroquia desactivada»');
    igual((await filaInvDelta.getByRole('button').allTextContents()).join('|'), 'Anular', 'la invitación de una desactivada no ofrece «Reenviar»');
  }
  revisar(await p.getByRole('button', { name: 'Invitar persona' }).isVisible(), 'botón «Invitar persona»');
  igual(
    (await p.locator('[role="table"] [role="columnheader"]').allInnerTexts()).slice(0, 5).join('|'),
    'PERSONA|ROL|ASIGNADO A|ÚLTIMA ENTRADA|ESTADO',
    'cabecera de D2',
  );
  const filaDe = (texto, extra) => p.locator('[role="row"]', { hasText: texto }).filter(extra ? { hasText: extra } : {});
  const filaAna = filaDe(anaD2.correo, A.nombre);
  igual(await filaAna.locator('b').first().textContent(), 'Ana Pérez', 'Ana en negrita');
  igual(await filaAna.locator('.pv-admin-sub').first().textContent(), anaD2.correo, 'su correo debajo');
  igual(await estilo(filaAna.locator('.pv-admin-sub').first(), 'font-size'), '12px', 'su correo en 12 px');
  igual(await filaAna.locator('[role="cell"]').nth(1).textContent(), 'CoordinadorEdita y publica', 'rol y qué puede hacer');
  igual(await filaAna.locator('.pv-chip').textContent(), 'Activo', 'chip «Activo»');
  revisar((await filaAna.locator('[role="cell"]').nth(3).textContent()).startsWith('Hoy, '), 'última entrada «Hoy, …»');
  igual((await filaAna.getByRole('button').allTextContents()).join('|'), 'Asignar|Quitar', 'botones Asignar y Quitar');
  const filaVig = filaDe(vigente);
  igual(await filaVig.locator('b').first().textContent(), vigente, 'la invitación con el correo en negrita');
  igual(await filaVig.locator('.pv-chip').textContent(), 'Invitación enviada', 'chip «Invitación enviada»');
  igual(await punto(filaVig.locator('.pv-chip')), CLARO.primario, 'punto azul');
  revisar((await filaVig.locator('[role="cell"]').nth(3).textContent()) === '—', 'sin última entrada: «—»');
  igual((await filaVig.getByRole('button').allTextContents()).join('|'), 'Reenviar|Anular', 'botones Reenviar y Anular');
  const filaVen = filaDe(vencida);
  igual(await filaVen.locator('.pv-chip').textContent(), 'Invitación vencida', 'chip «Invitación vencida»');
  igual(await punto(filaVen.locator('.pv-chip')), CLARO.ambar, 'punto ámbar');

  // Invitar
  await p.getByRole('button', { name: 'Invitar persona' }).click();
  const dlgInv = p.getByRole('dialog', { name: 'Invitar persona' });
  igual(await estilo(dlgInv, 'width'), '480px', 'diálogo de 480 px');
  igual(await estilo(dlgInv.locator('h2'), 'font-size'), '18px', 'h2 de 18 px');
  revisar(await dlgInv.getByLabel('Correo').isVisible(), 'campo Correo');
  revisar(await dlgInv.getByLabel('Asignar a').isVisible(), 'campo Asignar a');
  const textoDlg = await dlgInv.textContent();
  revisar(textoDlg.includes('Una parroquia puede tener varios coordinadores; todos editan, publican y transmiten.'), 'ayuda de Asignar a');
  revisar(
    textoDlg.includes('Le llega un correo para crear su contraseña. La invitación dura 7 días; si vence, se reenvía desde la lista.'),
    'caja de la invitación',
  );
  revisar(await dlgInv.getByRole('button', { name: 'Cancelar' }).isVisible(), 'botón Cancelar');
  await dlgInv.getByLabel('Correo').fill('no-es-un-correo');
  await dlgInv.getByRole('button', { name: 'Enviar invitación' }).click();
  await dlgInv.locator('#invitar-correo-error').waitFor({ timeout: 15_000 });
  igual(await idActivo(p), 'invitar-correo', 'correo mal escrito: el foco va al campo Correo');
  await dlgInv.getByLabel('Correo').press('End');
  await dlgInv.getByLabel('Correo').pressSequentially('x');
  igual(await dlgInv.locator('#invitar-correo-error').count(), 0, 'corregir el correo quita su error');
  const nuevo = `nuevo-${sufijo()}@prueba.test`;
  creadas.correos.push(nuevo);
  await dlgInv.getByLabel('Correo').fill(nuevo);
  await dlgInv.getByLabel('Asignar a').selectOption({ label: B.nombre });
  await dlgInv.getByRole('button', { name: 'Enviar invitación' }).click();
  await p.getByRole('status').filter({ hasText: `Le enviamos la invitación a ${nuevo}.` }).waitFor({ timeout: 15_000 });
  revisar(true, 'anuncia la invitación');
  await filaDe(nuevo).waitFor({ timeout: 15_000 });
  igual(await filaDe(nuevo).locator('.pv-chip').textContent(), 'Invitación enviada', 'aparece la fila de la invitación nueva');

  // Asignar
  await p.getByRole('button', { name: 'Asignar a Ana Pérez' }).first().click();
  const dlgAsig = p.getByRole('dialog', { name: 'Asignar a otra parroquia' });
  const opciones = await dlgAsig.getByLabel('Parroquia').locator('option').allTextContents();
  revisar(opciones.includes(B.nombre) && !opciones.includes(A.nombre), 'el select trae B y no A');
  await dlgAsig.getByLabel('Parroquia').selectOption({ label: B.nombre });
  await dlgAsig.getByRole('button', { name: 'Asignar', exact: true }).click();
  await filaDe(anaD2.correo, B.nombre).waitFor({ timeout: 15_000 });
  igual(await p.locator('[role="row"]', { hasText: anaD2.correo }).count(), 2, 'Ana tiene dos filas');

  // Quitar
  await p.getByRole('button', { name: `Quitar a Ana Pérez de ${B.nombre}` }).click();
  const dlgQuitar = p.getByRole('dialog', { name: 'Quitar acceso' });
  igual(
    await dlgQuitar.locator('p').first().textContent(),
    `¿Quitar a Ana Pérez de ${B.nombre}? Deja de poder editar y publicar esa parroquia.`,
    'texto de «Quitar acceso»',
  );
  await dlgQuitar.getByRole('button', { name: 'Sí, quitar' }).click();
  await p.waitForFunction((c) => [...document.querySelectorAll('[role="row"]')].filter((r) => r.textContent.includes(c)).length === 1, anaD2.correo, {
    timeout: 15_000,
  });
  revisar(true, 'queda una fila de Ana');

  // Reenviar la vencida
  {
    // Revisión fix2: mientras se reenvía una invitación, los «Reenviar» de las otras no quedan ocupados.
    const retenido = await interceptarAcciones(p, '/editor/admin/coordinadores', false);
    const reVencida = p.getByRole('button', { name: `Reenviar la invitación de ${vencida}` });
    const reVigente = p.getByRole('button', { name: `Reenviar la invitación de ${vigente}` });
    await reVencida.click();
    await p.waitForTimeout(300);
    igual(await reVencida.getAttribute('aria-disabled'), 'true', 'el «Reenviar» que se usó queda ocupado');
    igual(await reVigente.getAttribute('aria-disabled'), null, 'el «Reenviar» de otra invitación no queda ocupado');
    await retenido.quitar();
  }
  await p.getByRole('status').filter({ hasText: `Le enviamos una invitación nueva a ${vencida}.` }).waitFor({ timeout: 15_000 });
  revisar(true, 'anuncia el reenvío');
  await p.waitForFunction(
    (c) => [...document.querySelectorAll('[role="row"]')].find((r) => r.textContent.includes(c))?.querySelector('.pv-chip')?.textContent === 'Invitación enviada',
    vencida,
    { timeout: 15_000 },
  );
  revisar(true, 'la vencida pasa a «Invitación enviada»');
  {
    // Revisión fix2: el error de una acción de fila se ve en pantalla.
    await p.setViewportSize({ width: VIEWPORT.width, height: 200 });
    const corte = await interceptarAcciones(p, '/editor/admin/coordinadores', true);
    const reVigente = p.getByRole('button', { name: `Reenviar la invitación de ${vigente}` });
    await p.locator('main [role="table"]').evaluate((e) => (e.style.marginTop = '1500px'));
    await reVigente.evaluate((e) => e.scrollIntoView({ block: 'end' }));
    revisar(await p.evaluate(() => window.scrollY > 1000), 'D2: la fila quedó abajo (la página está desplazada)');
    await reVigente.click();
    const alerta = p.locator('main').getByRole('alert');
    await alerta.waitFor({ timeout: 15_000 });
    revisar(await enPantalla(alerta), 'D2: el error de «Reenviar» se ve en pantalla aunque la fila esté abajo');
    await corte.quitar();
    await p.locator('main [role="table"]').evaluate((e) => (e.style.marginTop = ''));
    await p.setViewportSize(VIEWPORT);
  }

  // Anular
  await p.getByRole('button', { name: `Anular la invitación de ${vigente}` }).click();
  const dlgAnular = p.getByRole('dialog', { name: 'Anular invitación' });
  igual(
    await dlgAnular.locator('p').first().textContent(),
    `¿Anular la invitación de ${vigente} a ${A.nombre}? El enlace deja de servir.`,
    'texto de «Anular invitación»',
  );
  await dlgAnular.getByRole('button', { name: 'Sí, anular' }).click();
  await p.waitForFunction((c) => ![...document.querySelectorAll('[role="row"]')].some((r) => r.textContent.includes(c)), vigente, { timeout: 15_000 });
  revisar(true, 'la invitación anulada desaparece');

  // Filtro
  await p.goto(`${BASE}/editor/admin/coordinadores?parroquia=${A.slug}`);
  const celdasParroquia = await p.locator('[role="row"]:not(.pv-tabla-cabecera) [role="cell"]:nth-child(3)').allTextContents();
  revisar(celdasParroquia.length > 0 && celdasParroquia.every((t) => t === A.nombre), 'con filtro, solo filas de A');
  const pastillas = p.getByRole('navigation', { name: 'Filtrar por parroquia' });
  igual(await pastillas.locator('[aria-current]').textContent(), `${A.nombre} · 1`, 'la pastilla de A es la actual, con cuántas personas tiene');
  igual(
    await pastillas.getByRole('link', { name: /^Todas las parroquias · \d+$/ }).getAttribute('href'),
    '/editor/admin/coordinadores',
    '«Todas las parroquias» quita el filtro',
  );
  await p.getByRole('button', { name: 'Invitar persona' }).click();
  igual(
    await p.getByRole('dialog', { name: 'Invitar persona' }).getByLabel('Asignar a').evaluate((s) => s.options[s.selectedIndex].text),
    A.nombre,
    'el diálogo trae A elegida',
  );
  await p.getByRole('dialog', { name: 'Invitar persona' }).getByRole('button', { name: 'Cancelar' }).click();
  igual((await camposSinEtiqueta(p)).length, 0, 'D2 sin campos sin etiqueta');

  // ---------------- D3 · Registro ----------------
  console.log('D3 · Registro');
  await p.goto(`${BASE}/editor/admin/registro`);
  igual(await p.locator('main h1').textContent(), 'Registro de cambios', 'h1 de D3');
  const lugar = p.getByLabel('Parroquia', { exact: true });
  revisar(await lugar.isVisible(), 'control «Parroquia»');
  igual(await lugar.evaluate((s) => s.options[s.selectedIndex].text), 'Todas las parroquias', 'empieza en «Todas las parroquias»');
  igual(
    (await p.locator('[role="table"] [role="columnheader"]').allInnerTexts()).join('|'),
    'CUÁNDO|QUIÉN|QUÉ HIZO|PARROQUIA|TIPO',
    'cabecera de D3',
  );
  const filaReg = (texto, pq) => p.locator('[role="row"]', { hasText: texto }).filter({ hasText: pq.nombre }).first();
  const tipoDe = (f) => f.locator('[role="cell"]').nth(4).textContent();
  igual(await tipoDe(filaReg('Desactivó la parroquia', deAna)), 'Parroquia', '«Desactivó…»: tipo «Parroquia»');
  const filaInv = filaReg(`Invitó a ${nuevo}`, B);
  igual(await tipoDe(filaInv), 'Acceso', '«Invitó a…»: tipo «Acceso»');
  igual(await filaInv.locator('[role="cell"]').nth(3).textContent(), B.nombre, 'con su parroquia');
  igual(await tipoDe(filaReg('Quitó el acceso de Ana Pérez', B)), 'Acceso', '«Quitó el acceso…»: tipo «Acceso»');
  const primeraCelda = filaInv.locator('[role="cell"]').first();
  revisar((await primeraCelda.textContent()).startsWith('Hoy, '), 'el cuándo empieza con «Hoy, »');
  igual(await estilo(filaInv.locator('[role="cell"]').nth(3).locator('span'), 'color'), CLARO.textoSuave, 'la parroquia en gris');
  revisar((await filaInv.locator('[role="cell"]').nth(1).textContent()).endsWith('(admin)'), 'el quién termina en «(admin)»');
  revisar(!(await p.locator('main').textContent()).includes('guardar_borrador'), 'ninguna fila dice «guardar_borrador»');
  const altoFila = await filaInv.evaluate((e) => e.getBoundingClientRect().height);
  revisar(altoFila >= 48, `la fila mide al menos los 48 px del diseño (mide ${altoFila})`);
  igual(
    await p.locator('main .pv-info').textContent(),
    'Solo los administradores de la vicaría ven este registro. No guarda contraseñas ni datos de las transmisiones.',
    'la nota de D3',
  );
  // Ronda 2 (WCAG 3.2.2): con el teclado, recorrer las opciones no navega; Enter o «Filtrar» sí.
  await lugar.focus();
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(1500);
  igual(new URL(p.url()).search, '', 'una flecha en «Parroquia» no cambia la página');
  await p.keyboard.press('Tab');
  const filtrar = p.getByRole('button', { name: 'Filtrar' });
  revisar(await filtrar.evaluate((e) => e === document.activeElement), 'Tab lleva a «Filtrar»');
  {
    const caja = await filtrar.boundingBox();
    revisar(Boolean(caja && caja.width >= 44 && caja.height >= 24), `«Filtrar» se ve con el foco (mide ${caja?.width}x${caja?.height})`);
  }
  await lugar.focus();
  await lugar.selectOption({ label: A.nombre }); // sin puntero: como el teclado
  await p.waitForTimeout(800);
  igual(new URL(p.url()).search, '', 'elegir sin puntero tampoco navega');
  await p.keyboard.press('Enter');
  await p.waitForURL((u) => u.searchParams.get('parroquia') === A.id, { timeout: 15_000 });
  revisar(true, 'Enter en «Parroquia» lleva a ?parroquia=<id de A>');
  await p.locator('[role="row"]:not(.pv-tabla-cabecera)').first().waitFor({ timeout: 15_000 });
  const frasesA = await p.locator('[role="row"]:not(.pv-tabla-cabecera) [role="cell"]:nth-child(4)').allTextContents();
  revisar(frasesA.length > 0 && frasesA.every((t) => t.includes(A.nombre)), 'con «Parroquia», solo filas de A');
  igual(await p.getByLabel('Parroquia', { exact: true }).evaluate((s) => s.options[s.selectedIndex].text), A.nombre, '«Parroquia» muestra A');
  // Con el ratón (el puntero toca el select antes del cambio) sigue navegando al elegir (Decisión 19).
  await p.getByLabel('Parroquia', { exact: true }).dispatchEvent('pointerdown', { pointerType: 'mouse' });
  await p.getByLabel('Parroquia', { exact: true }).selectOption({ label: 'Todas las parroquias' });
  await p.waitForURL((u) => !u.searchParams.has('parroquia'), { timeout: 15_000 });
  revisar(true, 'con el ratón, elegir «Todas las parroquias» quita el filtro');
  igual((await camposSinEtiqueta(p)).length, 0, 'D3 sin campos sin etiqueta');
} catch (e) {
  revisar(false, `error inesperado: ${e instanceof Error ? e.stack : e}`);
} finally {
  await navegador.close();
  await limpiar();
}
process.exit(terminar('la administración'));
