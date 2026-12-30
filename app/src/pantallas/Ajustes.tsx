// Ajustes (P-ajustes): tres columnas con el celular acostado, una con el celular parado o con letra muy
// grande. «Probar conexión» muestra el tipo de red, no Mbps; el nivel del micrófono no se mide.
// La clave nunca se registra en consola ni se muestra en claro.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Network from 'expo-network';
import * as Sharing from 'expo-sharing';

import { ultimoRegistro } from '../../modules/transmisor';
import { Calidad, Microfono, EstadoCarga, puedeGuardar, limpiarClave, validar } from '../ajustes/ajustes';
import { ajustesParroquia } from '../ajustes/ajustesParroquia';
import type { Apariencia } from '../ajustes/apariencia';
import {
  AjustesEfectivos,
  CampoAjuste,
  CampoCelular,
  DURACIONES_TRANSICION,
  TEXTOS_AJUSTES,
  textoOrigen,
  type DuracionTransicion,
  type TipoTransicion,
  type Transicion,
} from '../ajustes/origen';
import Boton from '../componentes/Boton';
import EnlacePrivacidad from '../componentes/EnlacePrivacidad';
import Icono, { type NombreIcono } from '../componentes/Icono';
import { Credito } from '../componentes/Marca';
import Segmentado from '../componentes/Segmentado';
import { crearEstilos, useApariencia, useTema } from '../componentes/temaApp';
import { F } from '../componentes/tema';
import type { Cuenta, ParroquiaApp } from '../sesion/tipos';
import { confirmarCerrarSesion } from './acceso/Aviso';

/** La sección Cuenta. */
export interface DatosCuenta {
  cuenta: Cuenta | null;
  parroquia: ParroquiaApp;
  /** Hay más de una parroquia asignada. */
  puedeCambiar: boolean;
  /** «Pantallas guardadas hoy, 18:42» o «Sin pantallas guardadas: se usan las de la app.». */
  textoCopia: string;
  enVivo: boolean;
  onCambiarParroquia(): void;
  onCerrarSesion(): void;
}

interface Props {
  /** La parroquia elegida: sus ajustes bajados y los cambiados en este celular (plan 3c). */
  slug: string;
  onVolver: () => void;
  /** La parroquia tiene imagen del patrono (si no se sabe, true: la página cae al isotipo sola). */
  conPatrono?: boolean;
  /** Se guardó otra transición: la capa la usa desde el próximo cambio de escena. */
  onTransicion?: (t: Transicion | null) => void;
  /** «Ver cómo se ve»; sin ella (cámara sin preparar) el botón queda apagado. */
  onVerTransicion?: () => void;
  cuenta?: DatosCuenta;
}

interface Red {
  texto: string;
  nivel: 'bien' | 'aviso' | 'peligro';
}

function textoRed(estado: Network.NetworkState): Red {
  if (estado.isConnected === false || estado.type === Network.NetworkStateType.NONE) {
    return { texto: 'Sin internet', nivel: 'peligro' };
  }
  if (estado.isInternetReachable === false) {
    return { texto: 'Conectado, pero sin salida a internet', nivel: 'aviso' };
  }
  if (estado.type === Network.NetworkStateType.WIFI) return { texto: 'Wi-Fi', nivel: 'bien' };
  if (estado.type === Network.NetworkStateType.CELLULAR) return { texto: 'Datos móviles', nivel: 'bien' };
  return { texto: 'Conectado a internet', nivel: 'bien' };
}

/** Las iniciales del nombre, hasta dos: «Carlos Ruiz» → «CR». */
export function iniciales(nombre: string): string {
  const p = nombre.trim().split(/\s+/).filter(Boolean);
  const primera = (x: string | undefined) => (x ? Array.from(x)[0].toUpperCase() : '');
  return primera(p[0]) + (p.length > 1 ? primera(p[p.length - 1]) : '');
}

/** Si lo guardado alcanza para salir al aire. */
export function estadoDestino(e: AjustesEfectivos): { texto: string; listo: boolean } {
  const r = validar(e.ajustes);
  if (r.ok) return { texto: 'Listo', listo: true };
  if (r.campo === 'servidor') return { texto: 'Revisa el servidor', listo: false };
  return { texto: limpiarClave(e.ajustes.clave) === '' ? 'Falta la clave' : 'Revisa la clave', listo: false };
}

