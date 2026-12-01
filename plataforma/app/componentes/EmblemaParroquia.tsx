'use client';

import { useState } from 'react';
import type { LogoParroquia } from '../../lib/logo-parroquia';
import { Icono } from './Icono';

/**
 * El logo de la parroquia en una lista, o la iglesia si no tiene o si no cargó. En modo oscuro va el blanco
 * y en claro el de color; si solo hay uno, se ve en los dos modos sobre un fondo que lo deja leer.
 */
export function EmblemaParroquia({ logo, tamano, grosor }: { logo?: LogoParroquia | null; tamano: number; grosor?: number }) {
  // Las direcciones que no cargaron: una firmada que se renueva vuelve a intentarse.
  const [fallas, setFallas] = useState<readonly string[]>([]);
  const sana = (src?: string | null) => (src && !fallas.includes(src) ? src : null);
  const blanco = sana(logo?.blanco);
  const color = sana(logo?.color);
  if (!blanco && !color) return <Icono nombre="church" tamano={tamano} grosor={grosor} />;
  const alFallar = (src: string) => setFallas((f) => (f.includes(src) ? f : [...f, src]));
  // El ref cubre una imagen que falló antes de que cargara el JavaScript.
  const revisar = (src: string) => (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) alFallar(src);
  };
  // Decorativo: el nombre va al lado.
  return (
    <>
      {blanco && <img ref={revisar(blanco)} src={blanco} alt="" onError={() => alFallar(blanco)} className={color ? 'pv-logo-oscuro' : 'pv-logo-solo-blanco'} />}
      {color && <img ref={revisar(color)} src={color} alt="" onError={() => alFallar(color)} className={blanco ? 'pv-logo-claro' : 'pv-logo-solo-color'} />}
    </>
  );
}
