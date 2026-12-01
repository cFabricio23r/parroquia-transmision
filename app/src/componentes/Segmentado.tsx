// Elegir uno entre pocos (pestañas del diseño): 44 dp de alto.
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import Icono, { type NombreIcono } from './Icono';
import { crearEstilos, useTema } from './temaApp';
import { F } from './tema';

interface Props<T extends string> {
  opciones: readonly { valor: T; texto: string; icono?: NombreIcono }[];
  valor: T;
  onCambiar: (v: T) => void;
  /** Nombre del grupo, para lectores de pantalla. */
  etiqueta: string;
  desactivado?: boolean;
  estilo?: StyleProp<ViewStyle>;
}

export default function Segmentado<T extends string>(p: Props<T>) {
  const t = useTema();
  const e = usarEstilos();
  return (
    <View style={[e.caja, p.estilo]} accessibilityRole="radiogroup" accessibilityLabel={p.etiqueta}>
      {p.opciones.map((o) => {
        const on = o.valor === p.valor;
        return (
          <Pressable
            key={o.valor}
            accessibilityRole="radio"
            accessibilityLabel={o.texto}
            accessibilityState={{ checked: on, selected: on, disabled: p.desactivado === true }}
            disabled={p.desactivado}
            onPress={() => p.onCambiar(o.valor)}
            style={[e.opcion, on && e.elegida, p.desactivado && e.apagada]}
          >
            {o.icono ? <Icono nombre={o.icono} color={on ? t.tinta : t.texto2} tamano={14} /> : null}
            <Text style={[e.texto, on && e.textoElegido]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {o.texto}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    caja: { flexDirection: 'row', padding: 3, gap: 3, borderRadius: 8, borderWidth: 1, borderColor: t.linea, backgroundColor: t.superficie2 },
    opcion: {
      flex: 1,
      minHeight: 44,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingHorizontal: 4,
    },
    elegida: { backgroundColor: t.superficie, borderColor: t.linea2 },
    apagada: { opacity: 0.45 },
    texto: { fontFamily: F.semi, fontSize: 13, color: t.texto2, flexShrink: 1 },
    textoElegido: { color: t.tinta },
  }),
);
