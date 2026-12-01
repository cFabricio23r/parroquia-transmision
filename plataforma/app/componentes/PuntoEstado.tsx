export type Estado = 'listo' | 'revisar' | 'falta' | 'opcional';

export const TEXTO_ESTADO: Record<Estado, string> = {
  // «Sin errores», no «Listo»: una sección sin errores puede tener cambios sin publicar (QA del rediseño).
  listo: 'Sin errores',
  revisar: 'Revisar',
  falta: 'Falta algo',
  opcional: 'Opcional',
};

/** Punto de color de 9 px con su texto para lectores de pantalla (el color solo no basta). */
export function PuntoEstado({ estado, soloSiFalta }: { estado: Estado; soloSiFalta?: boolean }) {
  const texto = TEXTO_ESTADO[estado];
  return (
    <>
      {(!soloSiFalta || estado === 'falta' || estado === 'revisar') && <span className={`pv-punto pv-punto--${estado}`} title={texto} aria-hidden="true" />}
      <span className="pv-solo-lectores">{texto}</span>
    </>
  );
}
