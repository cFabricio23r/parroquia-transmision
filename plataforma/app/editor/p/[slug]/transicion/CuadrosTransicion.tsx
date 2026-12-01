'use client';
// «Cómo pasa, cuadro por cuadro» (tablero W-transicion): tres cuadros de la transición real con el borrador, sobre la
// escena que sale y la que entra. La página de la transición está en un iframe oculto que se deja quieto.
import { useEffect, useMemo, useRef } from 'react';
import { transicionDeBorrador, type DuracionTransicion } from '../../../../../lib/editor/transicion';
import { mensajeVistaPrevia } from '../../../../../lib/vista-previa';
import { MiniaturaPantalla } from '../pantallas/MiniaturaPantalla';
import { useBorrador } from '../ProveedorBorrador';
import { CamaraRotulo } from '../rotulos/CamaraRotulo';
import { useEnvioAlMarco } from '../useEnvioAlMarco';

const PASOS = [
  { parte: 0.15, texto: 'sale la Cámara' },
  { parte: 0.5, texto: 'el logo cubre todo' },
  { parte: 0.85, texto: 'entra Avisos' },
] as const;

/** «0,3 s»: el segundo de cada cuadro según lo que dura la transición. */
export const cuadrosDeTransicion = (duracion: DuracionTransicion) =>
  PASOS.map(({ parte, texto }) => {
    const segundo = Math.round(parte * duracion * 100) / 100;
    return { segundo, rotulo: `${String(segundo).replace('.', ',')} s`, texto };
  });

type Ventana = Window & { transicion?: { cuadro(t: number): unknown; datos?: unknown; duracion?: number | null } };

export function CuadrosTransicion() {
  const { datos, borrador, urls } = useBorrador();
  const { version, duracion } = transicionDeBorrador(borrador);
  const cuadros = useMemo(() => cuadrosDeTransicion(duracion), [duracion]);
  const marco = useRef<HTMLIFrameElement | null>(null);
  const lienzos = useRef<(HTMLCanvasElement | null)[]>([]);
  const src = `/${datos.slug}/transicion.html?version=${version}&vista-previa=1`;
  const alCargar = useEnvioAlMarco(marco, mensajeVistaPrevia(borrador, urls, null), src);

  // La página no avisa cuando termina de cargar un borrador: se mira si cambió lo que dibuja.
  useEffect(() => {
    let dibujado: unknown = null;
    const reloj = setInterval(() => {
      const w = marco.current?.contentWindow as Ventana | null | undefined;
      const t = w?.transicion;
      const lienzo = w?.document.getElementById('lienzo') as HTMLCanvasElement | null | undefined;
      if (!t?.datos || !lienzo || t.datos === dibujado || t.duracion !== duracion) return;
      dibujado = t.datos;
      cuadros.forEach(({ segundo }, i) => {
        const c = lienzos.current[i];
        const g = c?.getContext('2d');
        if (!c || !g) return;
        t.cuadro(segundo);
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(lienzo, 0, 0, c.width, c.height);
      });
    }, 400);
    return () => clearInterval(reloj);
  }, [cuadros, duracion, version]);

  return (
    <div className="pv-cuadros">
      <h2 className="pv-rotulito">Cómo pasa, cuadro por cuadro</h2>
      <ol className="pv-cuadros-lista">
        {cuadros.map((c, i) => (
          <li key={c.texto} className="pv-cuadro">
            <span className="pv-cuadro-pantalla" aria-hidden="true">
              {i === 0 && <CamaraRotulo rotulo="ninguno" />}
              {i === 2 && <MiniaturaPantalla vista="avisos" />}
              <canvas ref={(el) => void (lienzos.current[i] = el)} width={480} height={270} />
            </span>
            <span className="pv-campo-ayuda">
              <b>{c.rotulo}</b> · {c.texto}
            </span>
          </li>
        ))}
      </ol>
      <iframe key={version} ref={marco} className="pv-cuadros-marco" src={src} title="Cuadros de la transición" tabIndex={-1} aria-hidden="true" onLoad={alCargar} />
    </div>
  );
}
