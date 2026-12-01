// Las cuatro esquinas del visor encima de la vista previa: celestes fuera del aire, rojas al aire. Son
// decorativas: el estado lo dice la barra.
import { StyleSheet, View } from 'react-native';

import { SOBRE } from './tema';

export default function EsquinasVisor({ alAire }: { alAire: boolean }) {
  const borderColor = alAire ? SOBRE.vivo : SOBRE.primario;
  return (
    <View style={estilos.marco} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[estilos.esquina, { borderColor, left: 0, top: 0, borderLeftWidth: 2, borderTopWidth: 2 }]} />
      <View style={[estilos.esquina, { borderColor, right: 0, top: 0, borderRightWidth: 2, borderTopWidth: 2 }]} />
      <View style={[estilos.esquina, { borderColor, left: 0, bottom: 0, borderLeftWidth: 2, borderBottomWidth: 2 }]} />
      <View style={[estilos.esquina, { borderColor, right: 0, bottom: 0, borderRightWidth: 2, borderBottomWidth: 2 }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: { position: 'absolute', left: 8, top: 8, right: 8, bottom: 8 },
  esquina: { position: 'absolute', width: 14, height: 14 },
});
