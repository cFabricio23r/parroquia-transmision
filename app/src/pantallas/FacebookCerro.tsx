// «Facebook cerró la transmisión» (tablero P-facebook-cerro). Se muestra cuando la señal se dio por perdida y
// Facebook ya cerró el vivo. «Iniciar una nueva» es el único camino a un vivo nuevo.
// Sin ✕ ni cierre con el velo: hay que elegir.
import { StyleSheet, Text, View } from 'react-native';

import Boton from '../componentes/Boton';
import Hoja from '../componentes/Hoja';
import { F } from '../componentes/tema';
import { crearEstilos } from '../componentes/temaApp';

interface Props {
  visible: boolean;
  /** La cámara está lista y hay clave (lo mismo que habilita «Iniciar transmisión»). */
  puedeIniciar: boolean;
  onTerminar: () => void;
  onIniciarNueva: () => void;
}

export default function FacebookCerro(p: Props) {
  const e = usarEstilos();
  return (
    <Hoja visible={p.visible} tipo="centro" ceja="Después de un corte largo" titulo="Facebook cerró la transmisión">
      <Text style={e.texto}>La señal estuvo cortada mucho tiempo. Si sigues, sale una publicación nueva en la página.</Text>
      <View style={e.fila}>
        <Boton texto="Terminar" grande onPress={p.onTerminar} estilo={e.terminar} />
        <Boton variante="vivo" grande etiqueta="Iniciar una nueva" desactivado={!p.puedeIniciar} onPress={p.onIniciarNueva} estilo={e.nueva}>
          <View style={e.nuevaDentro}>
            <View style={e.punto} />
            <Text style={e.nuevaTexto}>Iniciar una nueva</Text>
          </View>
        </Boton>
      </View>
      {p.puedeIniciar ? null : (
        <Text style={e.espera} accessibilityLiveRegion="polite">
          La cámara se está preparando. Cuando esté lista podrás iniciar una nueva.
        </Text>
      )}
      <Text style={e.nota}>Nunca se crea una transmisión nueva sin este toque.</Text>
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    texto: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.texto2 },
    fila: { flexDirection: 'row', gap: 8, marginTop: 8 },
    terminar: { flex: 1 },
    nueva: { flex: 1.4 },
    nuevaDentro: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' },
    nuevaTexto: { flexShrink: 1, fontFamily: F.semi, fontSize: 16, lineHeight: 20, color: '#FFFFFF' },
    espera: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.aviso },
    nota: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
  }),
);
