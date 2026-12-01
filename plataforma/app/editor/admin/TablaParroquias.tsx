'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { chipParroquia, textoCoordinadores, type FilaParroquia } from '../../../lib/admin-textos';
import type { EstadoHook } from '../../../lib/despliegue';
import type { EstadoFacebook } from '../../../lib/facebook/asignaciones';
import { celdaFacebook } from '../../../lib/facebook/columna';
import { Boton } from '../../componentes/Boton';
import { CabezaSeccion } from '../../componentes/CabezaSeccion';
import { Chip } from '../../componentes/Chip';
import { Dialogo } from '../../componentes/Dialogo';
import { EmblemaParroquia } from '../../componentes/EmblemaParroquia';
import { Icono } from '../../componentes/Icono';
import { Interruptor } from '../../componentes/Interruptor';
import { Tabla } from '../../componentes/Tabla';
import { useEnvio } from '../../componentes/useEnvio';
import { cambiarVisibilidad, desactivar, reactivar } from './acciones';
import { DialogoNuevaParroquia, MENSAJE_SIN_CONEXION } from './DialogoNuevaParroquia';
import { MenuFila } from './MenuFila';

const COLUMNAS = [
  { titulo: 'Parroquia', ancho: 'minmax(0, 1fr)' },
  { titulo: 'Link', ancho: '126px' },
  { titulo: 'Estado', ancho: '146px' },
  { titulo: 'Personas', ancho: '72px', derecha: true },
  { titulo: 'Facebook', ancho: '206px' },
  { titulo: 'En la app', ancho: '86px' },
  { titulo: '', ancho: '76px' },
];

/** Decisión 5 del plan 5: si el aviso a Vercel falla se dice en el anuncio, sin error rojo. */
function anuncioHook(hook: EstadoHook | undefined, desactivada: boolean): string | null {
  if (hook !== 'fallo') return null;
  return `${desactivada ? 'Quedó desactivada' : 'Quedó reactivada'}, pero no se pudo pedir el despliegue: las pantallas siguen hasta el próximo despliegue.`;
}

function FacebookDe({ estado }: { estado: EstadoFacebook | undefined }) {
  const c = celdaFacebook(estado);
  return (
    <span className="pv-admin-fb">
      <Chip tono={c.tono}>{c.texto}</Chip>
      {c.detalle && <span className="pv-admin-fb-sub">{c.detalle}</span>}
    </span>
  );
}

