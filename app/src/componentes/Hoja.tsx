// Lo que se abre encima de la pantalla: un panel a la derecha (`lado`) o una tarjeta al centro (`centro`),
// con el velo del diseño. El botón Atrás de Android y, si se puede, tocar el velo, la cierran.
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Boton from './Boton';
import { crearEstilos } from './temaApp';
import { F } from './tema';
import { useZonas } from './useZonas';

interface Props {
  visible: boolean;
  tipo: 'lado' | 'centro';
  titulo: string;
  subtitulo?: string;
  /** Encima del título, en ámbar. */
  ceja?: string;
  /** Sin onCerrar no hay ✕ ni se cierra con el velo. */
  onCerrar?: () => void;
  /** Sin ✕ a la vista: otro botón hace lo mismo (Atrás y el velo la siguen cerrando). */
  sinX?: boolean;
  /** Queda fijo abajo. */
  pie?: ReactNode;
  ancho?: number;
  children?: ReactNode;
}

export default function Hoja(p: Props) {
  const e = usarEstilos();
  const z = useZonas();
  const lado = p.tipo === 'lado';
  return (
    <Modal
      visible={p.visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => p.onCerrar?.()}
    >
      <View style={[e.velo, lado ? e.veloLado : e.veloCentro, !lado && { paddingTop: z.top + 8, paddingBottom: z.bottom + 8 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={p.onCerrar} accessible={false} importantForAccessibility="no" />
        <View
          accessibilityViewIsModal
          style={[
            e.hoja,
            lado ? e.lado : e.centro,
            { width: (p.ancho ?? (lado ? 380 : 500)) + (lado ? z.right : 0), maxWidth: '100%' },
            lado && { paddingTop: z.top, paddingBottom: z.bottom, paddingRight: z.right },
          ]}
        >
          <View style={e.cabeza}>
            <View style={e.textos}>
              {p.ceja ? <Text style={e.ceja}>{p.ceja}</Text> : null}
              <Text accessibilityRole="header" style={e.titulo}>
                {p.titulo}
              </Text>
              {p.subtitulo ? <Text style={e.subtitulo}>{p.subtitulo}</Text> : null}
            </View>
            {p.onCerrar && !p.sinX ? <Boton icono="x" etiqueta="Cerrar" onPress={p.onCerrar} /> : null}
          </View>
          <ScrollView style={e.cuerpo} contentContainerStyle={[e.cuerpoDentro, lado && e.cuerpoLado]} keyboardShouldPersistTaps="handled">
            {p.children}
          </ScrollView>
          {p.pie ? <View style={[e.pie, lado && e.pieLado]}>{p.pie}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    velo: { flex: 1, backgroundColor: t.velo },
    veloLado: { alignItems: 'flex-end' },
    veloCentro: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
    hoja: { backgroundColor: t.superficie2, borderWidth: 1, borderColor: t.linea2, elevation: 16, overflow: 'hidden' },
    lado: { height: '100%', borderTopLeftRadius: 12, borderBottomLeftRadius: 12 },
    centro: { borderRadius: 12, maxHeight: '100%' },
    cabeza: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 16, paddingHorizontal: 20 },
    textos: { flex: 1, gap: 2 },
    ceja: { fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, color: t.aviso, textTransform: 'uppercase' },
    titulo: { fontFamily: F.negrita, fontSize: 18, lineHeight: 24, color: t.tinta },
    subtitulo: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.suave },
    cuerpo: { flexGrow: 0, flexShrink: 1 },
    cuerpoDentro: { paddingHorizontal: 20, paddingVertical: 14, gap: 12 },
    cuerpoLado: { paddingTop: 2 },
    pie: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingBottom: 18, paddingTop: 4 },
    pieLado: { borderTopWidth: 1, borderTopColor: t.linea, paddingTop: 12, paddingBottom: 14, marginTop: 'auto' },
  }),
);