const CALIDADES: readonly { valor: Calidad; texto: string }[] = [
  { valor: '720p', texto: '720p' },
  { valor: '1080p', texto: '1080p' },
];
const MICROFONOS: readonly { valor: Microfono; texto: string; icono?: NombreIcono }[] = [
  { valor: 'celular', texto: 'Del celular', icono: 'phone' },
  { valor: 'externo', texto: 'Externo USB-C', icono: 'mic' },
];
const APARIENCIAS: readonly { valor: Apariencia; texto: string; icono?: NombreIcono }[] = [
  { valor: 'oscuro', texto: 'Oscuro', icono: 'moon' },
  { valor: 'claro', texto: 'Claro', icono: 'sun' },
  { valor: 'sistema', texto: 'Sistema' },
];
const TRANSICIONES: readonly { valor: TipoTransicion | 'parroquia'; texto: string }[] = [
  { valor: 'parroquia', texto: 'La de la parroquia' },
  { valor: 'isotipo', texto: 'Isotipo' },
  { valor: 'patrono', texto: 'Patrono' },
  { valor: 'fundido', texto: 'Fundido' },
  { valor: 'corte', texto: 'Corte' },
];
const DURACIONES = DURACIONES_TRANSICION.map((d) => ({ valor: String(d) as `${DuracionTransicion}`, texto: `${d} s` }));
const NOMBRE_CAMPO: Record<CampoCelular, string> = { servidor: 'Servidor', clave: 'Clave', calidad: 'Calidad' };

/** Sin íconos cuando no caben junto al texto. */
function opciones<T extends { icono?: NombreIcono }>(lista: readonly T[], conIconos: boolean): readonly T[] {
  return conIconos ? lista : lista.map((o) => ({ ...o, icono: undefined }));
}

function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  const e = usarEstilos();
  return (
    <View style={e.tarjeta}>
      <Text style={e.ceja} accessibilityRole="header">
        {titulo}
      </Text>
      {children}
    </View>
  );
}

/** La transición entre escenas (spec del ensayo y la transición): se guarda en este celular, por parroquia. */
function SeccionTransicion(p: {
  valor: Transicion | null;
  conPatrono: boolean;
  editable: boolean;
  onCambiar(t: Transicion | null): void;
  onVer?: () => void;
}) {
  const e = usarEstilos();
  const elegida = p.valor?.tipo ?? 'parroquia';
  const conDuracion = p.valor !== null && p.valor.tipo !== 'corte';
  return (
    <Tarjeta titulo="TRANSICIÓN ENTRE ESCENAS">
      <View style={e.opciones} accessibilityRole="radiogroup" accessibilityLabel="Transición entre escenas">
        {TRANSICIONES.map((o) => {
          const on = o.valor === elegida;
          const apagada = !p.editable || (o.valor === 'patrono' && !p.conPatrono && !on);
          return (
            <Pressable
              key={o.valor}
              accessibilityRole="radio"
              accessibilityLabel={o.texto}
              accessibilityState={{ checked: on, selected: on, disabled: apagada }}
              disabled={apagada}
              onPress={() => p.onCambiar(o.valor === 'parroquia' ? null : { tipo: o.valor, duracion: p.valor?.duracion ?? 2 })}
              style={[e.opcion, o.valor === 'parroquia' && e.opcionEntera, on && e.opcionElegida, apagada && e.opcionApagada]}
            >
              {on ? <Icono nombre="check" color={e.opcionTextoElegido.color} tamano={14} grosor={3} /> : null}
              <Text style={[e.opcionTexto, on && e.opcionTextoElegido]}>{o.texto}</Text>
            </Pressable>
          );
        })}
      </View>
      {p.conPatrono ? null : <Text style={e.ayuda}>La parroquia no tiene imagen del patrono.</Text>}
      {conDuracion && p.valor ? (
        <>
          <Text style={e.etiqueta}>Duración</Text>
          <Segmentado
            etiqueta="Duración de la transición"
            opciones={DURACIONES}
            valor={String(p.valor.duracion) as `${DuracionTransicion}`}
            desactivado={!p.editable}
            onCambiar={(v) => p.valor && p.onCambiar({ ...p.valor, duracion: Number(v) as DuracionTransicion })}
          />
        </>
      ) : null}
      <Boton
        icono="play"
        texto="Ver cómo se ve"
        ayuda="Vuelve a Preparar y cambia la escena de la vista previa. No sale al aire."
        desactivado={!p.onVer}
        onPress={() => p.onVer?.()}
      />
      <Text style={e.ayuda}>
        {p.onVer ? 'La prueba es en la vista previa; no sale al aire.' : 'Para verla, la cámara tiene que estar lista en Preparar.'}
      </Text>
      <Text style={e.ayuda}>{p.valor ? 'Solo en este celular' : 'Viene de la parroquia'}</Text>
    </Tarjeta>
  );
}

