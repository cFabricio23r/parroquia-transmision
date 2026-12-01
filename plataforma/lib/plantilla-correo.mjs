// La plantilla de los correos de Parroquia en Vivo: la usan `lib/correo.ts` y el script
// `herramientas/invitar-admin.mjs` (por eso es .mjs, sin TypeScript). HTML para correo: tablas y estilos
// en línea, que es lo que respetan Gmail y Outlook. Diseño aprobado por el usuario el 2026-12-01: la paleta de la página y el editor
// (claro en línea; oscuro con prefers-color-scheme donde el programa de correo lo respeta).

export const REMITENTE = 'Parroquia en Vivo <no-responder@avisos.parroquiaciudadarce.org>';

const SITIO = 'https://envivo.parroquiaciudadarce.org';

/** Las imágenes del correo, publicadas con el sitio (`estaticos/sitio/img/`). Van al doble de su tamaño. */
export const IMAGENES_CORREO = {
  visor: `${SITIO}/sitio/img/correo-visor.png`,
  isotipo: `${SITIO}/sitio/img/correo-isotipo.png`,
  isotipoBlanco: `${SITIO}/sitio/img/correo-isotipo-blanco.png`,
};

/** A dónde se escribe para pedir ayuda: los correos salen de una dirección que no recibe. */
export const CORREO_AYUDA = 'admin@parroquiaciudadarce.org';

const C = { noche: '#061224', claro: '#F1F6FB', fondo: '#F4FBFF', tarjeta: '#FFFFFF', caja: '#EAF3FB', borde: '#D9E7F5', texto: '#0F1726', suave: '#51607A', primario: '#0B4EA2', vivo: '#FF5449' };

// Gmail no carga letras propias: ahí los títulos salen en Georgia y el texto en Arial.
const TITULO = "font-family:'Newsreader',Georgia,'Times New Roman',serif";
const CUERPO = "font-family:'Hanken Grotesk',Arial,Helvetica,sans-serif";
const letra = (familia, archivo, peso, estilo = 'normal') =>
  `@font-face{font-family:'${familia}';font-weight:${peso};font-style:${estilo};src:url('${SITIO}/sitio/fuentes/${archivo}.woff2') format('woff2')}`;
const LETRAS = [
  letra('Newsreader', 'newsreader-latin-600-normal', 600),
  letra('Newsreader', 'newsreader-latin-500-italic', 500, 'italic'),
  letra('Hanken Grotesk', 'hanken-grotesk-latin-400-normal', 400),
  letra('Hanken Grotesk', 'hanken-grotesk-latin-700-normal', 700),
].join('');
const OSCURO = [
  '.fondo{background:#061224!important}.tarjeta{background:#0C1B33!important;border-color:#1C3155!important}',
  '.texto{color:#F1F6FB!important}.suave{color:#9DB0C8!important}.enlace{color:#61C2E6!important}',
  '.caja{background:#11244A!important;border-color:#1C3155!important}.raya{border-color:#1C3155!important}',
  '.boton{background:#61C2E6!important}.boton a{color:#061224!important}',
  '.iso-claro{display:none!important}.iso-oscuro{display:block!important}',
].join('');

/* Una esquina roja del encuadre. */
const esquina = (a, b) =>
  `<td width="22" height="22" style="width:22px;height:22px;font-size:0;line-height:0;border-${a}:3px solid ${C.vivo};border-${b}:3px solid ${C.vivo}">&nbsp;</td>`;
const HUECO = '<td style="font-size:0;line-height:0">&nbsp;</td>';
const TABLA = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/** @param {string} s */
export function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * El correo completo. Todo se escapa menos `parrafos`, que ya vienen en HTML (con lo variable escapado
 * por quien los arma).
 * @param {{ titulo: string, previa: string, parrafos: string[], enlace: string, boton: string, aviso: string, caja?: { titulo: string, detalle: string } }} d
 * @returns {string}
 */
