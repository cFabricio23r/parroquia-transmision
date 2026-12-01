import { hrefSeccion } from '../../../../../../lib/editor/secciones';
import { Boton } from '../../../../../componentes/Boton';
import { Icono } from '../../../../../componentes/Icono';

/** Un id que no existe, de otra parroquia o mal escrito: se ve igual, dentro del marco del editor. */
export function ReporteNoEncontrado({ slug }: { slug: string }) {
  return (
    <div className="pv-no-encontrada">
      <Icono nombre="search" tamano={36} grosor={1.5} />
      <h1 tabIndex={-1}>No encontramos ese reporte</h1>
      <p>El link puede estar mal escrito, o el reporte ya no está: se borró o pasaron 12 meses.</p>
      <Boton href={hrefSeccion(slug, 'reportes')}>
        <Icono nombre="arrowl" />
        Ver los reportes
      </Boton>
    </div>
  );
}