function SeccionCuenta({ d }: { d: DatosCuenta }) {
  const e = usarEstilos();
  const nombre = d.cuenta?.nombre?.trim() || d.cuenta?.correo || '';
  const rol = d.cuenta?.esAdmin ? 'Admin de vicaría' : 'Coordinador';
  const linea = d.cuenta ? `${d.cuenta.correo} · ${rol}` : rol;
  return (
    <Tarjeta titulo="CUENTA">
      {nombre ? (
        <View style={e.fila}>
          <View style={e.avatar} importantForAccessibility="no-hide-descendants">
            <Text style={e.avatarTexto} maxFontSizeMultiplier={1.3}>
              {iniciales(nombre)}
            </Text>
          </View>
          <View style={e.crece}>
            <Text style={e.fuerte}>{nombre}</Text>
            <Text style={e.ayuda}>{linea}</Text>
          </View>
        </View>
      ) : null}
      <View style={[e.fila, e.conLinea]}>
        <View style={e.crece}>
          <Text style={e.ceja}>TRANSMITES DESDE</Text>
          <Text style={e.valor}>{d.parroquia.nombre}</Text>
          <Text style={e.ayuda}>{d.textoCopia}</Text>
        </View>
        {d.puedeCambiar && !d.enVivo ? (
          <Boton variante="fantasma" texto="Cambiar" etiqueta="Cambiar la parroquia" onPress={d.onCambiarParroquia} />
        ) : null}
      </View>
      <Boton
        variante="peligro"
        icono="logout"
        texto="Cerrar sesión"
        desactivado={d.enVivo}
        onPress={() => confirmarCerrarSesion(d.onCerrarSesion)}
      />
      <Text style={e.ayuda}>No se puede durante una transmisión. La clave de Facebook se queda en el celular.</Text>
      <EnlacePrivacidad desactivado={d.enVivo} />
    </Tarjeta>
  );
}

/** La línea del origen de un ajuste y, si corresponde, «Volver a la de la parroquia». */
function LineaOrigen(props: { e: AjustesEfectivos; campo: CampoAjuste; onVolver?: () => void }) {
  const e = usarEstilos();
  const deParroquia = props.campo === 'estiloFinal' || props.campo === 'microfono' ? false : props.e.deParroquia[props.campo];
  const o = textoOrigen(props.campo, props.e.origen[props.campo], deParroquia);
  const campo = props.campo as CampoCelular;
  return (
    <View>
      <Text style={e.ayuda}>{o.texto}</Text>
      {o.volver && props.onVolver ? (
        <Boton
          variante="fantasma"
          icono="refresh"
          texto={TEXTOS_AJUSTES.volver}
          etiqueta={TEXTOS_AJUSTES.volver + ': ' + NOMBRE_CAMPO[campo]}
          onPress={props.onVolver}
          estilo={e.volverParroquia}
        />
      ) : null}
    </View>
  );
}

function TextoError({ texto }: { texto: string }) {
  const t = useTema();
  const e = usarEstilos();
  return (
    <View style={e.red} accessibilityLiveRegion="polite">
      <Icono nombre="alert" color={t.peligro} tamano={14} />
      <Text style={[e.error, e.encoge]}>{texto}</Text>
    </View>
  );
}

