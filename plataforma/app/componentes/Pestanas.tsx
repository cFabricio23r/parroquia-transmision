import Link from 'next/link';
import { Icono, type NombreIcono } from './Icono';

export interface ItemPestana {
  href: string;
  texto: string;
  icono?: NombreIcono;
  actual?: boolean;
}

/** Pestañas de navegación (admin): enlaces con la actual subrayada en azul. */
export function Pestanas({ etiqueta, items }: { etiqueta?: string; items: ItemPestana[] }) {
  return (
    <nav aria-label={etiqueta ?? 'Secciones'} className="pv-pestanas">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="pv-pestana" aria-current={i.actual ? 'page' : undefined}>
          {i.icono && <Icono nombre={i.icono} />}
          {i.texto}
        </Link>
      ))}
    </nav>
  );
}
