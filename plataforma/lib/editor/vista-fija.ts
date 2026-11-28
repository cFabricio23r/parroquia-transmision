// Vista previa fija (mejora 7): cuándo la vista previa se queda a la vista mientras se scrollea el formulario.

/** El aire arriba y abajo, en px: el `padding` de `.pv-editor-main--dos-columnas`, que es donde se queda `.pv-previa--fija`. */
export const MARGEN_VISTA_FIJA = 24;

/** Entra entera con su aire. Si no entra no se fija: quedaría una parte que nunca se ve. */
export const cabeFija = (altoPrevia: number, altoVisible: number): boolean =>
  altoPrevia + 2 * MARGEN_VISTA_FIJA <= altoVisible;

/** A 1100 px o menos el editor es de una columna (estilos/editor-marco.css). */
export const fijaSegunAncho = (anchoVentana: number): boolean => anchoVentana > 1100;
