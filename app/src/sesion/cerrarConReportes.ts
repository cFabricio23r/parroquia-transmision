// Cerrar sesión borra lo que hay en el celular. Antes se intenta subir los reportes que faltan; si no se puede, se avisa.
export interface DepsCierre<R> {
  /** Cuántos reportes faltan subir. */
  cola(): Promise<number>;
  subir(): Promise<unknown>;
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
    () => false,
  );
}

async function subirConPlazo(d: DepsCierre<unknown>): Promise<void> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const plazo = new Promise<void>((r) => {
    reloj = setTimeout(r, d.plazoMs);
  });
  await Promise.race([d.subir().catch(() => undefined), plazo]);
  clearTimeout(reloj);
}

async function correr<R>(d: DepsCierre<R>): Promise<R | Record<string, never>> {
  if (!d.enVivo() && (await faltan(d))) {
    await subirConPlazo(d);
    if ((await faltan(d)) && !(await d.avisar())) return {};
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
