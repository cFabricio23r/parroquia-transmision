'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { clasesBoton } from '../../../../componentes/Boton';
import { Icono } from '../../../../componentes/Icono';

// Al cambiar de mes las flechas se vuelven a montar: el foco vuelve a la que se usó.
let usada: 'Mes anterior' | 'Mes siguiente' | null = null;

function Flecha({ etiqueta, icono, href }: { etiqueta: 'Mes anterior' | 'Mes siguiente'; icono: 'arrowl' | 'arrowr'; href: string | null }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (usada !== etiqueta) return;
    usada = null;
    const foco = document.activeElement;
    if (foco === null || foco === document.body) ref.current?.focus({ preventScroll: true });
  }, [etiqueta, href]);
  const comunes = {
    ref,
    className: clasesBoton('secundario', true, false, 'pv-boton-icono'),
    'aria-label': etiqueta,
    'aria-describedby': 'rep-mes',
    children: <Icono nombre={icono} />,
  };
  // Apagada sigue recibiendo el foco: `disabled` lo tiraría al <body>.
  if (href === null) return <a {...comunes} role="link" aria-disabled="true" tabIndex={0} />;
  return (
    <Link
      {...comunes}
      href={href}
      onClick={() => {
        usada = etiqueta;
      }}
    />
  );
}

export function FlechasMes({ anterior, siguiente }: { anterior: string; siguiente: string | null }) {
  return (
    <>
      <Flecha etiqueta="Mes anterior" icono="arrowl" href={anterior} />
      <Flecha etiqueta="Mes siguiente" icono="arrowr" href={siguiente} />
    </>
  );
}
