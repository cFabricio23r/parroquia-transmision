// «Reportes» (tablero W-reportes): las transmisiones de un mes.
import type { Metadata } from 'next';
import { cache } from 'react';
import { listarReportes, topeDeMes } from '../../../../../lib/reportes';
import { enFrase, leerMes, textoMes, type FilaReporte } from '../../../../../lib/reportes-reglas';
import { clienteServidor } from '../../../../../lib/supabase/servidor';
import { ListaReportes } from './ListaReportes';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mes?: string | string[] }>;
}

// Una sola consulta por pedido: la usan generateMetadata y la página.
const tope = cache(async (slug: string) => topeDeMes(await clienteServidor(), slug, leerMes(null, new Date())));

async function mesPedido({ params, searchParams }: Props): Promise<string> {
  return leerMes((await searchParams).mes, new Date(), await tope((await params).slug));
}

export async function generateMetadata(p: Props): Promise<Metadata> {
  return { title: `Reportes de ${enFrase(textoMes(await mesPedido(p)))} · Parroquia en Vivo` };
}

export default async function Pagina(p: Props) {
  const { slug } = await p.params;
  const mes = await mesPedido(p);
  const r = await listarReportes(await clienteServidor(), slug, mes);
  const bien = r.estado === 200;
  return (
    <ListaReportes
      slug={slug}
      mes={mes}
      tope={await tope(slug)}
      filas={bien ? (r.cuerpo as FilaReporte[]) : []}
      error={bien ? null : (r.cuerpo as { error: string }).error}
    />
  );
}
