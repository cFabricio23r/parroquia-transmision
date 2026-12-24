'use client';
// «App y transmisión» (etapa 3c, Decisiones 6, 8 y 9; tablero W-app-transmision). Fuera del borrador: guarda al tocar Guardar, por las rutas de app/editor/api/[slug]/app/.
// La clave: el navegador la manda una vez y nunca la vuelve a recibir (solo `guardadaEn`); el campo se
// vacía al guardar y `recordarFormulario` recibe `valor: null`, nunca el texto.
// Sin type="password" (2026-11-23): con uno en la pantalla, Chrome la trataba como login y llenaba el servidor
// con el correo y la clave con la contraseña guardados; autocomplete="off" no vale en campos de login (MDN).
// La clave es texto tapado con `pv-campo-oculto` (-webkit-text-security).
// La tarjeta «Facebook de la parroquia» (Tarea 6 del plan de Facebook en vivo) va arriba de todo, con los
// artboards C1, C4 y D1; con `?error=no-invitada` la pantalla es D2. Solo recibe nombres, nunca tokens ni page_id.
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  type CalidadApp,
  type CampoApp,
  type EstadoAppTransmision,
  type EstiloFinalApp,
  type FacebookApp,
} from '../../../../../lib/app-transmision-reglas';
import { fechaCompleta, formatearDiaMes } from '../../../../../lib/fecha';
import { Boton, clasesBoton } from '../../../../componentes/Boton';
import { Caja, CajaInfo } from '../../../../componentes/CajaInfo';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { Chip } from '../../../../componentes/Chip';
import { Dialogo } from '../../../../componentes/Dialogo';
import { Grupo } from '../../../../componentes/Grupo';
import { Icono } from '../../../../componentes/Icono';
import { Segmentado } from '../../../../componentes/Segmentado';
import { useEnvio } from '../../../../componentes/useEnvio';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';
import { TarjetaDescarga } from './TarjetaDescarga';

export const TEXTO_APP = 'Lo que usa la app Parroquia en Vivo al transmitir. Se guarda al tocar Guardar; no hace falta publicar.';
export const MENSAJE_GUARDADO_APP = 'Guardado. Los celulares lo bajan la próxima vez que abren la app con internet.';
export const MENSAJE_SIN_LEER_APP = 'No se pudieron leer los ajustes de la app. Recarga la página.';
const MENSAJE_SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo';
const CLAVE_FORMULARIO = 'app';

export const TEXTO_FB_SIN_CONECTAR =
  'Conecta la cuenta de Facebook que administra las páginas de la parroquia. Después eliges en qué página sale la misa y en cuáles más se muestra.';
export const NOTA_FB_INVITAR =
  'Antes, Comunicaciones Parroquia Ciudad Arce tiene que invitar la cuenta de Facebook de la parroquia. Se pide una sola vez.';
export const TEXTO_FB_RECONECTAR =
  'Facebook ya no acepta el acceso guardado. Pasa si se cambió la contraseña de la cuenta o se quitó el permiso. Las páginas elegidas se mantienen.';
export const AVISO_FB_RECONECTAR =
  'Facebook se desconectó. La app transmite con la clave de transmisión de respaldo hasta que vuelvas a conectar.';
export const MENSAJE_FB_SIN_LEER = 'No se pudo leer el estado de Facebook. Recarga la página.';
export const MENSAJE_FB_ERROR = 'No se pudo conectar con Facebook. Intenta de nuevo';
export const TITULO_FB_NO_INVITADA = 'Esta cuenta de Facebook todavía no puede conectarse';
const NOTA_RESPALDO_SIN_CONECTAR = 'Mientras no conectes Facebook, la app transmite con esta clave de transmisión, como hoy.';
const NOTA_RESPALDO_RECONECTAR = 'Mientras tanto, la app transmite con esta clave de transmisión a la página principal.';
const notaRespaldoConectado = (principal: string | null) =>
  `Se usa solo si Facebook no responde al iniciar. Tiene que ser la clave de transmisión de la página principal${principal ? `, ${principal}` : ''}.`;