export default function Ajustes({ slug, onVolver, conPatrono = true, onTransicion, onVerTransicion, cuenta }: Props) {
  const t = useTema();
  const st = usarEstilos();
  const { apariencia, fijarApariencia } = useApariencia();
  // Tres columnas solo si caben: parado o con letra muy grande van una debajo de la otra.
  const { width, height, fontScale } = useWindowDimensions();
  const columnas = width > height && width / fontScale >= 700;
  const conIconos = !columnas || fontScale <= 1.05;
  const [e, setE] = useState<AjustesEfectivos | null>(null);
  // Lo que se ve en los campos mientras se escribe. La clave de la parroquia nunca entra aquí.
  const [textoServidor, setTextoServidor] = useState('');
  const [textoClave, setTextoClave] = useState('');
  const [error, setError] = useState<{ campo: 'servidor' | 'clave'; mensaje: string } | null>(null);
  const [red, setRed] = useState<Red | null>(null);
  const [probando, setProbando] = useState(false);
  const [carga, setCarga] = useState<EstadoCarga>('cargando');
  const [fallaGuardar, setFallaGuardar] = useState(false);
  const [intento, setIntento] = useState(0);
  const [compartiendo, setCompartiendo] = useState(false);
  const [avisoRegistro, setAvisoRegistro] = useState<string | null>(null);
  // Los cambios van en fila, así uno viejo nunca pisa a uno nuevo.
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const vivo = useRef(true);
  useEffect(
    () => () => {
      vivo.current = false;
    },
    [],
  );

  function mostrar(x: AjustesEfectivos) {
    setE(x);
    setTextoServidor(x.ajustes.servidor);
    setTextoClave(x.origen.clave === 'celular' ? x.ajustes.clave : '');
  }

  useEffect(() => {
    let vigente = true;
    setCarga('cargando');
    ajustesParroquia.leerEfectivos(slug).then(
      (x) => {
        if (!vigente) return;
        mostrar(x);
        setCarga('listo');
      },
      () => {
        if (vigente) setCarga('error');
      },
    );
    return () => {
      vigente = false;
    };
  }, [intento, slug]);

  const editable = puedeGuardar(carga);

  // Nunca se guarda antes de que la lectura inicial termine bien; el error no incluye datos.
  function aplicar(op: () => Promise<AjustesEfectivos>, alTerminar?: (x: AjustesEfectivos) => void) {
    if (!puedeGuardar(carga)) return;
    const p = cola.current.then(op).then(
      (x) => {
        if (vivo.current) {
          setFallaGuardar(false);
          setE(x);
        }
        // Aunque ya se haya salido de Ajustes: lo guardado tiene que aplicarse.
        alTerminar?.(x);
      },
      () => {
        if (vivo.current) setFallaGuardar(true);
      },
    );
    cola.current = p;
  }

  function revisar(x: AjustesEfectivos) {
    const r = validar(x.ajustes);
    if (r.ok || (r.campo === 'clave' && x.origen.clave === 'parroquia')) setError(null);
    else setError({ campo: r.campo, mensaje: r.mensaje });
  }

  function cambiarTexto(campo: 'servidor' | 'clave', texto: string) {
    if (campo === 'servidor') setTextoServidor(texto);
    else setTextoClave(texto);
    setError(null);
    aplicar(() => ajustesParroquia.cambiarEnCelular(slug, campo, texto));
  }

  function volver(campo: CampoCelular) {
    setError(null);
    aplicar(() => ajustesParroquia.volver(slug, campo), mostrar);
  }

  async function pegar() {
    if (!editable) return;
    const texto = limpiarClave(await Clipboard.getStringAsync());
    setTextoClave(texto);
    aplicar(() => ajustesParroquia.cambiarEnCelular(slug, 'clave', texto), revisar);
  }

  // Registro de rendimiento (Tarea 9): abre la hoja de compartir de Android con el más nuevo.
  // El archivo solo tiene números, la conexión y la escena: nunca la clave ni el servidor.
  async function compartirRegistro() {
    setCompartiendo(true);
    setAvisoRegistro(null);
    try {
      const ruta = await ultimoRegistro();
      if (!ruta) {
        setAvisoRegistro('Todavía no hay registros. Se crea uno en cada transmisión.');
        return;
      }
      if (!(await Sharing.isAvailableAsync())) {
        setAvisoRegistro('Este celular no permite compartir archivos.');
        return;
      }
      await Sharing.shareAsync(`file://${ruta}`, { mimeType: 'text/csv', dialogTitle: 'Compartir registro' });
    } catch {
      setAvisoRegistro('No se pudo compartir el registro.');
    } finally {
      setCompartiendo(false);
    }
  }

  async function probar() {
    setProbando(true);
    try {
      setRed(textoRed(await Network.getNetworkStateAsync()));
    } catch {
      setRed({ texto: 'No se pudo revisar la red', nivel: 'aviso' });
    } finally {
      setProbando(false);
    }
  }

  const destino = e ? estadoDestino(e) : null;
  const ayudaCabecera = 'Solo se abre fuera del aire · ' + TEXTOS_AJUSTES.cabecera;
  const compartir = (
    <Boton
      variante="fantasma"
      icono="upload"
      texto="Compartir registro técnico"
      ayuda="Abre la hoja de compartir con la temperatura, la batería y la señal de la última transmisión"
      desactivado={compartiendo}
      onPress={compartirRegistro}
      estilo={columnas ? null : st.alInicio}
    />
  );
  // Va junto al botón: arriba con tres columnas, al final con una.
  const notaRegistro = (
    <View accessibilityLiveRegion="polite">
      {avisoRegistro ? (
        <View style={st.nota}>
          <Icono nombre="info" color={t.aviso} tamano={18} />
          <Text style={[st.notaTexto, st.crece]}>{avisoRegistro}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={st.raiz}>
      <View style={st.barra}>
        <Boton variante="fantasma" icono="arrowl" texto="Volver" onPress={onVolver} />
        <View style={st.vr} />
        <Text accessibilityRole="header" style={st.titulo}>
          Ajustes
        </Text>
        {columnas ? (
          <>
            <Text style={[st.ayuda, st.crece]}>{ayudaCabecera}</Text>
            {compartir}
          </>
        ) : null}
      </View>

      {carga === 'cargando' ? (
        <Text style={[st.ayuda, st.aviso]} accessibilityLiveRegion="polite">
          Cargando…
        </Text>
      ) : null}
      {carga === 'error' ? (
        <View style={[st.nota, st.aviso]} accessibilityLiveRegion="polite">
          <Icono nombre="alert" color={t.aviso} tamano={18} />
          <Text style={[st.notaTexto, st.crece]}>No se pudieron leer los ajustes guardados.</Text>
          <Boton texto="Reintentar" onPress={() => setIntento(intento + 1)} />
        </View>
      ) : null}
      {fallaGuardar ? (
        <View style={[st.nota, st.aviso]} accessibilityLiveRegion="polite">
          <Icono nombre="alert" color={t.aviso} tamano={18} />
          <Text style={[st.notaTexto, st.crece]}>No se pudo guardar. Intenta de nuevo.</Text>
        </View>
      ) : null}

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[st.cuerpo, columnas && !avisoRegistro && st.sinHueco]}>
        {columnas ? notaRegistro : <Text style={st.ayuda}>{ayudaCabecera}</Text>}

        <View style={columnas ? st.columnas : st.unaColumna}>
          <View style={[st.columna, columnas && st.tercio]}>
            {cuenta ? <SeccionCuenta d={cuenta} /> : null}
            {columnas ? (
              <View style={st.credito}>
                <Credito partido />
              </View>
            ) : null}
          </View>

          <View style={[st.columna, columnas && st.tercio]}>
            <Tarjeta titulo="DESTINO">
              <View style={st.fila}>
                <Icono nombre="facebook" color={t.primarioTexto} tamano={18} />
                <Text style={[st.fuerte, st.crece]}>Facebook Live</Text>
                {destino ? (
                  <View style={st.chip} accessible accessibilityLabel={'Destino: ' + destino.texto}>
                    <Icono
                      nombre={destino.listo ? 'check' : 'alert'}
                      color={destino.listo ? t.bien : t.aviso}
                      tamano={12}
                      grosor={destino.listo ? 3 : 1.75}
                    />
                    <Text style={st.chipTexto}>{destino.texto}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={st.etiqueta}>Clave de transmisión de la página</Text>
              <View style={[st.campo, st.campoClave, error?.campo === 'clave' && st.campoMal]}>
                <TextInput
                  accessibilityLabel="Clave de transmisión de la página"
                  secureTextEntry
                  // Sin autocompletado: Android pondría aquí una contraseña guardada y taparía la clave de la parroquia.
                  importantForAutofill="no"
                  autoComplete="off"
                  editable={editable}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder={e?.origen.clave === 'parroquia' ? TEXTOS_AJUSTES.placeholderClave : undefined}
                  placeholderTextColor={t.suave}
                  cursorColor={t.foco}
                  value={textoClave}
                  onChangeText={(x) => cambiarTexto('clave', x)}
                  onBlur={() =>
                    aplicar(
                      () => ajustesParroquia.leerEfectivos(slug),
                      (x) => {
                        if (x.origen.clave !== 'celular') setTextoClave('');
                        revisar(x);
                      },
                    )
                  }
                  style={st.claveTexto}
                />
                <Boton variante="fantasma" texto="Pegar" etiqueta="Pegar la clave" desactivado={!editable} onPress={pegar} />
              </View>
              {error?.campo === 'clave' ? <TextoError texto={error.mensaje} /> : null}
              {e ? <LineaOrigen e={e} campo="clave" onVolver={() => volver('clave')} /> : null}
              {e?.claveNueva ? (
                <View style={st.claveNueva} accessibilityLiveRegion="polite">
                  <View style={st.fila}>
                    <Icono nombre="alert" color={t.aviso} tamano={16} />
                    <Text style={[st.notaTexto, st.crece]}>{TEXTOS_AJUSTES.claveNueva}</Text>
                  </View>
                  <Boton variante="primario" texto={TEXTOS_AJUSTES.usarParroquia} onPress={() => volver('clave')} />
                  <Boton
                    texto={TEXTOS_AJUSTES.seguirCelular}
                    onPress={() => aplicar(() => ajustesParroquia.seguirConLaDelCelular(slug), mostrar)}
                  />
                </View>
              ) : null}
              <Text style={st.etiqueta}>Servidor (lo muestra Facebook)</Text>
              <TextInput
                accessibilityLabel="Servidor"
                importantForAutofill="no"
                autoComplete="off"
                editable={editable}
                placeholder="rtmps://…"
                placeholderTextColor={t.suave}
                cursorColor={t.foco}
                autoCapitalize="none"
                autoCorrect={false}
                value={textoServidor}
                onChangeText={(x) => cambiarTexto('servidor', x)}
                onBlur={() =>
                  aplicar(
                    () => ajustesParroquia.leerEfectivos(slug),
                    (x) => {
                      setTextoServidor(x.ajustes.servidor);
                      revisar(x);
                    },
                  )
                }
                style={[st.campo, st.servidor, error?.campo === 'servidor' && st.campoMal]}
              />
              {error?.campo === 'servidor' ? <TextoError texto={error.mensaje} /> : null}
              {e ? <LineaOrigen e={e} campo="servidor" onVolver={() => volver('servidor')} /> : null}
              <View style={[st.fila, st.conLinea]}>
                <View style={st.crece}>
                  <Text style={st.ceja}>PROBAR CONEXIÓN</Text>
                  <View accessibilityLiveRegion="polite">
                    {red ? (
                      <View style={st.red}>
                        <Icono
                          nombre={red.nivel === 'bien' ? 'check' : 'alert'}
                          color={t[red.nivel]}
                          tamano={14}
                          grosor={red.nivel === 'bien' ? 3 : 1.75}
                        />
                        <Text style={[st.redTexto, st.encoge]}>{red.texto}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={st.ayuda}>Solo revisa la red; no sale al aire.</Text>
                </View>
                <Boton texto="Probar" etiqueta="Probar conexión" desactivado={probando} onPress={probar} />
              </View>
            </Tarjeta>
          </View>

          <View style={[st.columna, columnas && st.tercio]}>
            <Tarjeta titulo="VIDEO Y AUDIO">
              <Text style={st.etiqueta}>Calidad</Text>
              <Segmentado<Calidad | ''>
                etiqueta="Calidad"
                opciones={CALIDADES}
                valor={e?.ajustes.calidad ?? ''}
                desactivado={!editable}
                onCambiar={(v) => aplicar(() => ajustesParroquia.cambiarEnCelular(slug, 'calidad', v))}
              />
              <Text style={st.ayuda}>720p es la recomendada.</Text>
              {e ? <LineaOrigen e={e} campo="calidad" onVolver={() => volver('calidad')} /> : null}
              <Text style={st.etiqueta}>Micrófono</Text>
              <Segmentado<Microfono | ''>
                etiqueta="Micrófono"
                opciones={opciones(MICROFONOS, conIconos)}
                valor={e?.ajustes.microfono ?? ''}
                desactivado={!editable}
                onCambiar={(v) => {
                  if (v !== '') aplicar(() => ajustesParroquia.cambiarMicrofono(slug, v));
                }}
              />
              {e ? <LineaOrigen e={e} campo="microfono" /> : null}
              {/* La pantalla final la elige la parroquia: aquí se muestra, no se elige. */}
              {e ? (
                <View style={st.conLinea}>
                  <Text style={st.valor}>Pantalla final: {e.ajustes.estiloFinal === 'claro' ? 'Claro' : 'Azul'}</Text>
                  <LineaOrigen e={e} campo="estiloFinal" />
                </View>
              ) : null}
            </Tarjeta>
            <SeccionTransicion
              valor={e?.transicion ?? null}
              conPatrono={conPatrono}
              editable={editable && e !== null}
              onCambiar={(v) =>
                aplicar(
                  () => ajustesParroquia.cambiarTransicion(slug, v),
                  (x) => onTransicion?.(x.transicion ?? null),
                )
              }
              onVer={onVerTransicion && (() => void cola.current.then(onVerTransicion))}
            />
            <Tarjeta titulo="APARIENCIA">
              <Segmentado
                etiqueta="Apariencia"
                opciones={opciones(APARIENCIAS, conIconos)}
                valor={apariencia}
                onCambiar={fijarApariencia}
              />
            </Tarjeta>
          </View>

          {columnas ? null : (
            <View style={st.columna}>
              <View>
                {compartir}
                <Text style={st.ayuda}>Temperatura, batería y señal de la última transmisión.</Text>
              </View>
              {notaRegistro}
              <Credito />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    raiz: { flex: 1, backgroundColor: t.fondo },
    barra: {
      minHeight: 52,
      paddingHorizontal: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: t.superficie,
      borderBottomWidth: 1,
      borderBottomColor: t.linea,
    },
    vr: { width: 1, height: 28, backgroundColor: t.linea2 },
    titulo: { fontFamily: F.negrita, fontSize: 16, lineHeight: 21, color: t.tinta },
    aviso: { marginTop: 10, marginHorizontal: 10 },
    cuerpo: { padding: 10, gap: 10 },
    // La nota vacía (anuncia el registro) no deja un hueco arriba.
    sinHueco: { gap: 0 },
    columnas: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    unaColumna: { gap: 10 },
    columna: { gap: 10 },
    tercio: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
    tarjeta: {
      gap: 8,
      paddingTop: 12,
      paddingHorizontal: 14,
      paddingBottom: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea,
      backgroundColor: t.superficie,
    },
    ceja: { fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, color: t.suave },
    etiqueta: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.texto2, paddingTop: 2 },
    fuerte: { fontFamily: F.negrita, fontSize: 14, lineHeight: 18, color: t.tinta },
    valor: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.tinta },
    ayuda: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    conLinea: { borderTopWidth: 1, borderTopColor: t.linea, paddingTop: 8 },
    crece: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
    encoge: { flexShrink: 1 },
    alInicio: { alignSelf: 'flex-start' },
    opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    opcion: {
      flexGrow: 1,
      flexBasis: '40%',
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie2,
    },
    opcionEntera: { flexBasis: '100%' },
    opcionElegida: { borderColor: t.primario, backgroundColor: t.primarioSuave },
    opcionApagada: { opacity: 0.45 },
    opcionTexto: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.texto2, flexShrink: 1 },
    opcionTextoElegido: { color: t.tinta },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: t.superficie2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarTexto: { fontFamily: F.negrita, fontSize: 13, color: t.texto2 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 1,
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: t.linea2,
    },
    chipTexto: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.texto2, flexShrink: 1 },
    campo: {
      minHeight: 44,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.fondo,
      color: t.tinta,
      fontFamily: F.regular,
    },
    campoMal: { borderColor: t.peligro },
    campoClave: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
    claveTexto: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, color: t.tinta, fontFamily: F.regular, fontSize: 14 },
    servidor: { paddingHorizontal: 12, fontSize: 13 },
    volverParroquia: { alignSelf: 'flex-start', marginLeft: -8 },
    error: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.peligro },
    red: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    redTexto: { fontFamily: F.regular, fontSize: 12.5, lineHeight: 17, color: t.texto2 },
    nota: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.avisoLinea,
      backgroundColor: t.avisoSuave,
    },
    notaTexto: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.aviso },
    claveNueva: { gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: t.avisoLinea, backgroundColor: t.avisoSuave },
    credito: { paddingHorizontal: 2, paddingTop: 4 },
  }),
);
