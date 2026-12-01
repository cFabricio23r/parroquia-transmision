'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Boton } from '../../../../../componentes/Boton';
import { Caja } from '../../../../../componentes/CajaInfo';
import { Dialogo } from '../../../../../componentes/Dialogo';
import { useEnvio } from '../../../../../componentes/useEnvio';

const FALLO = 'No se pudo borrar. Intenta de nuevo.';

/** «Borrar reporte» con su confirmación; al borrar vuelve a la lista (`volver`, la del mismo mes). */
export function BorrarReporte({ slug, id, volver }: { slug: string; id: string; volver: string }) {
  const router = useRouter();
  const { ocupado, enviar } = useEnvio();
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function borrar() {
    setError(null);
    const r = await enviar(async () => {
      const res = await fetch(`/editor/api/${encodeURIComponent(slug)}/reportes/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) return null;
      const cuerpo = (await res.json().catch(() => null)) as { error?: unknown } | null;
      return typeof cuerpo?.error === 'string' ? cuerpo.error : FALLO;
    });
    if (r.tipo === 'ocupado') return;
    const fallo = r.tipo === 'fallo' ? FALLO : r.valor;
    setError(fallo);
    if (fallo !== null) return;
    router.push(volver);
    router.refresh();
  }

  return (
    <>
      <Boton
        variante="fantasma-peligro"
        onClick={() => {
          setError(null);
          setAbierto(true);
        }}
      >
        Borrar reporte
      </Boton>
      <Dialogo abierto={abierto} titulo="¿Borrar este reporte?" onCerrar={() => setAbierto(false)}>
        <p className="pv-dialogo-texto">Se borra para todos y no se puede recuperar.</p>
        {error !== null && (
          <Caja tono="error" rol="alert">
            {error}
          </Caja>
        )}
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setAbierto(false)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" ocupado={ocupado} onClick={() => void borrar()}>
            Borrar
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
