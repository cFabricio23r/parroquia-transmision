'use client';

import { useState } from 'react';
import type { LogoParroquia } from '../../lib/logo-parroquia';
import { Icono } from './Icono';

/**
 * El logo de la parroquia en una lista, o la iglesia si no tiene o si no cargó. En modo oscuro va el blanco
 * y en claro el de color; si solo hay uno, se ve en los dos modos sobre un fondo que lo deja leer.
 */
export function EmblemaParroquia({ logo, tamano, grosor }: { logo?: LogoParroquia | null; tamano: number; grosor?: number }) {
  const [fallo, setFallo] = useState(false);
  if (fallo || !logo || (!logo.blanco && !logo.color)) return <Icono nombre="church" tamano={tamano} grosor={grosor} />;
  const { blanco, color } = logo;
  const alFallar = () => setFallo(true);
  // El ref cubre una imagen que falló antes de que cargara el JavaScript.
  const revisar = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFallo(true);
  };
  // Decorativo: el nombre va al lado.
  return (
    <>
      {blanco && <img ref={revisar} src={blanco} alt="" onError={alFallar} className={color ? 'pv-logo-oscuro' : 'pv-logo-solo-blanco'} />}
      {color && <img ref={revisar} src={color} alt="" onError={alFallar} className={blanco ? 'pv-logo-claro' : 'pv-logo-solo-color'} />}
    </>
  );
}
