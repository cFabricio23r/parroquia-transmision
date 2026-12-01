import Link from 'next/link';
import { useId, type ReactNode } from 'react';
import { Icono, type NombreIcono } from './Icono';
import { Credito } from './Marcas';
import { PuntoEstado, type Estado } from './PuntoEstado';

export interface ItemMenu {
  href: string;
  texto: string;
  icono?: NombreIcono;
  estado?: Estado;
  actual?: boolean;
  /** Título del grupo al que pertenece. Los ítems seguidos con el mismo grupo van bajo ese título; sin grupo, sueltos. */
  grupo?: string;
}

function Item({ item }: { item: ItemMenu }) {
  return (
    <Link href={item.href} className="pv-menu-item" aria-current={item.actual ? 'page' : undefined}>
      {item.icono && <Icono nombre={item.icono} />}
      <span className="pv-menu-item-texto">{item.texto}</span>
      {/* El punto solo cuando hay algo que atender; el estado se anuncia siempre. */}
      {item.estado && <PuntoEstado estado={item.estado} soloSiFalta />}
    </Link>
  );
}

/** Los ítems en tramos: cada tramo es un grupo con título o una tanda de ítems sueltos. */
function tramos(items: ItemMenu[]): { grupo?: string; items: ItemMenu[] }[] {
  const lista: { grupo?: string; items: ItemMenu[] }[] = [];
  for (const i of items) {
    const ultimo = lista[lista.length - 1];
    if (ultimo && ultimo.grupo === i.grupo) ultimo.items.push(i);
    else lista.push({ grupo: i.grupo, items: [i] });
  }
  return lista;
}

/**
 * Menú lateral del editor (248 px) con el ícono de cada sección y un punto en las que falta algo. Los ítems con `grupo` van
 * agrupados bajo su título (un texto, no un enlace). Al pie, la nota (`pie`) y, con `credito`, debajo
 * el crédito con el isotipo.
 */
export function MenuLateral({ etiqueta, items, pie, credito }: { etiqueta?: string; items: ItemMenu[]; pie?: ReactNode; credito?: boolean }) {
  const base = useId();
  return (
    <nav aria-label={etiqueta ?? 'Secciones del editor'} className="pv-menu">
      {tramos(items).map((t, n) =>
        t.grupo ? (
          <div key={`g${n}`} className="pv-menu-seccion" role="group" aria-labelledby={`${base}-g${n}`}>
            <span className="pv-menu-grupo" id={`${base}-g${n}`}>
              {t.grupo}
            </span>
            {t.items.map((i) => (
              <Item key={i.href} item={i} />
            ))}
          </div>
        ) : (
          t.items.map((i) => <Item key={i.href} item={i} />)
        ),
      )}
      {(pie || credito) && (
        <div className="pv-menu-pie">
          {pie && <span className="pv-menu-nota">{pie}</span>}
          {credito && <Credito tamano="chico" clase="pv-credito" />}
        </div>
      )}
    </nav>
  );
}