export function envolverCorreo(d) {
  const e = esc(d.enlace);
  const caja = d.caja
    ? `<table ${TABLA} class="caja" width="100%" style="background:${C.caja};border:1px solid ${C.borde};border-radius:10px;border-collapse:separate;margin-bottom:22px"><tr><td style="padding:16px 18px">
<div class="texto" style="font-size:18px;line-height:1.35;font-weight:700;color:${C.texto}">${esc(d.caja.titulo)}</div>
<div class="suave" style="font-size:15px;line-height:1.4;color:${C.suave};padding-top:2px">${esc(d.caja.detalle)}</div>
</td></tr></table>
`
    : '';
  const parrafos = d.parrafos
    .map((p) => `<p class="texto" style="margin:0 0 18px;font-size:16px;line-height:1.6;color:${C.texto}">${p}</p>`)
    .join('\n');
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(d.titulo)}</title>
<style>${LETRAS}</style>
<style>@media (max-width:520px){.lado{padding-left:22px!important;padding-right:22px!important}.titulo{font-size:26px!important}.boton{width:100%!important}.boton a{display:block!important;text-align:center!important}}</style>
<style>@media (prefers-color-scheme:dark){${OSCURO}}</style></head>
<body class="fondo" style="margin:0;padding:0;background:${C.fondo};${CUERPO}">
<div style="display:none;max-height:0;overflow:hidden">${esc(d.previa)}</div>
<table ${TABLA} class="fondo" width="100%" style="background:${C.fondo};${CUERPO}"><tr><td align="center" style="padding:28px 14px">
<table ${TABLA} class="tarjeta" width="100%" style="max-width:600px;background:${C.tarjeta};border:1px solid ${C.borde};border-radius:14px;border-collapse:separate;overflow:hidden">
<tr><td class="lado" bgcolor="${C.noche}" align="left" style="background:${C.noche};padding:24px 34px 30px;border-radius:13px 13px 0 0">
<table ${TABLA}><tr>
<td valign="middle" style="padding-right:10px"><img src="${IMAGENES_CORREO.visor}" width="36" height="36" alt="" style="display:block;border:0"></td>
<td valign="middle" style="${TITULO};font-size:21px;font-weight:600;color:${C.claro}">Parroquia <i style="font-weight:500">en Vivo</i></td>
</tr></table>
<table ${TABLA} width="100%" style="margin-top:24px;border-collapse:separate">
<tr>${esquina('top', 'left')}${HUECO}${esquina('top', 'right')}</tr>
<tr><td></td><td style="padding:2px 4px"><h1 class="titulo" style="margin:0;${TITULO};font-size:32px;line-height:1.15;font-weight:600;color:${C.claro}">${esc(d.titulo)}</h1></td><td></td></tr>
<tr>${esquina('bottom', 'left')}${HUECO}${esquina('bottom', 'right')}</tr>
</table>
</td></tr>
<tr><td class="lado" align="left" style="padding:30px 34px 8px">
${caja}${parrafos}
<table ${TABLA} class="boton" style="background:${C.primario};border-radius:10px;border-collapse:separate;margin-top:8px"><tr><td>
<a href="${e}" style="display:inline-block;padding:16px 30px;font-size:17px;font-weight:700;color:#ffffff;text-decoration:none">${esc(d.boton)}</a>
</td></tr></table>
<p class="suave" style="margin:22px 0 0;font-size:14px;line-height:1.55;color:${C.suave}">${esc(d.aviso)}</p>
</td></tr>
<tr><td class="lado" align="left" style="padding:20px 34px 28px">
<p class="suave raya" style="margin:0;padding-top:18px;border-top:1px solid ${C.borde};font-size:13px;line-height:1.55;color:${C.suave}">Si el botón no funciona, copia esta dirección en tu navegador:<br><span class="enlace" style="color:${C.primario};word-break:break-all">${e}</span></p>
</td></tr>
</table>
<table ${TABLA} width="100%" style="max-width:600px"><tr><td class="lado" align="left" style="padding:22px 34px 8px">
<table ${TABLA}><tr>
<td valign="middle" style="padding-right:12px"><img class="iso-claro" src="${IMAGENES_CORREO.isotipo}" width="44" height="30" alt="" style="display:block;border:0"><!--[if !mso]><!--><img class="iso-oscuro" src="${IMAGENES_CORREO.isotipoBlanco}" width="44" height="30" alt="" style="display:none;border:0"><!--<![endif]--></td>
<td valign="middle" class="suave" style="font-size:13px;line-height:1.4;color:${C.suave}">Hecho por<br><b class="texto" style="color:${C.texto}">Comunicaciones Parroquia Ciudad Arce</b></td>
</tr></table>
<p class="suave" style="margin:14px 0 0;font-size:13px;line-height:1.55;color:${C.suave}">Este correo no recibe respuestas. Para ayuda escribe a <a class="enlace" href="mailto:${CORREO_AYUDA}" style="color:${C.primario}">${CORREO_AYUDA}</a>.</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
}
