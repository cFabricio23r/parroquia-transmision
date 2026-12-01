'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Icono } from '../../componentes/Icono';

/** «Más acciones» de una fila: un botón con una lista corta, en la capa superior (la tabla recorta lo suyo). */
export function MenuFila({ etiqueta, acciones }: { etiqueta: string; acciones: { texto: ReactNode; etiqueta: string; onClick: () => void }[] }) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [abierta, setAbierta] = useState(false);

  function colocar() {
    const b = boton.current?.getBoundingClientRect();
    const l = lista.current;
    if (!b || !l) return;
    l.style.top = `${Math.max(8, Math.min(b.bottom + 4, window.innerHeight - l.offsetHeight - 8))}px`;
    l.style.right = `${Math.max(8, document.documentElement.clientWidth - b.right)}px`;
  }

  return (
    <>
      <button
        ref={boton}
        type="button"
        className="pv-admin-mas"
        aria-label={etiqueta}
        aria-expanded={abierta}
        aria-controls={id}
        popoverTarget={id}
      >
        <Icono nombre="mas" tamano={16} />
      </button>
      <div
        ref={lista}
        id={id}
        popover="auto"
        className="pv-admin-menu"
        onToggle={(e) => {
          const si = e.newState === 'open';
          setAbierta(si);
          if (si) colocar();
        }}
      >
        {acciones.map((a) => (
          <button
            key={a.etiqueta}
            type="button"
            className="pv-boton pv-boton--fantasma-peligro pv-boton--compacto"
            aria-label={a.etiqueta}
            onClick={() => {
              lista.current?.hidePopover();
              boton.current?.focus();
              a.onClick();
            }}
          >
            {a.texto}
          </button>
        ))}
      </div>
    </>
  );
}
