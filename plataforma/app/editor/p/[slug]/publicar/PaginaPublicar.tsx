'use client';
// F12 · Publicar (W-publicar): «Revisión», «Qué cambia», el botón, los links para OBS y las versiones
// publicadas con «Volver a esta». Usa solo lo que está en el navegador: la
// lógica del servidor vive en lib/publicar.ts (no se importa aquí). Decisiones 20 a 25 del plan 5.
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LINKS_OBS_PUBLICAR,
  MENSAJE_DESACTIVADA_PUBLICAR,
  MENSAJE_SIN_CAMBIOS,
  mensajeSinGuardar,
  nadaQuePublicar,
  NOTA_VERSIONES,
  revisarParaPublicar,
  textoBloqueo,
  type ItemRevision,
} from '../../../../../lib/editor/revision';
import { hrefSeccion, seccion } from '../../../../../lib/editor/secciones';
import { avisoDeHook, estadoDeLlegada } from '../../../../../lib/llegada';
import { Boton } from '../../../../componentes/Boton';
import { Caja } from '../../../../componentes/CajaInfo';
import { Chip } from '../../../../componentes/Chip';
import { Dialogo } from '../../../../componentes/Dialogo';
import { Grupo } from '../../../../componentes/Grupo';
import { Icono, type NombreIcono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { LinksObs } from '../LinksObs';
import { useBorrador } from '../ProveedorBorrador';

type Cuerpo = { numero?: number; hook?: string; errores?: string[]; error?: string };

const MENSAJE_SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo';
const TEXTO_PUNTO: Record<ItemRevision['tono'], string> = { rojo: 'Bloquea', ambar: 'Aviso', verde: 'Listo' };
const NADA_QUE_CORREGIR: ItemRevision = { titulo: 'No hay nada que corregir.', detalle: 'Puedes publicar.', seccion: 'resumen', enlace: null, tono: 'verde' };
const ICONO_TONO: Record<ItemRevision['tono'], NombreIcono> = { rojo: 'alert', ambar: 'alert', verde: 'check' };

const enMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Las frases de una sección, sin repetir su nombre (ya está en la fila): «Identidad: lugar» → «Lugar». */
export function detalleCambio(nombre: string, frases: string[]): string {
  return frases.map((f) => enMayuscula(f.startsWith(`${nombre}: `) ? f.slice(nombre.length + 2) : f)).join(' · ');
}

/**
 * Lo que dice la línea de estado sobre las pantallas (Decisión 22), sin repetir «Publicaste…»: la
 * parte de `estadoDeLlegada` que va después del «;», o nada si ya llegó.
 */
function llegada(enPantallas: number | null, ultima: number, comprobada: boolean): string | null {
  // Tras «Comprobar de nuevo» sí se dice que llegó: el botón desaparece y el foco viene a esta línea.
  if (enPantallas !== null && enPantallas >= ultima) return comprobada ? `Ya está en las pantallas (versión ${enPantallas}).` : null;
  const t = estadoDeLlegada(enPantallas, ultima);
  const resto = t.includes('; ') ? t.slice(t.indexOf('; ') + 2) : t;
  return `${resto.charAt(0).toUpperCase()}${resto.slice(1)}.`;
}

function FilaRevision({ item, slug }: { item: ItemRevision; slug: string }) {
  return (
    <li className="pv-publicar-revision-fila">
      <span className={`pv-publicar-punto pv-publicar-punto--${item.tono}`}>
        <Icono nombre={ICONO_TONO[item.tono]} tamano={18} grosor={item.tono === 'verde' ? 2.5 : 2} />
        <span className="pv-solo-lectores">{TEXTO_PUNTO[item.tono]}</span>
      </span>
      <span className="pv-publicar-revision-texto">
        <b>{item.titulo}</b>
        {item.detalle && <span className="pv-publicar-revision-detalle"> {item.detalle}</span>}
      </span>
      {item.enlace && (
        <Boton variante="fantasma" compacto href={hrefSeccion(slug, item.seccion)}>
          {item.enlace}
        </Boton>
      )}
    </li>
  );
}

export function PaginaPublicar() {
  const { datos, guardado, formularios, estados, cambios } = useBorrador();
  const router = useRouter();
  const slug = datos.slug;
  const versiones = datos.versiones;
  const ultima = versiones.length ? Math.max(...versiones.map((v) => v.numero)) : null;

  // undefined: todavía comprobando; null: las pantallas no respondieron o dieron 404.
  const [enPantallas, setEnPantallas] = useState<number | null | undefined>(undefined);
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);
  const [publicada, setPublicada] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string>();
  const [error, setError] = useState<{ texto: string; lista: string[] } | null>(null);
  const [restaurar, setRestaurar] = useState<number | null>(null);
  const alerta = useRef<HTMLDivElement>(null);
  // «Comprobar de nuevo» (revisión fix2): mientras comprueba, el botón sigue ahí (ocupado); si al terminar
  // la versión llegó, el botón se va y el foco pasa a la línea de estado en vez de caer al <body>.
  const [comprobando, setComprobando] = useState(false);
  const [comprobada, setComprobada] = useState(false);
  const lineaEstadoRef = useRef<HTMLParagraphElement>(null);
  const enfocarEstado = useRef(false);

  const comprobar = useCallback(async () => {
    setEnPantallas(undefined);
    try {
      const r = await fetch(`/${slug}/config.json`, { cache: 'no-store' });
      if (!r.ok) return setEnPantallas(null);
      const cuerpo = (await r.json()) as { version?: unknown };
      setEnPantallas(Number.isInteger(cuerpo.version) ? (cuerpo.version as number) : null);
    } catch {
      setEnPantallas(null);
    }
  }, [slug]);
  // Al abrir la página y cada vez que cambia la última versión (después de publicar o restaurar).
  useEffect(() => {
    setComprobada(false);
    void comprobar();
  }, [comprobar, ultima]);
  async function comprobarDeNuevo() {
    if (comprobando) return;
    setComprobando(true);
    await comprobar();
    setComprobando(false);
    setComprobada(true);
    enfocarEstado.current = true;
  }
  useEffect(() => {
    if (error) alerta.current?.focus();
  }, [error]);

  const revision = revisarParaPublicar(estados, guardado.errores);
  const formularioSucio = Object.values(formularios).some((f) => f.sucio);
  const sinGuardar = guardado.estado !== 'guardado' || formularioSucio;
  const k = revision.errores.length;
  // Sin cambios y con la última versión ya en las pantallas no hay nada que publicar (si no llegó, se deja reintentar).
  const sinNada = nadaQuePublicar({
    hayPublicada: !!datos.publicada,
    cambios: cambios.reduce((n, c) => n + c.frases.length, 0),
    ultima,
    enPantallas,
  });
  // Prioridad (Decisión 21): desactivada, después sin guardar, después errores; al final, que no haya nada nuevo.
  const bloqueo = datos.desactivada
    ? MENSAJE_DESACTIVADA_PUBLICAR
    : sinGuardar
      ? mensajeSinGuardar(guardado.estado, formularioSucio)
      : k > 0
        ? textoBloqueo(k)
        : sinNada
          ? MENSAJE_SIN_CAMBIOS
          : null;

  async function enviar(ruta: 'publicar' | 'restaurar', cuerpo?: object) {
    // aria-disabled no frena el clic: lo frena esto (y el botón no pierde el foco).
    if (enCurso.current) return;
    if (ruta === 'publicar' && bloqueo) return;
    if (ruta === 'restaurar' && datos.desactivada) return;
    enCurso.current = true;
    setOcupado(true);
    setError(null);
    setAviso(undefined);
    try {
      const r = await fetch(`/editor/api/${slug}/${ruta}`, {
        method: 'POST',
        headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
      const d = (await r.json().catch(() => ({}))) as Cuerpo;
      if (r.ok) {
        setPublicada(typeof d.numero === 'number' ? d.numero : null);
        setAviso(avisoDeHook(d.hook, process.env.NODE_ENV));
        router.refresh();
      } else if (d.errores?.length) {
        setError({
          texto: ruta === 'publicar' ? 'No se puede publicar todavía.' : 'No se puede volver a esa versión todavía.',
          lista: d.errores,
        });
      } else {
        setError({ texto: d.error ?? 'No se pudo completar. Intenta de nuevo', lista: [] });
      }
    } catch {
      setError({ texto: MENSAJE_SIN_CONEXION, lista: [] });
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  const noLlego = ultima !== null && enPantallas !== undefined && (enPantallas === null || enPantallas < ultima);
  const textoLlegada = ultima !== null && enPantallas !== undefined ? llegada(enPantallas, ultima, comprobada) : null;
  const lineaEstado = [publicada !== null ? `Publicaste la versión ${publicada}.` : null, textoLlegada, aviso ?? null].filter(Boolean).join(' ');
  const mostrarComprobar = noLlego || comprobando;
  useEffect(() => {
    if (!enfocarEstado.current || comprobando) return;
    enfocarEstado.current = false;
    // Si el botón sigue (todavía no llegó), el foco se queda en él; si se fue, a la línea de estado.
    if (!mostrarComprobar && document.activeElement === document.body) lineaEstadoRef.current?.focus();
  });

  return (
    <>
      <CabezaSeccion id="pv-publicar-titulo" titulo="Publicar" texto="Revisa lo que cambia y publícalo. OBS y la app lo toman en uno o dos minutos." />
      <div className="pv-publicar">
        <section className="pv-publicar-izquierda" aria-labelledby="pv-publicar-titulo">
          <Grupo id="pv-publicar-antes" titulo="Revisión">
            <ul className="pv-publicar-revision">
              {revision.errores.length === 0 && <FilaRevision item={NADA_QUE_CORREGIR} slug={slug} />}
              {revision.errores.map((it, i) => (
                <FilaRevision key={`e${i}`} item={it} slug={slug} />
              ))}
              {revision.avisos.map((it, i) => (
                <FilaRevision key={`a${i}`} item={it} slug={slug} />
              ))}
            </ul>
          </Grupo>

          <Grupo
            id="pv-publicar-cambia"
            titulo={datos.publicada ? `Qué cambia respecto a la versión ${datos.publicada.numero}` : 'Qué se publica'}
            texto={
              !datos.publicada
                ? 'Es la primera versión: se publica todo lo que configuraste.'
                : cambios.length === 0
                  ? `No hay cambios respecto a la versión ${datos.publicada.numero}.`
                  : cambios.length === 1
                    ? '1 cambio en 1 sección.'
                    : `${cambios.length} cambios en ${cambios.length} secciones.`
            }
          >
            {datos.publicada && cambios.length > 0 && (
              <ul className="pv-filas pv-publicar-cambios">
                {cambios.map((c) => {
                  const s = seccion(c.seccion);
                  return (
                    <li key={c.seccion} className="pv-fila">
                      <Icono nombre={s.icono} clase="pv-publicar-cambio-icono" />
                      <span className="pv-fila-textos">
                        <span className="pv-fila-titulo">{s.texto}</span>
                        <span className="pv-publicar-cambio-texto">{detalleCambio(s.texto, c.frases)}</span>
                      </span>
                      <Boton variante="fantasma" compacto href={hrefSeccion(slug, c.seccion)} aria-label={`Ver ${s.texto}`}>
                        Ver
                      </Boton>
                    </li>
                  );
                })}
              </ul>
            )}
          </Grupo>

          {error && (
            <div ref={alerta} role="alert" tabIndex={-1} className="pv-publicar-error">
              <Caja tono="error">
                <p>{error.texto}</p>
                {error.lista.length > 0 && (
                  <ul>
                    {error.lista.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </Caja>
            </div>
          )}

          <section className="pv-grupo pv-publicar-tarjeta" aria-labelledby="pv-publicar-ahora">
            <div className="pv-publicar-boton">
              <div className="pv-publicar-boton-textos">
                <h2 id="pv-publicar-ahora" className="pv-grupo-titulo">
                  Publicar la versión {datos.siguienteVersion}
                </h2>
                {bloqueo ? (
                  <span id="pv-publicar-bloqueo" className="pv-publicar-bloqueo">
                    {bloqueo}
                  </span>
                ) : (
                  <span className="pv-publicar-ayuda">Las transmisiones en curso cambian al pasar de escena.</span>
                )}
              </div>
              <Boton
                grande
                ocupado={ocupado}
                aria-disabled={ocupado || !!bloqueo}
                aria-describedby={bloqueo ? 'pv-publicar-bloqueo' : undefined}
                onClick={() => void enviar('publicar')}
              >
                <Icono nombre="upload" tamano={18} />
                {ocupado ? 'Publicando…' : `Publicar versión ${datos.siguienteVersion}`}
              </Boton>
            </div>
            {/* La línea de estado va pegada al botón: es lo que dice qué pasó al publicar. */}
            <div className="pv-publicar-estado-fila">
              <p ref={lineaEstadoRef} role="status" tabIndex={-1} className="pv-publicar-estado">
                {lineaEstado}
              </p>
              {mostrarComprobar && (
                <Boton variante="secundario" compacto ocupado={comprobando} onClick={() => void comprobarDeNuevo()}>
                  Comprobar de nuevo
                </Boton>
              )}
            </div>
          </section>
        </section>

        <div className="pv-publicar-derecha">
          <Grupo id="pv-publicar-versiones" titulo="Versiones publicadas" texto={versiones.length > 0 ? 'Puedes volver a una anterior si algo salió mal.' : undefined}>
            {versiones.length === 0 ? (
              <p className="pv-publicar-nada">Todavía no has publicado ninguna versión.</p>
            ) : (
              <>
                <ul className="pv-filas pv-publicar-versiones">
                  {versiones.map((v) => (
                    <li key={v.numero} className="pv-fila pv-publicar-version">
                      <b>v{v.numero}</b>
                      <span className="pv-fila-textos pv-publicar-version-texto">
                        <span className="pv-publicar-version-fecha">{enMayuscula(v.fecha)}</span>
                        <span className="pv-fila-texto">
                          {v.quien}
                          {v.origen !== null && ` · copia de la v${v.origen}`}
                        </span>
                      </span>
                      {enPantallas === v.numero ? (
                        <Chip tono="verde">En uso</Chip>
                      ) : (
                        <Boton
                          variante="fantasma"
                          compacto
                          className="pv-publicar-volver"
                          aria-label={`Volver a la versión ${v.numero}`}
                          aria-disabled={ocupado || datos.desactivada || undefined}
                          onClick={() => {
                            if (enCurso.current || datos.desactivada) return;
                            setRestaurar(v.numero);
                          }}
                        >
                          Volver a esta
                        </Boton>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="pv-publicar-nota">{NOTA_VERSIONES}</p>
              </>
            )}
          </Grupo>
          <LinksObs slug={slug} links={LINKS_OBS_PUBLICAR} titulo="Links para OBS" idTitulo="pv-publicar-links" className="pv-publicar-links" conRuta={false} />
        </div>
      </div>

      <Dialogo abierto={restaurar !== null} titulo={`Volver a la versión ${restaurar ?? ''}`} onCerrar={() => setRestaurar(null)}>
        <p className="pv-dialogo-texto">Se publica de nuevo la versión {restaurar} como versión nueva. Tu borrador no cambia.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="secundario" onClick={() => setRestaurar(null)}>
            Cancelar
          </Boton>
          <Boton
            ocupado={ocupado}
            onClick={() => {
              const n = restaurar;
              setRestaurar(null);
              if (n !== null) void enviar('restaurar', { numero: n });
            }}
          >
            Sí, volver a esta
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
