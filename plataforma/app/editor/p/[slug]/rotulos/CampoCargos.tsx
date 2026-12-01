'use client';
// Los cargos sugeridos como fichas (tablero W-rotulos): la × quita uno y «Agregar cargo» abre el campo. Las reglas
// (12 cargos, 200 caracteres) son las de `leerCargos`; se pueden pegar varios separados por «·».
import { useEffect, useRef, useState } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { Icono } from '../../../../componentes/Icono';
import { leerCargos } from '../../../../../lib/editor/rotulos';

export const SIN_CARGOS = 'Si no agregas ninguno, el panel sugiere los de siempre.';

export function CampoCargos({ cargos, onCambiar }: { cargos: string[]; onCambiar: (cargos: string[] | undefined) => void }) {
  const [nuevo, setNuevo] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const campo = useRef<HTMLInputElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const abierto = nuevo !== null;
  useEffect(() => {
    if (abierto) campo.current?.focus();
  }, [abierto]);

  const enfocarAgregar = () => requestAnimationFrame(() => caja.current?.querySelector<HTMLElement>('[data-agregar]')?.focus());
  const cerrar = () => {
    setNuevo(null);
    setError(undefined);
    enfocarAgregar();
  };
  const agregar = () => {
    const partes = (nuevo ?? '').split('·').map((c) => c.trim()).filter((c, i, l) => c && !cargos.includes(c) && l.indexOf(c) === i);
    if (!partes.length) return cerrar();
    const l = leerCargos([...cargos, ...partes].join(' · '));
    if ('error' in l) return setError(l.error);
    onCambiar(l.cargos);
    cerrar();
  };
  const quitar = (i: number) => {
    const quedan = cargos.filter((_, j) => j !== i);
    onCambiar(quedan.length ? quedan : undefined);
    enfocarAgregar();
  };

  return (
    <div className="pv-cargos" ref={caja}>
      <ul className="pv-cargos-lista" aria-label="Cargos sugeridos">
        {cargos.map((c, i) => (
          <li key={`${c}-${i}`} className="pv-cargo">
            <span>{c}</span>
            <button type="button" className="pv-cargo-quitar" aria-label={`Quitar ${c}`} onClick={() => quitar(i)}>
              <Icono nombre="x" tamano={12} />
            </button>
          </li>
        ))}
        {!abierto && (
          <li>
            <Boton variante="fantasma" compacto data-agregar="" onClick={() => setNuevo('')}>
              <Icono nombre="plus" tamano={14} />
              Agregar cargo
            </Boton>
          </li>
        )}
      </ul>
      {cargos.length === 0 && !abierto && <p className="pv-campo-ayuda pv-cargos-vacio">{SIN_CARGOS}</p>}
      {abierto && (
        <form
          className="pv-cargo-nuevo"
          onSubmit={(e) => {
            e.preventDefault();
            agregar();
          }}
        >
          <input
            ref={campo}
            id="rotulos-cargo"
            className="pv-campo-control"
            aria-label="Cargo nuevo"
            placeholder="Por ejemplo: Lector"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'rotulos-cargo-error' : undefined}
            value={nuevo}
            onChange={(e) => {
              setNuevo(e.target.value);
              setError(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cerrar();
            }}
          />
          <Boton type="submit" variante="secundario" compacto>
            Agregar
          </Boton>
          <Boton variante="fantasma" compacto onClick={cerrar}>
            Cancelar
          </Boton>
        </form>
      )}
      {error && (
        <span id="rotulos-cargo-error" className="pv-campo-error" role="alert">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </div>
  );
}
