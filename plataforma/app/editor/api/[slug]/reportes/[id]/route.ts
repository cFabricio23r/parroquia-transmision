import { NextResponse } from 'next/server';
import { borrarReporte } from '../../../../../../lib/reportes';
import { clienteServidor } from '../../../../../../lib/supabase/servidor';

// Envoltorio fino: la lógica (y las pruebas) están en lib/reportes.ts.
export async function DELETE(_: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const r = await borrarReporte(await clienteServidor(), slug, id);
  return NextResponse.json(r.cuerpo, { status: r.estado, headers: { 'Cache-Control': 'no-store' } });
}
