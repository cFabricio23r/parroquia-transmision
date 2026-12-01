// «Subiendo el reporte…», al cerrar sesión: tapa la pantalla para que no se empiece otra cosa mientras tanto.
import { useSyncExternalStore } from 'react';

import Boton from '../../componentes/Boton';
import Hoja from '../../componentes/Hoja';
import { TEXTOS } from './textos';

let cancelarAhora: (() => void) | null = null;
const oyentes = new Set<() => void>();

function poner(cancelar: (() => void) | null) {
  cancelarAhora = cancelar;
  for (const cb of [...oyentes]) cb();
}

/** La muestra; devuelve cómo ocultarla. */
export function mostrarSubiendo(cancelar: () => void): () => void {
  poner(cancelar);
  return () => {
    if (cancelarAhora === cancelar) poner(null);
  };
}

const suscribir = (cb: () => void) => {
  oyentes.add(cb);
  return () => {
    oyentes.delete(cb);
  };
};

export default function SubiendoReporte() {
  const cancelar = useSyncExternalStore(suscribir, () => cancelarAhora);
  if (!cancelar) return null;
  const t = TEXTOS.reporteSinSubir;
  return <Hoja visible tipo="centro" titulo={t.subiendo} onCerrar={cancelar} sinX pie={<Boton texto={t.cancelar} grande onPress={cancelar} />} />;
}