type Cuerpo = { error?: string; errores?: Partial<Record<CampoApp, string>>; guardadaEn?: string } & Record<string, unknown>;

async function pedir(url: string, metodo: 'PUT' | 'DELETE', cuerpo?: unknown): Promise<{ estado: number; cuerpo: Cuerpo }> {
  const r = await fetch(url, {
    method: metodo,
    headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  let c: Cuerpo = {};
  try {
    c = (await r.json()) as Cuerpo;
  } catch {
    // sin cuerpo
  }
  return { estado: r.status, cuerpo: c };
}


const FB_VACIO: FacebookApp = { estado: 'sin-conectar', cuenta: null, conectadoPor: null, conectadoEn: null, principal: null, extras: [] };

function ChipEstadoFacebook({ estado }: { estado: FacebookApp['estado'] }) {
  if (estado === 'conectado') return <Chip tono="verde">Conectado</Chip>;
  if (estado === 'reconectar') return <Chip tono="ambar">Hay que volver a conectar</Chip>;
  return <Chip tono="gris">Sin conectar</Chip>;
}

/** «Conectado por Ana el 26 de noviembre.», sin inventar lo que no se sabe. */
function textoConexion(f: FacebookApp): string | undefined {
  if (f.estado !== 'conectado') return undefined;
  const por = f.conectadoPor ? ` por ${f.conectadoPor}` : '';
  const cuando = f.conectadoEn ? ` el ${formatearDiaMes(f.conectadoEn)}` : '';
  return `Conectado${por}${cuando}.`;
}

/** El círculo de Facebook con su azul: es su marca y no sigue el modo. */
function IconoPagina() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className="apt-pagina-icono">
      <circle cx="20" cy="20" r="20" fill="#1877F2" />
      <g transform="translate(10 10) scale(.8333)" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z" />
      </g>
    </svg>
  );
}

