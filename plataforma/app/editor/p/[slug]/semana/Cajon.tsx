'use client';
// El cajón de la derecha de «Semana»: un <dialog> modal a todo el alto (Esc lo cierra y el foco vuelve a donde estaba).
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { Caja } from '../../../../componentes/CajaInfo';
import { Icono } from '../../../../componentes/Icono';

export function Cajon({
  abierto,
  titulo,
  texto,
  error,
  pie,
  onCerrar,
  children,
}: {
  abierto: boolean;
  titulo: string;
  texto?: ReactNode;
  error: string | null;
  pie: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const previo = useRef<HTMLElement | null>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) {
      previo.current = document.activeElement as HTMLElement | null;
      d.showModal();
    } else if (!abierto && d.open) {
      d.close();
    }
  }, [abierto]);
  return (
    <dialog
      ref={ref}
      className="sem-cajon"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClose={() => {
        previo.current?.focus();
        previo.current = null;
      }}
    >
      <div className="sem-cajon-cabeza">
        <div className="sem-cajon-textos">
          <h2 id={id} className="sem-cajon-titulo">
            {titulo}
          </h2>
          {texto && <p className="sem-cajon-texto">{texto}</p>}
        </div>
        <Boton variante="fantasma" compacto className="pv-boton-icono" aria-label="Cerrar" onClick={onCerrar}>
          <Icono nombre="x" tamano={18} />
        </Boton>
      </div>
      <div className="sem-cajon-cuerpo">{children}</div>
      {error && (
        <div className="sem-cajon-error">
          <Caja tono="error" rol="alert">
            {error}
          </Caja>
        </div>
      )}
      <div className="sem-cajon-pie">{pie}</div>
    </dialog>
  );
}
