import type { ReactNode } from 'react';

/** La columna de 400 px de las pantallas de acceso, sin caja: 20 px entre bloques. */
export function TarjetaAcceso({ children }: { children: ReactNode }) {
  return <div className="pv-tarjeta-acceso">{children}</div>;
}