export function SeccionAppTransmision({
  inicial,
  errorFacebook = null,
}: {
  inicial: EstadoAppTransmision | null;
  /** `?error=` de la vuelta de Facebook: «no-invitada» (D2) o «1» (otra falla). */
  errorFacebook?: string | null;
}) {
  const { datos, recordarFormulario } = useBorrador();
  const base = `/editor/api/${encodeURIComponent(datos.slug)}/app`;
  const seccion = `/editor/p/${encodeURIComponent(datos.slug)}/app-y-transmision`;
  const rutaConectar = `${seccion}/facebook/conectar`;
  const [facebook, setFacebook] = useState<FacebookApp | null>(inicial?.facebook ?? null);
  const [desconectando, setDesconectando] = useState(false);
  const [errorFb, setErrorFb] = useState<string | null>(null);
  const enfocarConectar = useRef(false);
  const envioFb = useEnvio();

  const [guardados, setGuardados] = useState({
    servidor: inicial?.ajustes?.servidor ?? '',
    calidadDefecto: (inicial?.ajustes?.calidadDefecto ?? '720p') as CalidadApp,
    estiloFinal: (inicial?.ajustes?.estiloFinal ?? 'azul') as EstiloFinalApp,
  });
  const [servidor, setServidor] = useState(guardados.servidor);
  const [calidad, setCalidad] = useState<CalidadApp>(guardados.calidadDefecto);
  const [estilo, setEstilo] = useState<EstiloFinalApp>(guardados.estiloFinal);
  const [errores, setErrores] = useState<Partial<Record<CampoApp, string>>>({});
  const [estadoAjustes, setEstadoAjustes] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const [guardadaEn, setGuardadaEn] = useState<string | null>(inicial?.clave?.guardadaEn ?? null);
  const [reemplazando, setReemplazando] = useState(false);
  const [clave, setClave] = useState('');
  const [errorClave, setErrorClave] = useState<string | undefined>();
  const [errorGeneralClave, setErrorGeneralClave] = useState<string | null>(null);
  const [quitando, setQuitando] = useState(false);
  const enfocarReemplazar = useRef(false);

  const envioAjustes = useEnvio();
  const envioClave = useEnvio();

  // Clave de YouTube: mismo comportamiento que la de respaldo, con su propio estado y envío.
  const [guardadaEnYoutube, setGuardadaEnYoutube] = useState<string | null>(inicial?.youtube?.guardadaEn ?? null);
  const [reemplazandoYoutube, setReemplazandoYoutube] = useState(false);
  const [claveYoutube, setClaveYoutube] = useState('');
  const [errorClaveYoutube, setErrorClaveYoutube] = useState<string | undefined>();
  const [errorGeneralYoutube, setErrorGeneralYoutube] = useState<string | null>(null);
  const [quitandoYoutube, setQuitandoYoutube] = useState(false);
  const enfocarReemplazarYoutube = useRef(false);
  const envioYoutube = useEnvio();

  const sucio =
    servidor.trim() !== guardados.servidor || calidad !== guardados.calidadDefecto || estilo !== guardados.estiloFinal || clave !== '' || claveYoutube !== '';
  useEffect(() => {
    recordarFormulario(CLAVE_FORMULARIO, sucio ? { valor: null, sucio: true } : undefined);
    // recordarFormulario hace siempre lo mismo, pero cambia de identidad en cada render del proveedor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sucio]);
  // Al salir de la sección no queda nada que recuperar (valor: null): se olvida.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => recordarFormulario(CLAVE_FORMULARIO, undefined), []);

  useEffect(() => {
    if (enfocarReemplazar.current && guardadaEn && !reemplazando) {
      enfocarReemplazar.current = false;
      document.getElementById('app-reemplazar')?.focus();
    }
  }, [guardadaEn, reemplazando]);

  useEffect(() => {
    if (enfocarReemplazarYoutube.current && guardadaEnYoutube && !reemplazandoYoutube) {
      enfocarReemplazarYoutube.current = false;
      document.getElementById('app-youtube-reemplazar')?.focus();
    }
  }, [guardadaEnYoutube, reemplazandoYoutube]);

  useEffect(() => {
    if (enfocarConectar.current && facebook?.estado === 'sin-conectar') {
      enfocarConectar.current = false;
      document.getElementById('fb-conectar')?.focus();
    }
  }, [facebook]);

  if (errorFacebook === 'no-invitada') {
    return (
      <>
        <CabezaSeccion migas={[{ texto: 'App y transmisión', href: seccion }, { texto: 'Facebook' }]} titulo={TITULO_FB_NO_INVITADA} />
        <div className="apt-angosta" role="alert">
          <Caja tono="aviso">
            Pide a Comunicaciones Parroquia Ciudad Arce que invite la cuenta de Facebook de la parroquia. Cuando la cuenta acepte la invitación en Facebook,
            vuelve a intentarlo.
          </Caja>
        </div>
        <div className="apt-acciones">
          {/* <a> y no <Link>: es una ruta que redirige a Facebook y no se debe precargar. */}
          <a href={rutaConectar} className={clasesBoton()}>
            Intentar de nuevo
          </a>
          <a href={seccion} className={clasesBoton('fantasma')}>
            Volver
          </a>
        </div>
        <CajaInfo icono="phone">Mientras tanto, la app sigue transmitiendo con la clave de transmisión de la parroquia.</CajaInfo>
      </>
    );
  }

  if (!inicial) {
    return (
      <>
        <CabezaSeccion titulo="App y transmisión" texto={TEXTO_APP} />
        <Caja tono="error" rol="alert">
          {MENSAJE_SIN_LEER_APP}
        </Caja>
      </>
    );
  }

  async function guardarAjustes() {
    setEstadoAjustes(null);
    const r = await envioAjustes.enviar(() => pedir(base, 'PUT', { servidor, calidadDefecto: calidad, estiloFinal: estilo }));
    if (r.tipo === 'ocupado') return;
    if (r.tipo === 'fallo') return setEstadoAjustes({ tipo: 'error', texto: MENSAJE_SIN_CONEXION });
    const { estado, cuerpo } = r.valor;
    if (estado === 200) {
      const s = typeof cuerpo.servidor === 'string' ? cuerpo.servidor : '';
      setGuardados({ servidor: s, calidadDefecto: calidad, estiloFinal: estilo });
      setServidor(s);
      setErrores({});
      setEstadoAjustes({ tipo: 'ok', texto: MENSAJE_GUARDADO_APP });
    } else {
      setErrores(cuerpo.errores ?? {});
      setEstadoAjustes({ tipo: 'error', texto: cuerpo.error ?? MENSAJE_SIN_CONEXION });
    }
  }

  async function guardarLaClave() {
    setErrorGeneralClave(null);
    const r = await envioClave.enviar(() => pedir(`${base}/clave`, 'PUT', { clave }));
    if (r.tipo === 'ocupado') return;
    if (r.tipo === 'fallo') return setErrorGeneralClave(MENSAJE_SIN_CONEXION);
    const { estado, cuerpo } = r.valor;
    if (estado === 200 && typeof cuerpo.guardadaEn === 'string') {
      setClave('');
      setErrorClave(undefined);
      setReemplazando(false);
      enfocarReemplazar.current = true;
      setGuardadaEn(cuerpo.guardadaEn);
    } else if (estado === 422) {
      setErrorClave(cuerpo.error);
    } else {
      setErrorGeneralClave(cuerpo.error ?? MENSAJE_SIN_CONEXION);
    }
  }

  async function quitarLaClave() {
    setErrorGeneralClave(null);
    const r = await envioClave.enviar(() => pedir(`${base}/clave`, 'DELETE'));
    if (r.tipo === 'ocupado') return;
    setQuitando(false);
    if (r.tipo === 'fallo') return setErrorGeneralClave(MENSAJE_SIN_CONEXION);
    if (r.valor.estado === 200) {
      setGuardadaEn(null);
      setReemplazando(false);
      setClave('');
    } else setErrorGeneralClave(r.valor.cuerpo.error ?? MENSAJE_SIN_CONEXION);
  }

  async function guardarLaClaveYoutube() {
    setErrorGeneralYoutube(null);
    const r = await envioYoutube.enviar(() => pedir(`${base}/youtube`, 'PUT', { clave: claveYoutube }));
    if (r.tipo === 'ocupado') return;
    if (r.tipo === 'fallo') return setErrorGeneralYoutube(MENSAJE_SIN_CONEXION);
    const { estado, cuerpo } = r.valor;
    if (estado === 200 && typeof cuerpo.guardadaEn === 'string') {
      setClaveYoutube('');
      setErrorClaveYoutube(undefined);
      setReemplazandoYoutube(false);
      enfocarReemplazarYoutube.current = true;
      setGuardadaEnYoutube(cuerpo.guardadaEn);
    } else if (estado === 422) {
      setErrorClaveYoutube(cuerpo.error);
    } else {
      setErrorGeneralYoutube(cuerpo.error ?? MENSAJE_SIN_CONEXION);
    }
  }

  async function quitarLaClaveYoutube() {
    setErrorGeneralYoutube(null);
    const r = await envioYoutube.enviar(() => pedir(`${base}/youtube`, 'DELETE'));
    if (r.tipo === 'ocupado') return;
    setQuitandoYoutube(false);
    if (r.tipo === 'fallo') return setErrorGeneralYoutube(MENSAJE_SIN_CONEXION);
    if (r.valor.estado === 200) {
      setGuardadaEnYoutube(null);
      setReemplazandoYoutube(false);
      setClaveYoutube('');
    } else setErrorGeneralYoutube(r.valor.cuerpo.error ?? MENSAJE_SIN_CONEXION);
  }

  async function desconectarFacebook() {
    setErrorFb(null);
    const r = await envioFb.enviar(() => pedir(`${base}/facebook/conexion`, 'DELETE'));
    if (r.tipo === 'ocupado') return;
    setDesconectando(false);
    if (r.tipo === 'fallo') return setErrorFb(MENSAJE_SIN_CONEXION);
    if (r.valor.estado === 200) {
      enfocarConectar.current = true;
      setFacebook(FB_VACIO);
    } else setErrorFb(r.valor.cuerpo.error ?? MENSAJE_SIN_CONEXION);
  }

  const conCampo = !guardadaEn || reemplazando;
  const conCampoYoutube = !guardadaEnYoutube || reemplazandoYoutube;
  const estadoFb = facebook?.estado ?? null;
  const textoRespaldo = !facebook
    ? undefined
    : facebook.estado === 'conectado'
      ? notaRespaldoConectado(facebook.principal)
      : facebook.estado === 'reconectar'
        ? NOTA_RESPALDO_RECONECTAR
        : NOTA_RESPALDO_SIN_CONECTAR;

  return (
    <>
      {estadoFb === 'reconectar' && (
        <Caja tono="aviso" rol="alert">
          {AVISO_FB_RECONECTAR}
        </Caja>
      )}
      <CabezaSeccion titulo="App y transmisión" texto={TEXTO_APP} />
      <TarjetaDescarga />
      <div className="apt-columnas">
        <div className="apt-izquierda">
          <Grupo
            id="apt-facebook"
            titulo="Facebook de la parroquia"
            texto={facebook ? textoConexion(facebook) : undefined}
            accion={estadoFb ? <ChipEstadoFacebook estado={estadoFb} /> : undefined}
          >
            {errorFacebook === '1' && (
              <Caja tono="error" rol="alert">
                {MENSAJE_FB_ERROR}
              </Caja>
            )}
            {!facebook && (
              <Caja tono="error" rol="alert">
                {MENSAJE_FB_SIN_LEER}
              </Caja>
            )}
            {facebook?.estado === 'sin-conectar' && (
              <>
                <p className="apt-texto">{TEXTO_FB_SIN_CONECTAR}</p>
                <div className="apt-acciones">
                  {/* <a> y no <Link>: es una ruta que redirige a Facebook y no se debe precargar. */}
                  <a id="fb-conectar" href={rutaConectar} className={clasesBoton()}>
                    <Icono nombre="facebook" tamano={18} />
                    Conectar con Facebook
                  </a>
                </div>
                <CajaInfo>{NOTA_FB_INVITAR}</CajaInfo>
              </>
            )}
            {facebook?.estado === 'conectado' && (
              <>
                <div className="apt-pagina">
                  <IconoPagina />
                  <div className="apt-pagina-textos">
                    <span className="apt-rotulo">Sale en</span>
                    <span className="apt-pagina-principal">{facebook.principal ?? 'Todavía no elegiste dónde sale la misa.'}</span>
                    <span className="apt-ayuda">Con la cuenta {facebook.cuenta}</span>
                  </div>
                </div>
                {facebook.extras.map((e) => (
                  <Fragment key={e.nombre}>
                    <hr className="apt-linea" />
                    <div className="apt-pagina">
                      <span className="apt-pagina-icono">
                        <Icono nombre="facebook" tamano={18} />
                      </span>
                      <div className="apt-pagina-textos">
                        <span className="apt-pagina-nombre">{e.nombre}</span>
                        <span className="apt-ayuda">También se puede mostrar aquí</span>
                      </div>
                      {e.porDefecto && <Chip tono="verde">Marcada por defecto</Chip>}
                    </div>
                  </Fragment>
                ))}
                <hr className="apt-linea" />
                <div className="apt-acciones">
                  <Boton variante="fantasma-peligro" className="apt-a-la-izquierda" onClick={() => setDesconectando(true)}>
                    Desconectar
                  </Boton>
                  <a href={rutaConectar} className={clasesBoton('fantasma')}>
                    Volver a conectar
                  </a>
                  <Boton variante="secundario" href={`${seccion}/facebook`}>
                    Cambiar páginas
                    <Icono nombre="arrowr" />
                  </Boton>
                </div>
              </>
            )}
            {facebook?.estado === 'reconectar' && (
              <>
                <p className="apt-texto">{TEXTO_FB_RECONECTAR}</p>
                <div className="apt-acciones">
                  <a href={rutaConectar} className={clasesBoton()}>
                    Volver a conectar
                  </a>
                </div>
              </>
            )}
            {errorFb && (
              <Caja tono="error" rol="alert">
                {errorFb}
              </Caja>
            )}
          </Grupo>

          <Grupo id="apt-video" titulo="Video y pantalla final">
            <div className="apt-par">
              <Segmentado<CalidadApp>
                etiqueta="Calidad por defecto"
                opciones={[
                  { valor: '720p', texto: '720p · recomendada' },
                  { valor: '1080p', texto: '1080p' },
                ]}
                valor={calidad}
                onCambiar={setCalidad}
                nota="720p aguanta mejor una señal débil."
              />
              <Segmentado<EstiloFinalApp>
                etiqueta="Pantalla final"
                opciones={[
                  { valor: 'claro', texto: 'Claro' },
                  { valor: 'azul', texto: 'Azul' },
                ]}
                valor={estilo}
                onCambiar={setEstilo}
                nota="Lo que queda al terminar."
              />
            </div>
            <CajaInfo>Cada celular puede cambiar la calidad y elige su micrófono.</CajaInfo>
          </Grupo>
        </div>

        <div className="apt-derecha">
          <Grupo id="apt-clave" titulo="Clave de transmisión de respaldo" texto={textoRespaldo}>
            <CampoTexto
              id="app-servidor"
              etiqueta="Servidor"
              placeholder="rtmps://…"
              ayuda="Lo muestra Facebook y empieza con rtmps://. Hace falta junto con la clave."
              error={errores.servidor}
              value={servidor}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => {
                setServidor(e.target.value);
                if (errores.servidor) setErrores((x) => ({ ...x, servidor: undefined }));
              }}
            />
            {conCampo ? (
              <>
                <CampoTexto
                  id="app-clave"
                  etiqueta="Clave"
                  icono="lock"
                  type="text"
                  className="pv-campo-oculto"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  ayuda="Cópiala de Facebook › Herramientas de video en vivo, con la clave persistente activada: sin eso puede servir para una sola transmisión. Se pega una vez y no se vuelve a mostrar."
                  error={errorClave}
                  value={clave}
                  onChange={(e) => {
                    setClave(e.target.value);
                    setErrorClave(undefined);
                  }}
                />
                <div className="apt-acciones apt-acciones--fin">
                  {reemplazando && (
                    <Boton
                      variante="fantasma"
                      onClick={() => {
                        setReemplazando(false);
                        setClave('');
                        setErrorClave(undefined);
                        enfocarReemplazar.current = true;
                      }}
                    >
                      Cancelar
                    </Boton>
                  )}
                  <Boton ocupado={envioClave.ocupado} onClick={guardarLaClave}>
                    {reemplazando ? 'Guardar clave nueva' : 'Guardar clave'}
                  </Boton>
                </div>
              </>
            ) : (
              <>
                <div className="pv-campo">
                  <span className="pv-campo-etiqueta">Clave</span>
                  {/* Puntos fijos: la clave nunca vuelve al navegador. */}
                  <div className="apt-clave-guardada">
                    <Icono nombre="lock" />
                    <span aria-hidden="true">••••••••••••</span>
                    <Boton id="app-reemplazar" variante="fantasma" compacto onClick={() => setReemplazando(true)}>
                      Reemplazar
                    </Boton>
                  </div>
                  <span className="pv-campo-ayuda">Clave guardada el {fechaCompleta(guardadaEn as string)}</span>
                </div>
                <div className="apt-acciones">
                  <Boton variante="fantasma-peligro" onClick={() => setQuitando(true)}>
                    Quitar
                  </Boton>
                </div>
              </>
            )}
            {guardadaEn && !guardados.servidor && (
              <Caja tono="aviso" rol="status">
                Falta el servidor: con la clave sola, la app puede no dejar iniciar la transmisión. Copia el que muestra Facebook junto a la clave y toca
                Guardar.
              </Caja>
            )}
            {errorGeneralClave && (
              <Caja tono="error" rol="alert">
                {errorGeneralClave}
              </Caja>
            )}
          </Grupo>
          <Grupo
            id="apt-youtube"
            titulo="Clave de YouTube"
            texto="La clave de transmisión de YouTube Studio. Usa una clave reutilizable, con inicio y fin automáticos. El título y la privacidad se eligen en YouTube Studio."
          >
            {conCampoYoutube ? (
              <>
                <CampoTexto
                  id="app-youtube-clave"
                  etiqueta="Clave"
                  icono="lock"
                  type="text"
                  className="pv-campo-oculto"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  ayuda="Cópiala de YouTube Studio › Transmitir en vivo. Se pega una vez y no se vuelve a mostrar."
                  error={errorClaveYoutube}
                  value={claveYoutube}
                  onChange={(e) => {
                    setClaveYoutube(e.target.value);
                    setErrorClaveYoutube(undefined);
                  }}
                />
                <div className="apt-acciones apt-acciones--fin">
                  {reemplazandoYoutube && (
                    <Boton
                      variante="fantasma"
                      onClick={() => {
                        setReemplazandoYoutube(false);
                        setClaveYoutube('');
                        setErrorClaveYoutube(undefined);
                        enfocarReemplazarYoutube.current = true;
                      }}
                    >
                      Cancelar
                    </Boton>
                  )}
                  <Boton ocupado={envioYoutube.ocupado} onClick={guardarLaClaveYoutube}>
                    {reemplazandoYoutube ? 'Guardar clave nueva' : 'Guardar clave'}
                  </Boton>
                </div>
              </>
            ) : (
              <>
                <div className="pv-campo">
                  <span className="pv-campo-etiqueta">Clave</span>
                  {/* Puntos fijos: la clave nunca vuelve al navegador. */}
                  <div className="apt-clave-guardada">
                    <Icono nombre="lock" />
                    <span aria-hidden="true">••••••••••••</span>
                    <Boton id="app-youtube-reemplazar" variante="fantasma" compacto onClick={() => setReemplazandoYoutube(true)}>
                      Reemplazar
                    </Boton>
                  </div>
                  <span className="pv-campo-ayuda">Clave guardada el {fechaCompleta(guardadaEnYoutube as string)}</span>
                </div>
                <div className="apt-acciones">
                  <Boton variante="fantasma-peligro" onClick={() => setQuitandoYoutube(true)}>
                    Quitar
                  </Boton>
                </div>
              </>
            )}
            {errorGeneralYoutube && (
              <Caja tono="error" rol="alert">
                {errorGeneralYoutube}
              </Caja>
            )}
          </Grupo>
          <CajaInfo icono="phone">Estos ajustes llegan a la app al abrirla.</CajaInfo>
        </div>
      </div>

      {estadoAjustes?.tipo === 'error' && (
        <Caja tono="error" rol="alert">
          {estadoAjustes.texto}
        </Caja>
      )}
      <div className="apt-guardar">
        {estadoAjustes?.tipo === 'ok' && (
          <span role="status" className="apt-guardado">
            {estadoAjustes.texto}
          </span>
        )}
        <Boton ocupado={envioAjustes.ocupado} onClick={guardarAjustes}>
          Guardar
        </Boton>
      </div>

      <Dialogo abierto={desconectando} titulo="¿Desconectar Facebook?" onCerrar={() => setDesconectando(false)}>
        <p className="pv-dialogo-texto">
          La app transmite con la clave de transmisión de respaldo hasta que vuelvas a conectar. Las páginas elegidas se mantienen.
        </p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setDesconectando(false)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" ocupado={envioFb.ocupado} onClick={desconectarFacebook}>
            Desconectar Facebook
          </Boton>
        </div>
      </Dialogo>

      <Dialogo abierto={quitando} titulo="¿Quitar la clave?" onCerrar={() => setQuitando(false)}>
        <p className="pv-dialogo-texto">Los celulares que la usan la van a pedir la próxima vez que abran la app con internet.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setQuitando(false)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" ocupado={envioClave.ocupado} onClick={quitarLaClave}>
            Quitar la clave
          </Boton>
        </div>
      </Dialogo>

      <Dialogo abierto={quitandoYoutube} titulo="¿Quitar la clave de YouTube?" onCerrar={() => setQuitandoYoutube(false)}>
        <p className="pv-dialogo-texto">La app deja de transmitir a YouTube hasta que guardes una clave nueva.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setQuitandoYoutube(false)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" ocupado={envioYoutube.ocupado} onClick={quitarLaClaveYoutube}>
            Quitar la clave
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
