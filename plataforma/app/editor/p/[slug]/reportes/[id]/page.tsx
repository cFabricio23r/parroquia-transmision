// El detalle de un reporte (tablero W-reporte).
import { hrefSeccion } from '../../../../../../lib/editor/secciones';
import { unReporte } from '../../../../../../lib/reportes';
import type { DetalleReporte as Reporte } from '../../../../../../lib/reportes-reglas';
import { clienteServidor } from '../../../../../../lib/supabase/servidor';
import { Caja } from '../../../../../componentes/CajaInfo';
import { CabezaSeccion } from '../../CabezaSeccion';
import { DetalleReporte } from './DetalleReporte';
import { ReporteNoEncontrado } from './ReporteNoEncontrado';

export const metadata = { title: 'Reporte · Parroquia en Vivo' };
export const dynamic = 'force-dynamic';

export default async function Pagina({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const r = await unReporte(await clienteServidor(), slug, id);
  if (r.estado === 404) return <ReporteNoEncontrado slug={slug} />;
  if (r.estado !== 200) {
    return (
      <>
        <CabezaSeccion migas={[{ texto: 'Reportes', href: hrefSeccion(slug, 'reportes') }, { texto: 'Reporte' }]} titulo="Reporte" />
        <Caja tono="error" rol="alert">
          {(r.cuerpo as { error: string }).error}
        </Caja>
      </>
    );
  }
  return <DetalleReporte slug={slug} reporte={r.cuerpo as Reporte} />;
}
