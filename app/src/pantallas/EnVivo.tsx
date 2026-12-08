// «En vivo» (tableros P-envivo*): los avisos encima de la vista previa y la tira de escenas debajo. La vista
// previa y el panel los pone App.
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { Aviso } from '../avisos/avisos';
import Avisos, { CajaSobreVideo } from '../componentes/Avisos';
import EsquinasVisor from '../componentes/EsquinasVisor';
import TiraEscenas, { ESCENAS } from '../componentes/TiraEscenas';
import { F, M, SOBRE } from '../componentes/tema';
import type { EstadoYoutube } from '../../modules/transmisor/src/eventos';
import type { Rect } from '../estado/lugares';
import type { Escena, EstadoTransmision, Fase } from '../estado/transmision';

interface Props {
  fase: Fase;
  escena: Escena;
  /** Mensaje de la conexión (p. ej. «Se cortó la señal. Reconectando…»). */
  mensaje: string | null;
  /** Señal, batería, calor y red (Tarea 9). */
  avisos: Aviso[];
  /** Facebook directo (Tarea 10): una línea verde con dónde sale y una ámbar por cada extra que no salió. */
  facebook?: { verde: string | null; ambar: string[] };
  /** YouTube (Tarea 8): lo que dice la tienda. null o 'conectando': no se muestra nada todavía. */
  youtube?: EstadoTransmision['youtube'];
  onEscena: (escena: Escena) => void;
  /** Dónde están la vista previa y la tira (los calcula App). */
  zonaVista: Rect;
  zonaTira: Rect;
  /** Pantalla completa (Tarea 9g): no hay tira. */
  completa?: boolean;
}

export default function EnVivo({ fase, escena, mensaje, avisos, facebook, youtube = null, onEscena, zonaVista, zonaTira, completa = false }: Props) {
  const { fontScale } = useWindowDimensions();
  // El reducer solo cambia la escena estando al aire; en el resto la tira queda apagada.
  const tiraActiva = fase === 'en_vivo' || fase === 'reconectando';
  const ambar = facebook?.ambar ?? [];
  // Un solo aviso va como en el tablero, entre los controles; con más, en una columna a su izquierda.
  const alto = !completa && zonaVista.height >= M.vistaAlto && fontScale <= 1.1;
  const textoYoutube = youtube === null || youtube === 'conectando' ? null : TEXTO_YOUTUBE[youtube];
  const cuantos = avisos.length + (mensaje ? 1 : 0) + ambar.length + (textoYoutube ? 1 : 0);
  const solo = alto && cuantos === 1;
  const cajas = (
    <>
      <Avisos avisos={avisos} cortos={cuantos >= 3} />
      {mensaje ? <CajaSobreVideo nivel="ambar" icono="alert" texto={mensaje} /> : null}
      {ambar.map((t) => (
        <CajaSobreVideo key={t} nivel="ambar" icono="facebook" texto={t} />
      ))}
      {textoYoutube ? <CajaSobreVideo nivel={youtube === 'conectado' ? 'bien' : 'ambar'} icono={youtube === 'conectado' ? 'check' : 'alert'} texto={textoYoutube} /> : null}
    </>
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[estilos.sobreVista, zonaVista]} pointerEvents="none">
        {completa ? null : <EsquinasVisor alAire />}
        <View style={[estilos.columna, escena !== 'camara' && estilos.conEtiqueta, completa && estilos.columnaCompleta]}>
          {escena !== 'camara' ? (
            <Text
              style={estilos.etiqueta}
              maxFontSizeMultiplier={1.3}
              accessibilityLabel={`Escena: ${nombreDe(escena)}. La cámara está oculta y los rótulos se ven solo en Cámara`}
            >
              {`ESCENA: ${nombreDe(escena).toUpperCase()}`}
            </Text>
          ) : null}
          {/* Con varios avisos no entra todo: lo que pide atención va antes que lo que salió bien. */}
          {facebook?.verde && (solo || cuantos < 2) ? <CajaSobreVideo nivel="bien" icono="check" texto={facebook.verde} /> : null}
          {solo ? null : cajas}
        </View>
        {solo ? <View style={estilos.solo}>{cajas}</View> : null}
      </View>
      {completa ? null : <TiraEscenas escena={escena} desactivada={!tiraActiva} onElegir={onEscena} estilo={[estilos.tira, zonaTira]} enFilas={zonaTira.height > M.abajoAlto} ancho={zonaTira.width} />}
    </View>
  );
}

const TEXTO_YOUTUBE: Record<EstadoYoutube, string> = {
  conectado: 'YouTube · en vivo',
  reconectando: 'YouTube · reconectando…',
  rechazo: 'YouTube · clave rechazada',
  perdido: 'YouTube · se perdió',
};

const nombreDe = (escena: Escena): string => ESCENAS.find((x) => x.id === escena)?.nombre ?? escena;

const estilos = StyleSheet.create({
  sobreVista: { position: 'absolute' },
  // A la izquierda de los controles (micrófono, pantalla completa y zoom), sin taparlos.
  columna: { position: 'absolute', left: 16, right: 160, top: 34, gap: 6, alignItems: 'flex-start' },
  conEtiqueta: { top: 16 },
  columnaCompleta: { top: 112 },
  solo: { position: 'absolute', left: 28, right: 28, top: 84 },
  etiqueta: {
    fontFamily: F.negrita,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.9,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: SOBRE.fondoFirme,
    color: SOBRE.texto,
  },
  tira: { position: 'absolute' },
});
