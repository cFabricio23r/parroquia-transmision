/*
  Genera las transiciones Stinger para OBS (video .webm con transparencia, sin sonido).

  Uso (desde la carpeta raíz del repositorio):
    npm install
    npx playwright install chromium
    npm run transiciones

  O una sola:
    node herramientas/transiciones/render.js --plantilla stinger.html --duracion 2 --salida transiciones/Transicion_2000ms_Logo.webm

  Requiere ffmpeg en el PATH (https://www.gyan.dev/ffmpeg/builds/ → agregar la carpeta bin al PATH).
*/
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');

function arg(nombre, defecto) {
  const i = process.argv.indexOf('--' + nombre);
  return i > -1 ? process.argv[i + 1] : defecto;
}

const plantilla = path.resolve(__dirname, arg('plantilla', 'stinger.html'));
const duracion = parseFloat(arg('duracion', '2'));
const salida = path.resolve(process.cwd(), arg('salida', 'transiciones/Transicion.webm'));
const fps = 60;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stinger-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.addInitScript((d) => { window.DURACION_TOTAL = d; }, duracion);
  await p.goto('file://' + plantilla.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '/$1:'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const n = Math.round(fps * duracion);
  for (let f = 0; f < n; f++) {
    await p.evaluate((t) => window.setFrame(t), f / fps);
    await p.screenshot({ path: path.join(tmp, `f${String(f).padStart(4, '0')}.png`), omitBackground: true });
    if (f % 20 === 0) process.stdout.write(`  cuadro ${f}/${n}\r`);
  }
  await b.close();

  fs.mkdirSync(path.dirname(salida), { recursive: true });
  const entrada = ['-y', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.png')];
  execFileSync('ffmpeg', [...entrada, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '6M', '-auto-alt-ref', '0', '-row-mt', '1', '-an', salida], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('\nListo:', salida, `(punto de transición en OBS: ${Math.round(duracion * 500)} ms)`);
})();
