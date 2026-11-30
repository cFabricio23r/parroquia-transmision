'use client';

// Botón de modo claro/oscuro. Sin elección guardada manda el sistema; al tocarlo se cambia al otro modo
// y se recuerda en este dispositivo.
import { CLAVE_TEMA, otroTema, temaGuardado, type Tema } from '../../lib/sitio/tema';
import { Icono } from './Iconos';

function temaActual(): Tema {
  const puesto = temaGuardado(document.documentElement.dataset.stTema ?? null);
  if (puesto) return puesto;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
}

export function BotonTema() {
  function cambiar() {
    const nuevo = otroTema(temaActual());
    document.documentElement.dataset.stTema = nuevo;
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo);
    } catch {
      // Modo privado o almacenamiento lleno: el modo cambia igual, solo no se recuerda.
    }
  }
  return (
    <button type="button" className="btn btn-secondary icon-btn" aria-label="Cambiar entre modo claro y oscuro" onClick={cambiar}>
      <Icono nombre="modo" />
    </button>
  );
}
