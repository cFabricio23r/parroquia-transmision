// Barra de arriba, a todo el ancho (tableros P-envivo, P-antes, P-cuenta y P-preparar): la marca, la
// parroquia con la transmisión puesta, el estado, los datos y el botón de la derecha (Ajustes fuera del
// aire, Cancelar al empezar y Terminar en vivo).
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { ZonasSeguras } from '../../modules/transmisor/src/TransmisorModule';
import type { Fase } from '../estado/transmision';
import { formatoFps, formatoMbps, formatoReloj, fpsBajo, textoBateria, textoRed } from '../estado/formato';
import Boton from './Boton';
import Icono, { type NombreIcono } from './Icono';
import { Visor } from './Marca';
import Pastilla from './Pastilla';
import { F } from './tema';
import { crearEstilos, useTema } from './temaApp';

interface Props {
  fase: Fase;
  segundos: number;
  cuentaFinal: number | null;
  mbps: number | null;
  /** De 0 a 1; null o negativo si no se sabe. */
  bateria?: number | null;
  /** Temperatura de la batería, °C. */
  temperatura?: number | null;
  /** Cuadros por segundo del video que sale; null si no se sabe. */
  fps?: number | null;
  hayRed?: boolean;
  /** El tipo de red de expo-network; null si no se sabe. */
  tipoRed?: string | null;
  parroquia: string;
  /** La transmisión puesta («Misa dominical · 9:00 a. m.»); null si no se sabe. */
  linea?: string | null;
  /** Celular parado: solo la marca, los nombres y el botón. */
  vertical?: boolean;
  /** Para pintar el fondo también debajo del recorte y de las barras del sistema. */
  zonas?: ZonasSeguras;
  ajustesDisponible: boolean;
  onAjustes: () => void;
  onTerminar: () => void;
  onCancelar: () => void;
}

