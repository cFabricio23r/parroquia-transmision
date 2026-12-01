'use client';
import { usePathname } from 'next/navigation';

/** La dirección que se abrió, para quien la escribió mal. */
export function DireccionActual() {
  const ruta = usePathname();
  return ruta ? <span className="pv-mono">{ruta}</span> : null;
}
