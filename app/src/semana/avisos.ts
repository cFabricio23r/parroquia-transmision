// Los avisos entre la app y la subida de la semana: hay un cambio por subir, la semana del celular cambió,
// y una transmisión que ya no está en la web.

function crearAviso<A extends unknown[]>() {
  const oyentes = new Set<(...a: A) => void>();
  return {
    /** Devuelve cómo dejar de escuchar. */
    escuchar(cb: (...a: A) => void): () => void {
      oyentes.add(cb);
      return () => {
        oyentes.delete(cb);
      };
    },
    avisar(...a: A): void {
      for (const cb of [...oyentes]) cb(...a);
    },
  };
}

/** (slug) Quedó un cambio por subir. */
export const avisoPendiente = crearAviso<[string]>();
/** (slug) Se subió o se bajó algo: hay que releer la semana. */
export const avisoSemana = crearAviso<[string]>();
/** (slug, clave) La borraron en la web: lo que se cambie ya no tiene dónde guardarse. */
export const avisoBorrada = crearAviso<[string, string]>();
