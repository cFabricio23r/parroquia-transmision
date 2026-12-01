'use client';
// Desplegable de letras (mejora 7): un botón con la letra elegida y, al tocarlo, la lista con cada
// opción escrita en su propia letra. Patrón «combobox de solo elegir»: el foco se queda en el botón y
// `aria-activedescendant` señala la opción activa, así el teclado tiene un solo dueño.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icono } from './Icono';

type Opcion = { valor: string; texto: string };
type Props = {
  etiqueta: string;
  opciones: Opcion[];
  /** La `font-family` de cada valor (estilos/fuentes.css). */
  familias: Record<string, string>;
  valor: string;
  onCambiar: (v: string) => void;
  /** De acá salen los ids: dos listas en la misma página necesitan nombres distintos. */
  nombre?: string;
};
type Accion = { abrir?: true; activa?: number; elegir?: number; cerrar?: true; foco?: 'boton' };

/** Qué hace cada tecla, o `null` si la lista no la usa (y el navegador sigue con lo suyo). */
export function teclaListaTipografias(tecla: string, abierta: boolean, activa: number, total: number): Accion | null {
  if (!abierta) return ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(tecla) ? { abrir: true } : null;
  switch (tecla) {
    case 'ArrowDown':
      return { activa: Math.min(activa + 1, total - 1) };
    case 'ArrowUp':
      return { activa: Math.max(activa - 1, 0) };
    case 'Home':
      return { activa: 0 };
    case 'End':
      return { activa: total - 1 };
    case 'Enter':
    case ' ':
      return { elegir: activa, cerrar: true, foco: 'boton' };
    case 'Escape':
      return { cerrar: true, foco: 'boton' };
    case 'Tab':
      return { cerrar: true };
    default:
      return null;
  }
}

/** Lo que se ve, sin estado. `activa` es el índice de la opción que señala el teclado. */
export function VistaListaTipografias({
  etiqueta,
  opciones,
  familias,
  valor,
  nombre,
  abierta,
  activa,
  onBoton,
  onElegir,
  onTecla,
  onSalir,
}: Omit<Props, 'onCambiar' | 'nombre'> & {
  nombre: string;
  abierta: boolean;
  activa: number;
  onBoton: () => void;
  onElegir: (i: number) => void;
  onTecla: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onSalir: () => void;
}) {
  const elegida = opciones.find((o) => o.valor === valor) ?? opciones[0];
  return (
    <div className="pv-tipografias" role="group" aria-labelledby={`${nombre}-etiqueta`}>
      <span className="pv-segmentado-etiqueta" id={`${nombre}-etiqueta`}>{etiqueta}</span>
      <div className="pv-tipografias-caja">
        <button
          type="button"
          role="combobox"
          className="pv-tipografias-boton"
          id={`${nombre}-boton`}
          aria-haspopup="listbox"
          aria-expanded={abierta}
          aria-controls={abierta ? `${nombre}-lista` : undefined}
          aria-activedescendant={abierta ? `${nombre}-op-${activa}` : undefined}
          aria-labelledby={`${nombre}-etiqueta`}
          style={{ fontFamily: elegida && familias[elegida.valor] }}
          onClick={onBoton}
          onKeyDown={onTecla}
          // Firefox puede hacer clic al soltar Espacio aunque `keydown` lo haya frenado: abriría y cerraría.
          onKeyUp={(e) => {
            if (e.key === ' ') e.preventDefault();
          }}
          // Safari quita el foco al apretar el botón: el `blur` cerraría la lista y el clic la reabriría.
          onMouseDown={(e) => e.preventDefault()}
          onBlur={onSalir}
        >
          <span className="pv-tipografias-elegida">{elegida?.texto}</span>
          <span className="pv-tipografias-flecha" aria-hidden="true"><Icono nombre="chev" tamano={16} /></span>
        </button>
        {abierta && (
          // Sin `preventDefault`, apretar el ratón en la lista le quita el foco al botón y la cierra antes del clic.
          <ul
            className="pv-tipografias-lista"
            id={`${nombre}-lista`}
            role="listbox"
            aria-labelledby={`${nombre}-etiqueta`}
            onMouseDown={(e) => e.preventDefault()}
          >
            {opciones.map((o, i) => (
              <li
                key={o.valor}
                id={`${nombre}-op-${i}`}
                role="option"
                aria-selected={o.valor === valor}
                className={i === activa ? 'pv-tipografia pv-tipografia--activa' : 'pv-tipografia'}
                style={{ fontFamily: familias[o.valor] }}
                onClick={() => onElegir(i)}
              >
                <span>{o.texto}</span>
                {o.valor === valor && <span className="pv-tipografia-marca" aria-hidden="true">✓</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ListaTipografias({ etiqueta, opciones, familias, valor, onCambiar, nombre = 'rotulos-tipografia' }: Props) {
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const enfocar = () => document.getElementById(`${nombre}-boton`)?.focus();

  const abrir = () => {
    setActiva(Math.max(0, opciones.findIndex((o) => o.valor === valor)));
    setAbierta(true);
  };
  const elegir = (i: number) => {
    const o = opciones[i];
    if (o && o.valor !== valor) onCambiar(o.valor);
  };

  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierta]);

  // Al abrirse cerca del borde de abajo, que la lista entera quede a la vista; después, la opción activa.
  useEffect(() => {
    if (abierta) document.getElementById(`${nombre}-lista`)?.scrollIntoView({ block: 'nearest' });
  }, [abierta, nombre]);
  useEffect(() => {
    if (abierta) document.getElementById(`${nombre}-op-${activa}`)?.scrollIntoView({ block: 'nearest' });
  }, [abierta, activa, nombre]);

  return (
    <div ref={caja}>
      <VistaListaTipografias
        etiqueta={etiqueta}
        opciones={opciones}
        familias={familias}
        valor={valor}
        nombre={nombre}
        abierta={abierta}
        activa={activa}
        onBoton={() => {
          enfocar(); // Safari no enfoca un botón al tocarlo, y sin foco no hay teclado ni `blur` que la cierre.
          if (abierta) setAbierta(false);
          else abrir();
        }}
        onElegir={(i) => {
          elegir(i);
          setAbierta(false);
          enfocar();
        }}
        onTecla={(e) => {
          const a = teclaListaTipografias(e.key, abierta, activa, opciones.length);
          if (!a) return;
          if (e.key !== 'Tab') e.preventDefault();
          if (a.abrir) abrir();
          if (a.activa !== undefined) setActiva(a.activa);
          if (a.elegir !== undefined) elegir(a.elegir);
          if (a.cerrar) setAbierta(false);
          if (a.foco) enfocar();
        }}
        onSalir={() => setAbierta(false)}
      />
    </div>
  );
}
