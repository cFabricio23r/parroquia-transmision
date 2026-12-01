// Pruebas de navegador de Horarios y redes (plan 3, Tarea 15; F10) y de Avisos fijos (Tarea 16; F11).
// Contra `next dev` + Supabase local.
import { chromium } from 'playwright';
import {
  BASE,
  camposSinEtiqueta,
  CONFIG_BASE,
  entrar,
  esperarEnBase,
  igual,
  leerBorrador,
  leerConfig,
  limpiar,
  prepararParroquia,
  revisar,
  servicio,
  terminar,
  VIEWPORT,
} from './lib/editor.mjs';
import { CLARO, OSCURO, razon } from './lib/tokens.mjs';

const HORARIOS = [
  { dia: 'Domingo', horas: [{ hora: '7:00 a. m.' }, { hora: '9:00 a. m.' }, { hora: '6:00 p. m.' }], lugar: 'Templo parroquial' },
  { dia: 'Sábado', hora: '5:00 p. m.', lugar: 'Capilla de ejemplo (la atiende la parroquia)' },
  { dia: 'Jueves', horas: [{ hora: '6:00 p. m.', nota: 'Hora Santa' }], lugar: 'Templo parroquial' },
  { dia: 'Lunes a viernes', horas: [{ hora: '6:30 a. m.' }], lugar: 'Templo parroquial' },
];
const filaDe = (p, dia) => p.getByRole('list', { name: 'Horarios', exact: true }).getByRole('listitem').filter({ has: p.getByText(dia, { exact: true }) });

