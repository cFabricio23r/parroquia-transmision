// Mientras carga una sección del editor (rediseño, tanda 3): la silueta del título y de dos grupos.
// Va dentro del marco (`layout.tsx` de este mismo segmento): la barra y el menú siguen a la vista. Next lo
// muestra solo mientras espera la página de la sección; lo que lee el propio `layout.tsx` no pasa por aquí
// (node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md).
const TEXTO_CARGANDO = 'Cargando la sección…';

export default function CargandoSeccion() {
  return (
    <div className="pv-cargando" role="status">
      <span className="pv-solo-lectores">{TEXTO_CARGANDO}</span>
      <span className="pv-cargando-linea pv-cargando-linea--titulo" aria-hidden="true" />
      <span className="pv-cargando-linea" aria-hidden="true" />
      <span className="pv-cargando-bloque" aria-hidden="true" />
      <span className="pv-cargando-bloque pv-cargando-bloque--alto" aria-hidden="true" />
    </div>
  );
}