/** D1 · la cabeza, la tabla de parroquias, sus diálogos y los anuncios. */
/** `facebook` es null si no se pudo leer (la celda lo dice); una parroquia sin conexión no figura. */
export function TablaParroquias({ filas, facebook = {} }: { filas: FilaParroquia[]; facebook?: Record<string, EstadoFacebook> | null }) {
  const router = useRouter();
  const [nuevaAbierta, setNuevaAbierta] = useState(false);
  const [aDesactivar, setADesactivar] = useState<FilaParroquia | null>(null);
  const [anuncio, setAnuncio] = useState<ReactNode>(null);
  const [error, setError] = useState<string | null>(null);
  // Ronda 2: al desactivar o reactivar, el botón que se usó desaparece (la fila cambia y se mueve).
  // El foco va al botón nuevo de esa fila en cuanto la tabla refrescada lo trae, en vez de caer al <body>.
  const [enfocar, setEnfocar] = useState<string | null>(null);
  const { ocupado, enviar } = useEnvio();

  useEffect(() => {
    if (!enfocar) return;
    const boton = [...document.querySelectorAll<HTMLElement>('main [aria-label]')].find((e) => e.getAttribute('aria-label') === enfocar);
    if (!boton) return;
    boton.focus();
    setEnfocar(null);
  }, [enfocar, filas]);

  async function cambiar(f: FilaParroquia, apagar: boolean) {
    setError(null);
    setAnuncio(null);
    const r = await enviar(() => (apagar ? desactivar(f.id) : reactivar(f.id)));
    if (r.tipo === 'ocupado') return;
    setADesactivar(null);
    if (r.tipo === 'fallo') return setError(MENSAJE_SIN_CONEXION);
    if (r.valor.error) return setError(r.valor.error);
    setAnuncio(
      anuncioHook(r.valor.hook, apagar) ??
        (apagar ? `${f.nombre} quedó desactivada.` : `${f.nombre} está activa otra vez. Vuelve a salir en OBS después del próximo despliegue.`),
    );
    setEnfocar(`${apagar ? 'Reactivar' : 'Más acciones de'} ${f.nombre}`);
    router.refresh();
  }

  /** «Visible en la app» (etapa 3a, Decisión 14): sin diálogo; el anuncio dice cómo quedó. */
  async function cambiarVisible(f: FilaParroquia, visible: boolean) {
    setError(null);
    setAnuncio(null);
    const r = await enviar(() => cambiarVisibilidad(f.id, visible));
    if (r.tipo === 'ocupado') return;
    if (r.tipo === 'fallo') return setError(MENSAJE_SIN_CONEXION);
    if (r.valor.error) return setError(r.valor.error);
    setAnuncio(visible ? `${f.nombre} ya sale en la app.` : `${f.nombre} ya no sale en la app.`);
    router.refresh();
  }

  return (
    <>
      <CabezaSeccion
        titulo="Parroquias de la vicaría"
        texto="Cada parroquia tiene su link, sus personas y su propia publicación."
        acciones={
          <Boton onClick={() => setNuevaAbierta(true)}>
            <Icono nombre="plus" tamano={16} />
            Nueva parroquia
          </Boton>
        }
      />
      <p role="status" className="pv-admin-anuncio">
        {anuncio}
      </p>
      {error && (
        <p role="alert" className="pv-alerta pv-admin-alerta">
          {error}
        </p>
      )}
      <Tabla
        etiqueta="Parroquias de la vicaría"
        columnas={COLUMNAS}
        filas={filas.map((f) => {
          const chip = chipParroquia(f.estado);
          const apagada = f.estado.clave === 'desactivada';
          return {
            clave: f.id,
            celdas: [
              <span key="n" className="pv-admin-parroquia">
                <span className="pv-admin-emblema" aria-hidden="true">
                  <EmblemaParroquia logo={f.logo} tamano={24} />
                </span>
                <span className={apagada ? 'pv-admin-nombre pv-admin-nombre--apagada' : 'pv-admin-nombre'}>
                  <b>{f.nombre}</b>
                  {f.lugar && <span className="pv-admin-sub">{f.lugar}</span>}
                </span>
              </span>,
              <span key="s" className="pv-mono pv-admin-slug">
                /{f.slug}
              </span>,
              <Chip key="e" tono={chip.tono}>
                {chip.texto}
              </Chip>,
              // Cuántas son; quiénes (o «invitación enviada»), al pasar el puntero y para el lector de pantalla.
              <span key="c" title={textoCoordinadores(f)}>
                {f.coordinadores.length}
                {textoCoordinadores(f) !== '—' && <span className="pv-solo-lectores">: {textoCoordinadores(f)}</span>}
              </span>,
              facebook === null ? (
                <span key="f" className="pv-admin-fb-sub">
                  No se pudo leer
                </span>
              ) : (
                <FacebookDe key="f" estado={facebook[f.id]} />
              ),
              <Interruptor
                key="v"
                etiqueta={`Visible en la app: ${f.nombre}`}
                activo={f.visible}
                deshabilitado={ocupado}
                onCambiar={(v) => cambiarVisible(f, v)}
              />,
              <span key="a" className="pv-admin-acciones">
                {apagada ? (
                  <Boton variante="fantasma" compacto aria-label={`Reactivar ${f.nombre}`} ocupado={ocupado} onClick={() => cambiar(f, false)}>
                    Reactivar
                  </Boton>
                ) : (
                  <>
                    <Boton variante="fantasma" compacto href={`/editor/p/${f.slug}`} aria-label={`Ver ${f.nombre}`}>
                      Ver
                    </Boton>
                    <MenuFila
                      etiqueta={`Más acciones de ${f.nombre}`}
                      acciones={[{ texto: 'Desactivar', etiqueta: `Desactivar ${f.nombre}`, onClick: () => setADesactivar(f) }]}
                    />
                  </>
                )}
              </span>,
            ],
          };
        })}
      />
      {filas.length === 0 && <p className="pv-admin-nota">Todavía no hay parroquias.</p>}
      <DialogoNuevaParroquia
        abierto={nuevaAbierta}
        onCerrar={() => setNuevaAbierta(false)}
        alCrear={(nombre, slug) => {
          setError(null);
          setAnuncio(
            <>
              Creaste {nombre}. Ahora puedes invitar a quien la va a configurar.
              <Link href={`/editor/admin/coordinadores?parroquia=${encodeURIComponent(slug)}`}>Invitar persona</Link>
            </>,
          );
          router.refresh();
        }}
      />
      <Dialogo abierto={aDesactivar !== null} titulo="Desactivar parroquia" onCerrar={() => setADesactivar(null)}>
        <p className="pv-dialogo-texto">
          ¿Desactivar «{aDesactivar?.nombre}»? Desactivar no borra nada: el link deja de funcionar y sus coordinadores pierden el acceso. Se
          puede reactivar.
        </p>
        <div className="pv-dialogo-acciones">
          <Boton variante="secundario" onClick={() => setADesactivar(null)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" ocupado={ocupado} onClick={() => aDesactivar && cambiar(aDesactivar, true)}>
            Sí, desactivar
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
