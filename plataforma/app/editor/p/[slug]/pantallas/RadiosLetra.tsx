'use client';
// La letra como lista de radios, cada opción escrita en su letra (tablero W-pantallas). A la vista quedan tres
// (siempre la elegida); las demás salen con «Más letras».
import { useState } from 'react';

type Opcion = { valor: string; texto: string };
export const LETRAS_A_LA_VISTA = 3;

/** Las primeras `cuantas`, con la elegida en el último lugar si no estaba entre ellas. */
export function letrasALaVista(opciones: Opcion[], valor: string, cuantas = LETRAS_A_LA_VISTA): Opcion[] {
  const primeras = opciones.slice(0, cuantas);
  const elegida = opciones.find((o) => o.valor === valor);
  return !elegida || primeras.includes(elegida) ? primeras : [...primeras.slice(0, -1), elegida];
}

export function RadiosLetra({
  etiqueta,
  nombre,
  opciones,
  familias,
  valor,
  onCambiar,
}: {
  etiqueta: string;
  nombre: string;
  opciones: Opcion[];
  familias: Record<string, string>;
  valor: string;
  onCambiar: (v: string) => void;
}) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? opciones : letrasALaVista(opciones, valor);
  return (
    <div className="pv-segmentado" role="radiogroup" aria-labelledby={`${nombre}-etiqueta`}>
      <span id={`${nombre}-etiqueta`} className="pv-segmentado-etiqueta">
        {etiqueta}
      </span>
      <div className="pv-letras">
        {visibles.map((o) => (
          <label key={o.valor} className="pv-letra" style={{ fontFamily: familias[o.valor] }}>
            <input type="radio" name={nombre} value={o.valor} checked={o.valor === valor} onChange={() => onCambiar(o.valor)} />
            {o.texto.replace(/ \(.*\)$/, '')}
          </label>
        ))}
        <button type="button" className="pv-letras-mas" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? 'Menos letras' : `Más letras (${opciones.length - LETRAS_A_LA_VISTA})`}
        </button>
      </div>
    </div>
  );
}
