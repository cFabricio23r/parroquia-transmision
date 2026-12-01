import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';
import { DRIVE_APP, RUTA_APP } from './lib/descarga-app';

/*
  vicaria/vercel.json es la única fuente de verdad de los rewrites y headers de las pantallas
  (también la lee herramientas/servidor-vicaria.js). Aquí se devuelven tal cual.
*/
const reglas = JSON.parse(readFileSync(path.join(process.cwd(), '..', 'vicaria', 'vercel.json'), 'utf8'));

const config: NextConfig = {
  // El repo tiene otro package-lock.json en la raíz; se fija la raíz de Turbopack aquí.
  turbopack: { root: process.cwd() },
  async rewrites() {
    // La app instalada antes de la lista única pide también estas tres; con un solo 404 no guarda ninguna página y deja
    // de actualizarse. guardadas-sync.js es semana-sync.js: panel.html la carga si no tiene la otra.
    const appVieja = [
      { source: '/:slug/guardadas-sync.js', destination: '/semana-sync.js' },
      { source: '/:slug/guardadas.js', destination: '/semana.js' },
      { source: '/:slug/guardadas-nucleo.js', destination: '/semana.js' },
    ];
    return [...(reglas.rewrites ?? []), ...appVieja];
  },
  async redirects() {
    // No permanente: el navegador no la guarda, y el archivo puede cambiar de lugar.
    return [{ source: RUTA_APP, destination: DRIVE_APP, permanent: false }];
  },
  async headers() {
    // El editor solo se deja enmarcar por el propio sitio (contra clickjacking). Solo /editor: las
    // pantallas /<slug>/pantalla.html las enmarca la vista previa del editor y OBS las abre sueltas.
    const editor = [{ key: 'Content-Security-Policy', value: "frame-ancestors 'self'" }];
    return [...(reglas.headers ?? []), { source: '/editor', headers: editor }, { source: '/editor/:path*', headers: editor }];
  },
};

export default config;
