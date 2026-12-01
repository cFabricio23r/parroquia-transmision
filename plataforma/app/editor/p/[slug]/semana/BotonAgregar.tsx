'use client';
// «Agregar transmisión»: abre las tres clases que hay (una sola vez, fija y serie de días).
import { useEffect, useRef, useState } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { Icono, type NombreIcono } from '../../../../componentes/Icono';

export type Agregar = 'unica' | 'fija' | 'serie';
const OPCIONES: { id: Agregar; icono: NombreIcono; titulo: string; texto: string }[] = [
  { id: 'unica', icono: 'calendar', titulo: 'Una sola vez', texto: 'Un día y una hora' },
  { id: 'fija', icono: 'refresh', titulo: 'Fija', texto: 'Todas las semanas' },
  { id: 'serie', icono: 'layers', titulo: 'Serie de días', texto: 'Como una novena' },
];

export function BotonAgregar({ onElegir }: { onElegir: (que: Agregar) => void }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('focusin', fuera);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('focusin', fuera);
    };
  }, [abierto]);
  // El foco vuelve al botón antes de abrir el cajón: al cerrarlo, se devuelve ahí.
  const cerrar = () => {
    setAbierto(false);
    document.getElementById('sem-agregar')?.focus();
  };
  return (
    <div
      ref={caja}
      className="sem-agregar"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && abierto) cerrar();
      }}
    >
      <Boton id="sem-agregar" aria-expanded={abierto} aria-controls="sem-agregar-opciones" onClick={() => setAbierto(!abierto)}>
        <Icono nombre="plus" />
        Agregar transmisión
      </Boton>
      {abierto && (
        <ul id="sem-agregar-opciones" className="sem-agregar-opciones">
          {OPCIONES.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                className="sem-agregar-opcion"
                onClick={() => {
                  cerrar();
                  onElegir(o.id);
                }}
              >
                <Icono nombre={o.icono} />
                <span className="sem-agregar-textos">
                  <span className="sem-agregar-titulo">{o.titulo}</span>
                  <span className="sem-agregar-texto">{o.texto}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
