// «Preparar», con el celular parado (tablero P-preparar). Arriba la vista previa 16:9 de la escena que se elija,
// debajo la tira de escenas, la tarjeta de las transmisiones de la semana, después el panel en Preparar (con todos los datos) y al final la franja que pasa
// a horizontal. La vista previa y el panel los pone App (no se recargan al girar). La tira solo cambia la
// escena de la capa para ver cómo queda: no transmite nada.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { CajaSobreVideo } from '../componentes/Avisos';
import Boton from '../componentes/Boton';
import Icono from '../componentes/Icono';
import EsquinasVisor from '../componentes/EsquinasVisor';
import TiraEscenas, { ESCENAS_PREPARAR } from '../componentes/TiraEscenas';
import { F } from '../componentes/tema';
import { crearEstilos, useTema } from '../componentes/temaApp';
import type { Rect } from '../estado/lugares';
import type { Escena } from '../estado/transmision';
import type { EstadoVista } from './AntesDeIniciar';

const GIRAR =
  '<rect x="13" y="4" width="14" height="24" rx="3"/><path d="M8 30c2 4 6 6 12 6s10-2 12-6"/><path d="m29 33 3-3 3 3"/>';

interface Props {
  vista: EstadoVista;
  /** Mensaje del último corte o error (en español, sin datos de la clave). */
  mensaje: string | null;
  escena: Escena;
  onEscena: (escena: Escena) => void;
  onListo: () => void;
  onPrepararOtraVez: () => void;
  /** La elegida, o la que toca; abre la lista de la semana. */
  transmision: { nombre: string; detalle: string };
  onVerSemana: () => void;
  /** Dónde está cada cosa (los calcula App). */
  zonaVista: Rect;
  zonaEtiqueta: Rect;
  zonaTira: Rect;
  zonaSemana: Rect;
  zonaListo: Rect;
  /** El botón del control de OBS, debajo de la franja. */
  zonaControl: Rect;
  /** Abre el control del OBS de la PC (o «Conectar», la primera vez). */
  onControlObs: () => void;
}

export default function PrepararVertical(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const sinCamara = p.vista === 'sin_permiso' || p.vista === 'error';
  const conDetalle = p.zonaListo.height > 70;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[e.sobreVista, p.zonaVista]} pointerEvents="box-none">
        <EsquinasVisor alAire={false} />
        <View style={e.avisos} pointerEvents="box-none">
          {p.vista === 'preparando' ? <CajaSobreVideo nivel="neutro" icono="video" texto="Preparando la cámara…" /> : null}
          {p.mensaje ? <CajaSobreVideo nivel="ambar" icono="alert" texto={p.mensaje} /> : null}
          {sinCamara ? (
            <CajaSobreVideo
              nivel="ambar"
              icono="video"
              texto={p.vista === 'sin_permiso' ? 'Falta permiso de cámara y micrófono' : 'La cámara no está lista'}
            >
              <Boton texto="Reintentar" etiqueta="Reintentar: preparar la cámara otra vez" variante="primario" onPress={p.onPrepararOtraVez} />
            </CajaSobreVideo>
          ) : null}
        </View>
      </View>

      <View style={[e.etiquetas, p.zonaEtiqueta]}>
        <Text style={e.ceja} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.85}>
          ASÍ SE VERÁ · AÚN NO TRANSMITES
        </Text>
        <Text style={e.ayuda} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          Toca una para verla
        </Text>
      </View>

      <TiraEscenas
        escena={p.escena}
        escenas={ESCENAS_PREPARAR}
        prefijo="Ver escena"
        enFilas
        // Sin cámara lista la capa no puede cambiar de escena.
        desactivada={p.vista !== 'lista'}
        onElegir={p.onEscena}
        estilo={[e.tira, p.zonaTira]}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${p.transmision.detalle}: ${p.transmision.nombre}`}
        accessibilityHint="Abre la lista para elegir una"
        onPress={p.onVerSemana}
        style={({ pressed }) => [e.semana, p.zonaSemana, pressed && e.apretado]}
      >
        <Icono nombre="calendar" color={t.tinta} />
        <View style={e.listoTextos}>
          <Text style={e.semanaDetalle} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {p.transmision.detalle}
          </Text>
          <Text style={e.semanaNombre} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {p.transmision.nombre}
          </Text>
        </View>
        <Icono nombre="chev" color={t.tinta} tamano={16} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Gira el celular para transmitir"
        accessibilityHint="Pasa la pantalla a horizontal, donde está Iniciar transmisión"
        onPress={p.onListo}
        style={({ pressed }) => [e.listo, p.zonaListo, pressed && e.apretado]}
      >
        <SvgXml
          xml={`<svg viewBox="0 0 40 40" fill="none" stroke="${t.primarioTexto}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GIRAR}</svg>`}
          width={40}
          height={40}
        />
        <View style={e.listoTextos}>
          <Text style={e.listoTitulo} numberOfLines={1} maxFontSizeMultiplier={1.3} adjustsFontSizeToFit minimumFontScale={0.75}>
            Gira el celular para transmitir
          </Text>
          {conDetalle ? (
            <Text style={e.listoDetalle} numberOfLines={2} maxFontSizeMultiplier={1.2}>
              Lo que falta también lo puedes completar en horizontal.
            </Text>
          ) : null}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Controlar OBS de la PC"
        accessibilityHint="Cuando se transmite con la computadora: cambia las escenas de OBS desde este celular"
        onPress={p.onControlObs}
        style={({ pressed }) => [e.control, p.zonaControl, pressed && e.apretado]}
      >
        <Icono nombre="monitor" color={t.tinta} tamano={22} />
        <View style={e.listoTextos}>
          <Text style={e.controlTitulo} numberOfLines={1} maxFontSizeMultiplier={1.3} adjustsFontSizeToFit minimumFontScale={0.8}>
            Controlar OBS de la PC
          </Text>
          <Text style={e.controlDetalle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            Cuando se transmite con la computadora
          </Text>
        </View>
        <Icono nombre="chevr" color={t.tinta} tamano={16} />
      </Pressable>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    sobreVista: { position: 'absolute', justifyContent: 'flex-end' },
    avisos: { margin: 16, gap: 6, alignItems: 'flex-start' },
    etiquetas: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    ceja: { flexShrink: 1, fontFamily: F.negrita, fontSize: 11, letterSpacing: 0.9, color: t.suave },
    ayuda: { fontFamily: F.regular, fontSize: 12, color: t.suave },
    tira: { position: 'absolute' },
    semana: {
      position: 'absolute',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    semanaDetalle: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: t.suave },
    semanaNombre: { fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: t.tinta },
    listo: {
      position: 'absolute',
      borderRadius: 12,
      backgroundColor: t.primarioSuave,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 16,
    },
    control: {
      position: 'absolute',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
    },
    controlTitulo: { fontFamily: F.negrita, fontSize: 15, lineHeight: 20, color: t.tinta },
    controlDetalle: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    apretado: { transform: [{ scale: 0.98 }] },
    listoTextos: { flex: 1 },
    listoTitulo: { fontFamily: F.negrita, fontSize: 15, lineHeight: 20, color: t.tinta },
    listoDetalle: { fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: t.texto2 },
  }),
);