const navegador = await chromium.launch();
try {
  console.log('F10 · Lista de horarios');
  const P = await prepararParroquia({ config: { ...CONFIG_BASE, horarios: HORARIOS } });
  const pagina = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(pagina, P.correo);
  const antes = await leerBorrador(P.id);
  await pagina.goto(`${BASE}/editor/p/${P.slug}/horarios-y-redes`);
  const domingo = await filaDe(pagina, 'Domingo').innerText();
  revisar(domingo.includes('7:00 a. m. · 9:00 a. m. · 6:00 p. m.') && domingo.includes('Templo parroquial'), 'la fila del domingo se lee entera');
  revisar((await filaDe(pagina, 'Sábado').innerText()).includes('5:00 p. m.'), 'la fila vieja del sábado se lee bien');
  await pagina.waitForTimeout(1500);
  igual((await leerBorrador(P.id)).actualizado_en, antes.actualizado_en, 'abrir la página no cambia la base (Review Focus 4)');
  igual((await camposSinEtiqueta(pagina)).length, 0, 'todo campo tiene etiqueta');

  console.log('F10 · Agregar');
  await pagina.getByRole('button', { name: 'Agregar horario', exact: true }).click();
  const dialogo = pagina.getByRole('dialog', { name: 'Agregar horario' });
  await dialogo.getByRole('button', { name: 'Guardar horario' }).click();
  revisar(await dialogo.getByText('Escribe el día.').isVisible(), 'vacío: «Escribe el día.»');
  await dialogo.getByLabel('Día', { exact: true }).fill('Martes');
  await dialogo.getByLabel('Hora', { exact: true }).fill('6:00 a. m.');
  await dialogo.getByRole('button', { name: 'Agregar otra hora' }).click();
  await dialogo.getByLabel('Hora 2', { exact: true }).fill('7:00 p. m.');
  await dialogo.getByRole('button', { name: 'Guardar horario' }).click();
  await dialogo.waitFor({ state: 'hidden' });
  revisar(await filaDe(pagina, 'Martes').isVisible(), 'la fila del martes aparece');
  const conMartes = await esperarEnBase(P.id, (c) => c.horarios.length === 5, 3000);
  igual(JSON.stringify(conMartes.horarios[4]), JSON.stringify({ dia: 'Martes', horas: [{ hora: '6:00 a. m.' }, { hora: '7:00 p. m.' }] }), 'la base tiene el martes');

  console.log('F10 · Editar');
  await pagina.getByRole('button', { name: 'Editar Sábado' }).click();
  const editar = pagina.getByRole('dialog', { name: 'Editar horario' });
  await editar.getByLabel('Hora', { exact: true }).fill('5:30 p. m.');
  await editar.getByRole('button', { name: 'Guardar horario' }).click();
  const editado = await esperarEnBase(P.id, (c) => c.horarios[1]?.horas?.[0]?.hora === '5:30 p. m.', 3000);
  revisar(editado.horarios.every((h) => Array.isArray(h.horas) && !('hora' in h)), 'todos los horarios quedan en la forma nueva');

  console.log('F10 · Borrar');
  await pagina.getByRole('button', { name: 'Editar Martes' }).click();
  await editar.getByRole('button', { name: 'Borrar horario' }).click();
  // Borrar pide confirmación, como en la Galería y en Avisos (ronda de arreglos 2).
  const confirmar = pagina.getByRole('dialog', { name: 'Borrar horario' });
  await confirmar.waitFor({ timeout: 3000 }).catch(() => {});
  revisar(await confirmar.getByText('¿Borrar el horario de Martes?').isVisible(), '«Borrar horario» pregunta «¿Borrar el horario de Martes?»');
  await pagina.waitForTimeout(1200);
  igual((await leerConfig(P.id)).horarios.length, 5, 'antes de confirmar no se borra nada');
  await confirmar.getByRole('button', { name: 'Cancelar' }).click();
  revisar(await editar.isVisible(), '«Cancelar» vuelve a «Editar horario»');
  igual(await editar.getByLabel('Día', { exact: true }).inputValue(), 'Martes', 'con el horario que se estaba editando');
  await editar.getByRole('button', { name: 'Borrar horario' }).click();
  await confirmar.getByRole('button', { name: 'Sí, borrar' }).click();
  await esperarEnBase(P.id, (c) => c.horarios.length === 4, 3000);
  revisar(!(await confirmar.isVisible()) && !(await editar.isVisible()), '«Sí, borrar» cierra los dos diálogos');
  igual(await filaDe(pagina, 'Martes').count(), 0, '«Borrar horario» quita la fila');

  console.log('F10 · Redes');
  await pagina.getByLabel('Facebook', { exact: true }).fill('facebook.com/parroquiasanjose');
  await pagina.getByLabel('WhatsApp', { exact: true }).fill('7000-0000');
  await pagina.getByLabel('Sitio web', { exact: true }).fill('parroquia');
  revisar(await pagina.getByText('Escribe la dirección completa, por ejemplo parroquia.org.').isVisible(), '«parroquia» en «Sitio web» muestra el error');
  const conRedes = await esperarEnBase(P.id, (c) => (c.redes ?? []).length === 2);
  igual(
    JSON.stringify(conRedes.redes.find((r) => r.red === 'facebook')),
    JSON.stringify({ red: 'facebook', url: 'https://facebook.com/parroquiasanjose', texto: 'facebook.com/parroquiasanjose' }),
    'la base tiene Facebook',
  );
  igual(conRedes.redes.find((r) => r.red === 'whatsapp')?.url, 'https://wa.me/50370000000', 'y WhatsApp como wa.me/503…');
  revisar(!conRedes.redes.some((r) => r.red === 'web'), 'y no tiene web');
  igual(JSON.stringify((await leerConfig(P.id)).horarios.length), '4', 'los horarios siguen ahí');

  console.log('F11 · Lista');
  const AVISOS = [
    { texto: 'Colecta para el techo', detalle: 'Gracias por tu aporte; la meta es terminar en marzo.', orden: 2 },
    { texto: 'Retiro de jóvenes', detalle: '14 de febrero, todo el día.', desde: '2099-02-01', hasta: '2099-02-14', activo: false, orden: 3 },
    { texto: 'Inscripciones de catequesis', detalle: 'Sábados de 8:00 a 11:00 a. m., en el salón parroquial.', hasta: '2099-01-30', orden: 1 },
  ];
  const A = await prepararParroquia({ config: { ...CONFIG_BASE, avisos: AVISOS } });
  const pa = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(pa, A.correo);
  const antesA = await leerBorrador(A.id);
  await pa.goto(`${BASE}/editor/p/${A.slug}/avisos`);
  const titulos = () => pa.locator('.pv-aviso-titulo').allInnerTexts();
  igual(JSON.stringify(await titulos()), JSON.stringify(['Inscripciones de catequesis', 'Colecta para el techo', 'Retiro de jóvenes']), 'la lista sale en el orden de `orden`');
  igual(await pa.getByRole('switch', { name: 'Mostrar Retiro de jóvenes' }).getAttribute('aria-checked'), 'false', 'el retiro está apagado');
  await pa.waitForTimeout(1500);
  igual((await leerBorrador(A.id)).actualizado_en, antesA.actualizado_en, 'abrir la página no cambia la base');
  igual((await camposSinEtiqueta(pa)).length, 0, 'todo campo tiene etiqueta');
  // La fecha y el interruptor van a la derecha: con una fecha larga el interruptor no se corre de su columna.
  const rangoOriginal = await pa.locator('.pv-aviso-rango').nth(1).evaluate((e) => {
    const antes = e.textContent;
    e.textContent = '30 dic 2099 – 31 dic 2100 · vence hoy';
    return antes;
  });
  const xInterruptores = await pa.locator('.pv-aviso-fila [role="switch"]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().left)));
  revisar(xInterruptores.length === 3 && new Set(xInterruptores).size === 1, `los interruptores quedan alineados en una columna (${xInterruptores.join(', ')})`);
  const desborde = await pa.locator('.pv-avisos-lista').evaluate((e) => e.scrollWidth - e.clientWidth);
  revisar(desborde <= 0, `la fecha larga no desborda la lista (${desborde})`);
  await pa.locator('.pv-aviso-rango').nth(1).evaluate((e, t) => (e.textContent = t), rangoOriginal);
  // El tirador: blanco de 44 px y contraste de 3:1 sobre el fondo de la fila (la superficie) y sobre el de la
  // fila elegida (superficie 2), en claro y en oscuro. Los fondos son los del rediseño (antes eran fijos).
  const caja = await pa.getByRole('button', { name: 'Mover Colecta para el techo' }).boundingBox();
  revisar(caja.width >= 44 && caja.height >= 44, `el tirador mide al menos 44×44 (${caja.width}×${caja.height})`);
  for (const [modo, colores] of [
    ['light', CLARO],
    ['dark', OSCURO],
  ]) {
    await pa.emulateMedia({ colorScheme: modo });
    await pa.waitForTimeout(400); // los colores cambian con una transición de 160 ms
    const colorTirador = await pa.locator('.pv-tirador').first().evaluate((e) => getComputedStyle(e).color);
    const elegida = pa.locator('.pv-aviso-fila--elegido');
    if (await elegida.count()) igual(await elegida.first().evaluate((e) => getComputedStyle(e).backgroundColor), colores.superficie2, `${modo}: la fila elegida va sobre «superficie 2»`);
    const fondoLista = await pa.locator('.pv-aviso-fila:not(.pv-aviso-fila--elegido)').first().evaluate((e) => {
      // El fondo que se ve detrás de la fila: el primero opaco subiendo por sus contenedores.
      for (let n = e; n; n = n.parentElement) {
        const c = getComputedStyle(n).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
      }
      return null;
    });
    igual(fondoLista, colores.superficie, `${modo}: las filas van sobre la superficie`);
    const sobreFila = razon(colorTirador, colores.superficie);
    const sobreElegida = razon(colorTirador, colores.superficie2);
    revisar(sobreFila >= 3 && sobreElegida >= 3, `${modo}: el tirador tiene contraste de 3:1 (${sobreFila.toFixed(2)} y ${sobreElegida.toFixed(2)})`);
  }
  await pa.emulateMedia({ colorScheme: 'light' });
  // El conteo al lado del título dice qué cuenta para los lectores de pantalla («3 de 10 avisos»).
  revisar(/^\d+ de 10 avisos$/.test(await pa.locator('.pv-conteo').textContent()), 'el conteo se lee «N de 10 avisos»');
  igual(await pa.locator('.pv-conteo .pv-solo-lectores').textContent(), ' avisos', 'con «avisos» solo para lectores');

  console.log('F11 · Vista previa');
  const previa = pa.frameLocator('iframe.pv-previa-marco');
  await previa.getByText('Colecta para el techo').first().waitFor({ timeout: 8000 });
  revisar(true, 'la vista previa muestra un aviso activo');

  console.log('F11 · Interruptor');
  await pa.getByRole('switch', { name: 'Mostrar Retiro de jóvenes' }).click();
  const encendido = await esperarEnBase(A.id, (c) => c.avisos.every((x) => !('activo' in x)));
  revisar(!('activo' in encendido.avisos.find((x) => x.texto === 'Retiro de jóvenes')), 'encendido, el aviso ya no tiene `activo`');
  await pa.getByRole('switch', { name: 'Mostrar Colecta para el techo' }).click();
  await pa.waitForFunction(() => !document.querySelector('iframe.pv-previa-marco')?.contentDocument?.body?.innerText.includes('Colecta para el techo'), null, { timeout: 5000 });
  revisar(true, 'al apagarlo deja de verse en la vista previa');
  await pa.getByRole('switch', { name: 'Mostrar Colecta para el techo' }).click();

  console.log('F11 · Teclado y arrastre');
  await pa.getByRole('button', { name: 'Mover Colecta para el techo' }).focus();
  await pa.keyboard.press('Enter');
  await pa.getByRole('menuitem', { name: 'Subir' }).click();
  igual((await titulos())[0], 'Colecta para el techo', '«Subir» la pone primera');
  const subida = await esperarEnBase(A.id, (c) => c.avisos[0]?.texto === 'Colecta para el techo');
  igual(JSON.stringify(subida.avisos.map((x) => x.orden)), '[1,2,3]', 'la base queda con orden 1, 2, 3');
  await pa.getByRole('button', { name: 'Mover Retiro de jóvenes' }).dragTo(pa.locator('.pv-aviso-fila').first());
  igual((await titulos())[0], 'Retiro de jóvenes', 'arrastrar el último sobre el primero también reordena');
  await pa.getByRole('button', { name: 'Mover Colecta para el techo' }).click();
  await pa.keyboard.press('Escape');
  igual(await pa.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Mover Colecta para el techo', 'Esc cierra el menú y el foco vuelve al tirador');
  // Con el teclado, después de «Bajar» o «Subir» el foco sigue en el tirador del aviso movido y se anuncia
  // el lugar nuevo (ronda final): sin esto había que volver a recorrer la página desde arriba.
  const enfocado = () => pa.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  const anuncio = () => pa.locator('#pv-avisos-anuncio').innerText();
  await pa.getByRole('button', { name: 'Mover Retiro de jóvenes' }).focus();
  await pa.keyboard.press('Enter');
  await pa.keyboard.press('ArrowDown');
  await pa.keyboard.press('Enter');
  igual(JSON.stringify(await titulos()), JSON.stringify(['Colecta para el techo', 'Retiro de jóvenes', 'Inscripciones de catequesis']), '«Bajar» con el teclado la baja un lugar');
  await pa.waitForTimeout(200);
  igual(await enfocado(), 'Mover Retiro de jóvenes', 'después de «Bajar» el foco sigue en su tirador');
  igual(await anuncio(), 'Retiro de jóvenes, ahora 2.º de 3', 'y se anuncia el lugar nuevo');
  await pa.keyboard.press('Enter');
  await pa.keyboard.press('Enter');
  igual((await titulos())[0], 'Retiro de jóvenes', '«Subir» con el teclado la sube');
  await pa.waitForTimeout(200);
  igual(await enfocado(), 'Mover Retiro de jóvenes', 'después de «Subir» el foco sigue en su tirador');
  igual(await anuncio(), 'Retiro de jóvenes, ahora 1.º de 3', 'y se anuncia que quedó primera');

  console.log('F11 · Arrastrar otro aviso por encima del que se edita');
  // Revisión: al arrastrar otro aviso por encima del editado, el formulario apuntaba a otro aviso y
  // «Guardar aviso» escribía encima de él. Lista: Retiro, Colecta, Inscripciones; se edita la 3.ª.
  await pa.getByRole('button', { name: 'Editar Inscripciones de catequesis' }).click();
  await pa.getByLabel('Texto', { exact: true }).fill('Sábados de 8:00 a 11:00 a. m., en el salón nuevo.');
  await pa.getByRole('button', { name: 'Mover Retiro de jóvenes' }).dragTo(pa.locator('.pv-aviso-fila').nth(2));
  igual(JSON.stringify(await titulos()), JSON.stringify(['Colecta para el techo', 'Inscripciones de catequesis', 'Retiro de jóvenes']), 'el retiro queda último');
  igual(await pa.locator('.pv-aviso-fila--elegido #pv-avisos-form-titulo').innerText(), 'Editando «Inscripciones de catequesis»', 'la fila elegida sigue siendo la del aviso que se edita');
  igual(await pa.getByLabel('Título', { exact: true }).inputValue(), 'Inscripciones de catequesis', 'el formulario sigue con su título');
  await pa.getByRole('button', { name: 'Guardar aviso' }).click();
  const trasArrastre = await esperarEnBase(A.id, (c) => c.avisos.some((x) => x.detalle === 'Sábados de 8:00 a 11:00 a. m., en el salón nuevo.'), 3000);
  igual(
    trasArrastre.avisos.find((x) => x.detalle === 'Sábados de 8:00 a 11:00 a. m., en el salón nuevo.')?.texto,
    'Inscripciones de catequesis',
    '«Guardar aviso» guarda en el aviso que se editaba',
  );
  igual(
    JSON.stringify(trasArrastre.avisos.map((x) => x.texto)),
    JSON.stringify(['Colecta para el techo', 'Inscripciones de catequesis', 'Retiro de jóvenes']),
    'y no pisa ningún otro aviso',
  );
  igual(trasArrastre.avisos[0].detalle, 'Gracias por tu aporte; la meta es terminar en marzo.', 'la colecta conserva su texto');
  revisar((await pa.locator('#pv-avisos-form-titulo').count()) === 0, '«Guardar aviso» cierra la edición');
  await pa.waitForTimeout(200);
  igual(await enfocado(), 'Editar Inscripciones de catequesis', 'y el foco vuelve al lápiz de su fila');
  await pa.getByRole('button', { name: 'Editar Inscripciones de catequesis' }).click();
  await pa.waitForTimeout(200);
  igual(await pa.evaluate(() => document.activeElement?.id), 'aviso-texto', 'al editar, el foco va al título');
  // Sin cambios escritos, mover otro aviso con el teclado tampoco cambia el aviso del formulario.
  await pa.getByRole('button', { name: 'Mover Colecta para el techo' }).focus();
  await pa.keyboard.press('Enter');
  await pa.keyboard.press('ArrowDown');
  await pa.keyboard.press('Enter');
  igual((await titulos())[0], 'Inscripciones de catequesis', '«Bajar» la colecta sube las inscripciones');
  igual(await pa.getByLabel('Título', { exact: true }).inputValue(), 'Inscripciones de catequesis', 'y el formulario sigue con las inscripciones');

  console.log('F11 · Editar');
  igual(await pa.getByLabel('Título', { exact: true }).inputValue(), 'Inscripciones de catequesis', 'el formulario carga el aviso');
  await pa.getByLabel('Hasta', { exact: true }).fill('2099-01-31');
  await pa.getByRole('button', { name: 'Guardar aviso' }).click();
  const editadoA = await esperarEnBase(A.id, (c) => c.avisos.some((x) => x.hasta === '2099-01-31'), 3000);
  revisar(editadoA.avisos.some((x) => x.hasta === '2099-01-31'), '«Guardar aviso» guarda la fecha nueva');
  await pa.getByRole('button', { name: 'Editar Inscripciones de catequesis' }).click();
  igual(await pa.locator('.pv-fecha-texto').last().innerText(), 'sábado 31 ene 2099', 'la fecha se lee de corrido');
  await pa.getByLabel('Texto', { exact: true }).fill('Uno\ndos');
  igual(await pa.getByLabel('Texto', { exact: true }).inputValue(), 'Uno dos', 'el texto va en una sola línea');
  await pa.getByRole('button', { name: 'Cancelar', exact: true }).click();
  igual(await pa.locator('#pv-avisos-form-titulo').count(), 0, '«Cancelar» cierra la edición');
  await pa.getByRole('button', { name: 'Editar Inscripciones de catequesis' }).click();
  igual(await pa.getByLabel('Texto', { exact: true }).inputValue(), 'Sábados de 8:00 a 11:00 a. m., en el salón nuevo.', 'y descarta lo escrito');
  await pa.getByLabel('Desde', { exact: true }).fill('2099-02-10');
  await pa.getByRole('button', { name: 'Guardar aviso' }).click();
  revisar(await pa.getByText('La fecha «Desde» no puede ser después de «Hasta».').isVisible(), '«Desde» después de «Hasta» muestra el error');
  await pa.waitForTimeout(1200);
  revisar(!(await leerConfig(A.id)).avisos.some((x) => x.desde === '2099-02-10'), 'y no guarda');

  console.log('F11 · Nuevo');
  await pa.getByRole('button', { name: 'Nuevo aviso', exact: true }).click();
  // La fecha rechazada quedó escrita sin guardar: antes de cambiar, se pregunta (ronda 2).
  await pa.getByRole('dialog', { name: 'Cambios sin guardar' }).getByRole('button', { name: 'Descartar cambios' }).click();
  igual(await pa.locator('#pv-avisos-form-titulo').innerText(), 'Nuevo aviso', 'el formulario dice «Nuevo aviso»');
  await pa.getByRole('button', { name: 'Guardar aviso' }).click();
  revisar(await pa.getByText('Escribe el título.').isVisible(), 'sin título: «Escribe el título.»');
  await pa.getByLabel('Título', { exact: true }).fill('Bautizos');
  await pa.getByRole('button', { name: 'Guardar aviso' }).click();
  igual((await titulos()).at(-1), 'Bautizos', 'el aviso nuevo aparece al final');
  const conNuevo = await esperarEnBase(A.id, (c) => c.avisos.length === 4, 3000);
  revisar(!('activo' in conNuevo.avisos[3]), 'sin `activo` escrito');

  console.log('F11 · Borrar');
  await pa.getByRole('button', { name: 'Mover Bautizos' }).click();
  await pa.getByRole('menuitem', { name: 'Borrar aviso' }).click();
  // Borrar pide confirmación, como en la Galería (ronda 2).
  await pa.getByRole('dialog', { name: 'Borrar aviso' }).getByRole('button', { name: 'Sí, borrar' }).click();
  igual(await pa.getByRole('button', { name: 'Editar Bautizos' }).count(), 0, '«Borrar aviso» lo quita');
  await esperarEnBase(A.id, (c) => c.avisos.length === 3);

  console.log('F11 · Salir de la sección con el aviso sin guardar');
  // «Editar aviso» no se guarda solo: ir a otra sección pregunta antes (ronda final).
  const menuIdentidad = () => pa.getByRole('navigation').getByRole('link', { name: /^Identidad/ });
  const sinGuardar = pa.getByRole('dialog', { name: 'Cambios sin guardar' });
  await pa.getByRole('button', { name: 'Editar Colecta para el techo' }).click();
  await pa.getByLabel('Título', { exact: true }).fill('Colecta cambiada');
  await menuIdentidad().click();
  await sinGuardar.waitFor({ timeout: 3000 });
  revisar(pa.url().endsWith('/avisos'), 'con el aviso sin guardar, el menú no cambia de sección sin preguntar');
  igual(await sinGuardar.locator('.pv-dialogo-texto').innerText(), 'Lo que escribiste en «Colecta cambiada» todavía no está guardado. Si sales ahora, se pierde.', 'el diálogo nombra el aviso');
  await sinGuardar.getByRole('button', { name: 'Seguir editando' }).click();
  igual(await pa.getByLabel('Título', { exact: true }).inputValue(), 'Colecta cambiada', '«Seguir editando» deja lo escrito');
  revisar(pa.url().endsWith('/avisos'), 'y se queda en Avisos');
  await menuIdentidad().click();
  await sinGuardar.getByRole('button', { name: 'Guardar y salir' }).click();
  await pa.waitForURL(/\/identidad$/, { timeout: 5000 });
  const guardadoAlSalir = await esperarEnBase(A.id, (c) => c.avisos.some((x) => x.texto === 'Colecta cambiada'), 3000);
  revisar(guardadoAlSalir.avisos.some((x) => x.texto === 'Colecta cambiada'), '«Guardar y salir» guarda y lleva a la sección elegida');
  await pa.getByRole('navigation').getByRole('link', { name: /^Avisos fijos/ }).click();
  await pa.waitForURL(/\/avisos$/);
  await pa.getByRole('button', { name: 'Editar Colecta cambiada' }).click();
  await pa.getByLabel('Título', { exact: true }).fill('Esto no se guarda');
  await menuIdentidad().click();
  await sinGuardar.getByRole('button', { name: 'Salir sin guardar' }).click();
  await pa.waitForURL(/\/identidad$/, { timeout: 5000 });
  await pa.getByRole('navigation').getByRole('link', { name: /^Avisos fijos/ }).click();
  await pa.waitForURL(/\/avisos$/);
  igual(await pa.getByRole('button', { name: 'Editar Esto no se guarda' }).count(), 0, '«Salir sin guardar» no lo escribe en la lista');
  igual(await pa.getByLabel('Título', { exact: true }).count(), 0, 'y al volver no queda nada abierto con lo descartado');
  await pa.waitForFunction(() => document.querySelector('.pv-guardado')?.textContent === 'Guardado', null, { timeout: 5000 }).catch(() => {});
  igual(await pa.locator('.pv-guardado').textContent(), 'Guardado', 'el encabezado ya no dice «Cambios sin guardar»');

  console.log('F11 · El aviso que se edita, cuando la lista cambia desde otra sesión (fix2)');
  const R = await prepararParroquia({
    config: { ...CONFIG_BASE, avisos: [{ texto: 'Uno', orden: 1 }, { texto: 'Dos', orden: 2 }, { texto: 'Tres', orden: 3 }] },
  });
  const pr = await (await navegador.newContext({ viewport: VIEWPORT })).newPage();
  await entrar(pr, R.correo);
  await pr.goto(`${BASE}/editor/p/${R.slug}/avisos`);
  await pr.getByRole('button', { name: 'Editar Uno' }).waitFor();
  const tituloR = pr.getByLabel('Título', { exact: true });
  const guardarAviso = pr.locator('.pv-avisos-acciones').getByRole('button', { name: 'Guardar aviso' });
  /** Otra sesión escribe `avisos` en la base; este editor cambia un interruptor, choca y elige «Ver lo suyo». */
  const otraSesion = async (avisos, interruptor) => {
    const { error } = await servicio.from('borradores').update({ config: { ...(await leerConfig(R.id)), avisos } }).eq('parroquia_id', R.id);
    if (error) throw error;
    await pr.getByRole('switch', { name: interruptor }).click();
    await pr.getByText('Otra persona cambió esta sección mientras editabas.').waitFor({ timeout: 8000 });
    await pr.getByRole('button', { name: 'Ver lo suyo' }).click();
    await pr.getByRole('button', { name: 'Ver lo suyo' }).waitFor({ state: 'hidden', timeout: 8000 });
  };
  const textos = async () => (await leerConfig(R.id)).avisos.map((a) => a.texto);

  await pr.getByRole('button', { name: 'Editar Uno' }).click();
  await tituloR.fill('Uno editado');
  await otraSesion([{ texto: 'Tres', orden: 1 }, { texto: 'Dos', orden: 2 }, { texto: 'Uno', orden: 3 }], 'Mostrar Dos');
  igual(await tituloR.inputValue(), 'Uno editado', '«Ver lo suyo» no pisa lo escrito en el formulario');
  await guardarAviso.click();
  const trasMover = await esperarEnBase(R.id, (c) => c.avisos.some((a) => a.texto === 'Uno editado'));
  igual(JSON.stringify(trasMover.avisos.map((a) => a.texto)), JSON.stringify(['Tres', 'Dos', 'Uno editado']), '«Guardar aviso» cambia el aviso que se editaba, en su lugar nuevo, y no el que quedó en su índice');

  await pr.getByRole('button', { name: 'Editar Dos' }).click();
  await tituloR.fill('Dos editado');
  await otraSesion([{ texto: 'Tres', orden: 1 }, { texto: 'Uno editado', orden: 2 }], 'Mostrar Tres');
  await guardarAviso.click();
  const cambio = pr.getByRole('dialog', { name: 'El aviso cambió' });
  await cambio.waitFor({ timeout: 5000 }).catch(() => {});
  revisar(await cambio.isVisible(), 'si el aviso que se editaba ya no está, «Guardar aviso» pregunta antes');
  revisar((await cambio.innerText().catch(() => '')).includes('«Dos» cambió o se borró en otra sesión.'), 'y nombra el aviso');
  await pr.waitForTimeout(1200);
  igual(JSON.stringify(await textos()), JSON.stringify(['Tres', 'Uno editado']), 'sin escribir encima de otro aviso');
  await cambio.getByRole('button', { name: 'Guardar como aviso nuevo' }).click().catch(() => {});
  const conAgregado = await esperarEnBase(R.id, (c) => c.avisos.some((a) => a.texto === 'Dos editado'));
  igual(JSON.stringify(conAgregado.avisos.map((a) => a.texto)), JSON.stringify(['Tres', 'Uno editado', 'Dos editado']), '«Guardar como aviso nuevo» lo agrega al final');
} finally {
  await navegador.close();
  await limpiar();
}
terminar('datos-avisos');
