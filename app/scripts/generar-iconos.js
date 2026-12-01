// Genera los PNG de los íconos y del splash desde los SVG de assets/icono/ y assets/portada/.
// Se corre a mano con `npm run iconos` cuando cambia un SVG; los PNG quedan en git.
// Rasteriza con @resvg/resvg-js (devDependency fijada en 2.6.2), sin fuentes del sistema:
// los íconos no llevan texto.
//
// - Ícono común y capas del ícono adaptativo, a 1024 px: Expo los achica a cada densidad al
//   compilar (`icon` y `android.adaptiveIcon` de app.json).
// - El Visor del splash, a 600 px (150 dp × 4): `image` de expo-splash-screen en app.json.
// - Ícono de la notificación: va directo a los recursos del módulo transmisor, en las 5 densidades
//   de 24 dp (ServicioTransmision.kt lo usa como R.drawable.ic_notificacion).
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const ICONO = path.join('assets', 'icono');
const PORTADA = path.join('assets', 'portada');
const RES_MODULO = path.join('modules', 'transmisor', 'android', 'src', 'main', 'res');

// Densidades de Android: 24 dp de la notificación por el multiplicador de cada una.
const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const SALIDAS = [
  { svg: path.join(ICONO, 'icono.svg'), destino: path.join(ICONO, 'icono.png'), ancho: 1024 },
  { svg: path.join(ICONO, 'fondo.svg'), destino: path.join(ICONO, 'fondo.png'), ancho: 1024 },
  { svg: path.join(ICONO, 'frente.svg'), destino: path.join(ICONO, 'frente.png'), ancho: 1024 },
  { svg: path.join(ICONO, 'monocromo.svg'), destino: path.join(ICONO, 'monocromo.png'), ancho: 1024 },
  { svg: path.join(PORTADA, 'visor.svg'), destino: path.join(PORTADA, 'visor.png'), ancho: 600 },
  ...Object.entries(DENSIDADES).map(([nombre, x]) => ({
    svg: path.join(ICONO, 'notificacion.svg'),
    destino: path.join(RES_MODULO, `drawable-${nombre}`, 'ic_notificacion.png'),
    ancho: 24 * x,
  })),
];

/**
 * Rasteriza `rutaSvg` a `ancho` px. Devuelve el PNG y los píxeles RGBA. Ojo: los píxeles vienen
 * premultiplicados (un blanco con transparencia a da r = g = b = a; comprobado al escribir los tests).
 */
function renderizar(rutaSvg, ancho) {
  const r = new Resvg(fs.readFileSync(rutaSvg, 'utf8'), {
    fitTo: { mode: 'width', value: ancho },
    font: { loadSystemFonts: false },
  });
  const img = r.render();
  return { ancho: img.width, alto: img.height, pixeles: img.pixels, png: () => img.asPng() };
}

/**
 * Escribe todas las SALIDAS debajo de `destino` (por defecto, la misma app), leyendo los SVG de
 * `raizApp`. Devuelve las rutas escritas.
 */
function generar(raizApp, destino = raizApp) {
  const escritos = SALIDAS.map((s) => {
    const img = renderizar(path.join(raizApp, s.svg), s.ancho);
    if (img.ancho !== s.ancho || img.alto !== s.ancho) {
      throw new Error(`${s.svg}: salió de ${img.ancho}×${img.alto}, se esperaba ${s.ancho}×${s.ancho}`);
    }
    const ruta = path.join(destino, s.destino);
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    fs.writeFileSync(ruta, img.png());
    return ruta;
  });
  return escritos;
}

module.exports = { SALIDAS, renderizar, generar };

if (require.main === module) {
  const raizApp = path.resolve(__dirname, '..');
  for (const ruta of generar(raizApp)) console.log(path.relative(raizApp, ruta));
}