function Dato(p: { icono?: NombreIcono; texto: string; etiqueta: string; aviso?: boolean; fuerte?: boolean }) {
  const t = useTema();
  const e = usarEstilos();
  return (
    <View style={e.dato} accessible accessibilityLabel={p.etiqueta}>
      {p.icono ? <Icono nombre={p.icono} color={p.aviso ? t.aviso : t.suave} tamano={14} /> : null}
      {p.texto ? (
        <Text style={[e.datoTexto, p.fuerte && e.datoFuerte, p.aviso && e.datoAviso]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {p.texto}
        </Text>
      ) : null}
    </View>
  );
}

export default function BarraSuperior(p: Props) {
  const e = usarEstilos();
  const z = p.zonas;
  // Con la letra del sistema grande no entra todo: se quitan los textos que repiten lo que ya dice la pastilla.
  const apretada = useWindowDimensions().fontScale > 1.1;
  const fueraDelAire = p.fase === 'preparando' || p.fase === 'terminado';
  const empezando = p.fase === 'iniciando';
  const alAire = !fueraDelAire && !empezando;
  const reconectando = p.fase === 'reconectando';
  const enCuenta = p.fase === 'terminando' && p.cuentaFinal !== null && p.cuentaFinal > 0;

  const bateria = textoBateria(p.bateria, alAire ? p.temperatura : null);
  const datoBateria = bateria ? <Dato icono="battery" texto={bateria} etiqueta={`Batería ${bateria.replace(' · ', ', ')}`} /> : null;

  let estado = null;
  let datos = null;
  if (alAire) {
    estado = (
      <Pastilla
        tipo={reconectando ? 'aviso' : 'vivo'}
        etiqueta={p.fase === 'terminando' ? (enCuenta ? 'TERMINA EN' : 'TERMINANDO…') : reconectando ? 'RECONECTANDO' : 'EN VIVO'}
        detalle={p.fase === 'terminando' ? (enCuenta ? `${p.cuentaFinal} s` : undefined) : formatoReloj(p.segundos)}
      />
    );
    const fps = reconectando ? null : (p.fps ?? null);
    const subida = formatoMbps(reconectando ? null : p.mbps);
    datos = (
      <>
        {reconectando ? (
          <Dato icono="facebook" texto="En pausa" etiqueta="Facebook: en pausa" fuerte />
        ) : (
          <Dato icono="facebook" texto={apretada ? '' : 'Al aire'} etiqueta="Facebook: al aire" />
        )}
        {reconectando && apretada ? null : (
          <>
            <Dato icono={reconectando ? 'wifioff' : 'wifi'} texto={subida} etiqueta={`Subida ${subida}`} aviso={reconectando} />
            <Dato
              icono={fpsBajo(fps) ? 'alert' : apretada ? undefined : 'video'}
              texto={formatoFps(fps)}
              etiqueta={`Video ${formatoFps(fps)}${fpsBajo(fps) ? ', bajo' : ''}`}
              aviso={fpsBajo(fps)}
            />
          </>
        )}
        {datoBateria}
      </>
    );
  } else if (!p.vertical) {
    estado = (
      <View style={e.estado}>
        <View style={[e.circulo, empezando && e.circuloLleno]} />
        <Text style={e.estadoTexto} numberOfLines={1} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">
          {empezando ? 'Empezando…' : 'Fuera del aire'}
        </Text>
        {empezando ? (
          <Text style={[e.datoTexto, e.encoge]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            Preparando Facebook…
          </Text>
        ) : null}
      </View>
    );
    const red = textoRed(p.hayRed ?? true, p.tipoRed ?? null);
    datos = (
      <>
        <Dato icono={p.hayRed === false ? 'wifioff' : 'wifi'} texto={red} etiqueta={`Conexión: ${red}`} aviso={p.hayRed === false} />
        {datoBateria}
      </>
    );
  }

  const linea = p.vertical && fueraDelAire ? (p.linea ? `Preparar · ${p.linea}` : 'Preparar') : p.linea;
  return (
    <View style={[e.barra, p.vertical && e.barraVertical]}>
      <View style={[e.fondo, z && { left: -z.left, right: -z.right, top: -z.top }]} pointerEvents="none" />
      <Visor tamano={p.vertical ? 26 : 24} />
      {/* Parado y al aire (el giro no llegó) solo entra lo que hace falta: el estado y «Terminar». */}
      {p.vertical && !fueraDelAire ? null : (
        <View style={[e.nombres, p.vertical && e.nombresVertical]} accessible accessibilityLabel={linea ? `${p.parroquia}. ${linea}` : p.parroquia}>
          <Text style={[e.parroquia, p.vertical && e.parroquiaVertical]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {p.parroquia}
          </Text>
          {linea ? (
            <Text style={[e.linea, p.vertical && e.lineaVertical]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {linea}
            </Text>
          ) : null}
        </View>
      )}
      {estado}
      {p.vertical && fueraDelAire ? null : <View style={e.relleno} />}
      {p.vertical ? null : <View style={e.datos}>{datos}</View>}
      {alAire && !p.vertical ? <View style={e.raya} /> : null}
      {/* Acostado, «Cancelar» está en el lugar de «Iniciar transmisión». */}
      {fueraDelAire || (empezando && !p.vertical) ? (
        <Boton icono="settings" etiqueta="Ajustes" desactivado={!p.ajustesDisponible} onPress={p.onAjustes} />
      ) : empezando ? (
        <Boton texto="Cancelar" etiqueta="Cancelar el inicio" onPress={p.onCancelar} estilo={e.botonTexto} />
      ) : (
        <Boton texto="Terminar" etiqueta="Terminar la transmisión" icono="stop" variante="peligro" onPress={p.onTerminar} estilo={e.botonTexto} />
      )}
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    barra: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 10 },
    barraVertical: { paddingLeft: 16, paddingRight: 12 },
    fondo: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.superficie, borderBottomWidth: 1, borderBottomColor: t.linea },
    nombres: { flexShrink: 1, minWidth: 40, maxWidth: 210, marginRight: 2 },
    nombresVertical: { flex: 1, maxWidth: undefined },
    parroquia: { fontFamily: F.negrita, fontSize: 13, lineHeight: 17, color: t.tinta },
    parroquiaVertical: { fontSize: 14, lineHeight: 18 },
    linea: { fontFamily: F.regular, fontSize: 11, lineHeight: 14, color: t.suave },
    lineaVertical: { fontSize: 12, lineHeight: 16 },
    estado: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
    circulo: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: t.suave },
    circuloLleno: { borderColor: t.primario, backgroundColor: t.primario },
    estadoTexto: { fontFamily: F.semi, fontSize: 13, color: t.texto2 },
    encoge: { flexShrink: 1 },
    relleno: { flex: 1 },
    datos: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, overflow: 'hidden' },
    dato: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    datoTexto: { fontFamily: F.regular, fontSize: 12, color: t.suave, fontVariant: ['tabular-nums'] },
    datoFuerte: { fontFamily: F.semi, color: t.texto2 },
    datoAviso: { fontFamily: F.semi, color: t.aviso },
    raya: { width: 1, height: 28, backgroundColor: t.linea2, opacity: 0.6 },
    botonTexto: { paddingHorizontal: 14 },
  }),
);
