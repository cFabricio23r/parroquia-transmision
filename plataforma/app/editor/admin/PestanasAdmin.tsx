'use client';
import { usePathname } from 'next/navigation';
import { Pestanas } from '../../componentes/Pestanas';

/** Pestañas del admin: Parroquias (D1), Coordinadores (D2) y Registro (D3). */
export function PestanasAdmin() {
  const ruta = usePathname();
  return (
    <Pestanas
      etiqueta="Secciones"
      items={[
        { href: '/editor/admin', texto: 'Parroquias', icono: 'church', actual: ruta === '/editor/admin' },
        { href: '/editor/admin/coordinadores', texto: 'Personas', icono: 'users', actual: ruta.startsWith('/editor/admin/coordinadores') },
        { href: '/editor/admin/registro', texto: 'Registro', icono: 'clock', actual: ruta.startsWith('/editor/admin/registro') },
      ]}
    />
  );
}
