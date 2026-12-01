// La pastilla de estado al aire («EN VIVO · 00:42:15»), en la barra y en pantalla completa.
// La etiqueta es una región en vivo: TalkBack anuncia solo los cambios de estado. El detalle (el reloj o la
// cuenta) cambia cada segundo y queda afuera (review M3).
import { StyleSheet, Text, View } from 'react-native';

import { F, SOBRE } from './tema';
import { crearEstilos } from './temaApp';

interface Props {
  tipo: 'vivo' | 'aviso';
  etiqueta: string;
  detalle?: string;
  /** Encima del video: oscura en los dos modos. */
  sobreVideo?: boolean;
}

export default function Pastilla(p: Props) {
  const e = usarEstilos();
  const texto = [e.texto, p.tipo === 'aviso' && (p.sobreVideo ? e.textoAvisoVideo : e.textoAviso)];
  return (
    <View style={[e.pastilla, p.tipo === 'vivo' ? e.vivo : p.sobreVideo ? e.avisoVideo : e.aviso]}>
      <View style={[e.punto, p.tipo === 'aviso' && (p.sobreVideo ? e.puntoAvisoVideo : e.puntoAviso)]} />
      <Text style={texto} numberOfLines={1} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">
        {p.etiqueta}
      </Text>
      {p.detalle ? (
        <Text style={texto} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {`· ${p.detalle}`}
        </Text>
      ) : null}
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    pastilla: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, borderWidth: 1, paddingVertical: 5, paddingHorizontal: 12 },
    vivo: { backgroundColor: t.vivoChip, borderColor: t.vivoChip },
    aviso: { borderColor: t.avisoLinea, backgroundColor: t.avisoSuave },
    avisoVideo: { borderColor: SOBRE.avisoLinea, backgroundColor: SOBRE.avisoFondo },
    punto: { width: 8, height: 8, borderRadius: 4, marginRight: 2, backgroundColor: '#FFFFFF' },
    puntoAviso: { backgroundColor: t.aviso },
    puntoAvisoVideo: { backgroundColor: SOBRE.avisoTexto },
    texto: { fontFamily: F.negrita, fontSize: 13, lineHeight: 17, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
    textoAviso: { color: t.aviso },
    textoAvisoVideo: { color: SOBRE.avisoTexto },
  }),
);
