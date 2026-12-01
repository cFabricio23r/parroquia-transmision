'use client';
// La lista de títulos (tablero W-titulos): una fila por título con su tirador (arrastrar, o las flechas del teclado)
// y el lápiz, que abre el campo en la misma fila con subir, bajar y quitar.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { Icono } from '../../../../componentes/Icono';

export const MAX_TITULO_CAMARA = 40;

/** La lista con el título `de` en el lugar `a`. */
export function moverTitulo(lista: string[], de: number, a: number): string[] {
  if (de === a || de < 0 || a < 0 || de >= lista.length || a >= lista.length) return lista;
  const l = [...lista];
  l.splice(a, 0, ...l.splice(de, 1));
  return l;
}

type Props = {
  titulos: string[];
  onCambiar: (l: string[]) => void;
  /** La fila con el campo abierto. */
  abierto: number | null;
  onAbrir: (i: number | null) => void;
};

export function ListaTitulos({ titulos, onCambiar, abierto, onAbrir }: Props) {
  const [arrastrado, setArrastrado] = useState<number | null>(null);
  const [sobre, setSobre] = useState<number | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (abierto !== null) campo.current?.focus();
  }, [abierto]);

  const enfocar = (selector: string) => requestAnimationFrame(() => lista.current?.querySelector<HTMLElement>(selector)?.focus());
  const mover = (de: number, a: number) => onCambiar(moverTitulo(titulos, de, a));
  const conFlechas = (e: KeyboardEvent, i: number) => {
    const a = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
    if (a < 0 || a >= titulos.length) return;
    e.preventDefault();
    mover(i, a);
    enfocar(`[data-tirador="${a}"]`);
  };
  const quitar = (i: number) => {
    onCambiar(titulos.filter((_, j) => j !== i));
    onAbrir(null);
  };
  // Un título en blanco no se queda en la lista.
  const listo = (i: number) => {
    if (!titulos[i].trim()) return quitar(i);
    onAbrir(null);
    enfocar(`[data-editar="${i}"]`);
  };
  const soltar = () => {
    setArrastrado(null);
    setSobre(null);
  };

  return (
    <ul className="pv-filas" ref={lista}>
      {titulos.map((t, i) => {
        const nombre = t.trim() || `el título ${i + 1}`;
        return (
          <li
            key={i}
            className={`pv-fila pv-titulo-fila${sobre === i && arrastrado !== null && arrastrado !== i ? ' pv-titulo-fila--sobre' : ''}`}
            onDragOver={(e) => {
              if (arrastrado === null) return;
              e.preventDefault();
              setSobre(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (arrastrado !== null) {
                mover(arrastrado, i);
                onAbrir(null);
              }
              soltar();
            }}
          >
            <button
              type="button"
              className="pv-tirador-fila"
              aria-label={`Mover ${nombre}: usa las flechas arriba y abajo`}
              title="Arrastra para ordenar"
              data-tirador={i}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', t);
                setArrastrado(i);
              }}
              onDragEnd={soltar}
              onKeyDown={(e) => conFlechas(e, i)}
            >
              <Icono nombre="grip" />
            </button>
            {abierto === i ? (
              <form
                className="pv-titulo-editar"
                onSubmit={(e) => {
                  e.preventDefault();
                  listo(i);
                }}
              >
                <input
                  ref={campo}
                  id={`titulo-camara-${i}`}
                  className="pv-campo-control"
                  aria-label={`Título ${i + 1}`}
                  placeholder="Por ejemplo: Santa Misa Dominical"
                  maxLength={MAX_TITULO_CAMARA}
                  value={t}
                  onChange={(e) => onCambiar(titulos.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') listo(i);
                  }}
                />
                <span className="pv-titulo-acciones">
                  <button
                    type="button"
                    className="pv-boton-chico"
                    aria-label={`Subir el título ${i + 1}`}
                    disabled={i === 0}
                    onClick={() => {
                      mover(i, i - 1);
                      onAbrir(i - 1);
                    }}
                  >
                    <Icono nombre="chev" clase="pv-icono--arriba" />
                  </button>
                  <button
                    type="button"
                    className="pv-boton-chico"
                    aria-label={`Bajar el título ${i + 1}`}
                    disabled={i === titulos.length - 1}
                    onClick={() => {
                      mover(i, i + 1);
                      onAbrir(i + 1);
                    }}
                  >
                    <Icono nombre="chev" />
                  </button>
                  <button type="button" className="pv-boton-chico pv-boton-chico--peligro" aria-label={`Quitar el título ${i + 1}`} onClick={() => quitar(i)}>
                    <Icono nombre="trash" />
                  </button>
                  <Boton type="submit" variante="secundario" compacto>
                    Listo
                  </Boton>
                </span>
              </form>
            ) : (
              <>
                <span className="pv-fila-textos">
                  <span className="pv-fila-titulo">{t.trim() || 'Sin texto'}</span>
                </span>
                <button type="button" className="pv-boton-chico" data-editar={i} aria-label={`Editar ${nombre}`} onClick={() => onAbrir(i)}>
                  <Icono nombre="edit" />
                </button>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
