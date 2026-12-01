// Cerrar sesión borra lo que hay en el celular. Antes se intenta subir los reportes que faltan; si no se puede, se avisa.
export interface DepsCierre<R> {
  /** Cuántos reportes faltan subir. */
  cola(): Promise<number>;
  subir(): Promise<unknown>;
  /** Muestra que está subiendo, sobre todo lo demás; devuelve cómo ocultarlo. */
  mostrar(cancelar: () => void): () => void;
  plazoMs: number;
  /** El aviso: true si igual quiere cerrar. */
  avisar(): Promise<boolean>;
  cerrar(): Promise<R>;
  enVivo(): boolean;
}

let corriendo: Promise<unknown> | null = null;

async function faltan(d: DepsCierre<unknown>): Promise<boolean> {
  return d.cola().then(
    (n) => n > 0,
    // No se pudo leer: puede haber.
    () => true,
  );
}

/** false si lo cancelaron. */
async function subirConPlazo(d: DepsCierre<unknown>): Promise<boolean> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const plazo = new Promise<void>((r) => {
    reloj = setTimeout(r, d.plazoMs);
  });
  let sigue = true;
  let ocultar: () => void = () => undefined;
  const cancelado = new Promise<void>((r) => {
    ocultar = d.mostrar(() => {
      sigue = false;
      r();
    });
  });
  await Promise.race([d.subir().catch(() => undefined), plazo, cancelado]);
  clearTimeout(reloj);
  ocultar();
  return sigue;
}

async function correr<R>(d: DepsCierre<R>): Promise<R | Record<string, never>> {
  if (!d.enVivo() && (await faltan(d))) {
    if (!(await subirConPlazo(d))) return {};
    // Si mientras tanto empezó a transmitir, no se le pone nada encima: cerrar lo rechaza.
    if (!d.enVivo() && (await faltan(d)) && !(await d.avisar())) return {};
  }
  return d.cerrar();
}

/** Devuelve lo que devolvió `cerrar`, o `{}` si se quedó. Dos toques seguidos son un solo cierre. */
export function cerrarConReportes<R>(d: DepsCierre<R>): Promise<R | Record<string, never>> {
  corriendo ??= correr(d).finally(() => {
    corriendo = null;
  });
  return corriendo as Promise<R | Record<string, never>>;
}
