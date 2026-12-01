// «Reportes» (tablero W-reportes): las transmisiones de un mes.
import { listarReportes } from '../../../../../lib/reportes';
import { leerMes, type FilaReporte } from '../../../../../lib/reportes-reglas';
import { clienteServidor } from '../../../../../lib/supabase/servidor';
import { ListaReportes } from './ListaReportes';

export const metadata = { title: 'Reportes · Parroquia en Vivo' };
export const dynamic = 'force-dynamic';

export default async function Pagina({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ mes?: string | string[] }> }) {
  const { slug } = await params;
  const ahora = new Date();
  const mes = leerMes((await searchParams).mes, ahora);
  const r = await listarReportes(await clienteServidor(), slug, mes);
  const bien = r.estado === 200;
  return (
    <ListaReportes
      slug={slug}
      mes={mes}
      mesActual={leerMes(null, ahora)}
      filas={bien ? (r.cuerpo as FilaReporte[]) : []}
      error={bien ? null : (r.cuerpo as { error: string }).error}
    />
  );
}
