// El marco de las pantallas de acceso con el celular parado: el contenido se desplaza y el crédito queda
// abajo, como en P-entrar, P-revisa-correo y P-elegir.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import Icono from '../../componentes/Icono';
import { Credito } from '../../componentes/Marca';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { F } from '../../componentes/tema';

export default function Marco({ children, arriba }: { children: ReactNode; arriba: number }) {
  const e = usarEstilos();
  return (
    <ScrollView style={e.raiz} contentContainerStyle={[e.dentro, { paddingTop: arriba }]} keyboardShouldPersistTaps="handled">
      {children}
      <View style={e.pie}>
        <Credito />
      </View>
    </ScrollView>
  );
}

/** El recuadro de un error. Siempre montado: así el lector de pantalla lo anuncia al aparecer. */
export function NotaError({ texto }: { texto: string | null }) {
  const t = useTema();
  const e = usarEstilos();
  return (
    <View accessibilityLiveRegion="polite" style={[e.error, !texto && e.oculto]}>
      <Icono nombre="alert" color={t.peligro} tamano={16} />
      <Text style={e.errorTexto}>{texto ?? ''}</Text>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    raiz: { flex: 1, backgroundColor: t.fondo },
    dentro: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 20 },
    pie: { borderTopWidth: 1, borderTopColor: t.linea, paddingTop: 16, alignItems: 'center' },
    error: {
      flexDirection: 'row',
      gap: 10,
      alignItems: 'flex-start',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.peligroLinea,
      backgroundColor: t.peligroSuave,
    },
    errorTexto: { flex: 1, fontFamily: F.medio, fontSize: 13, lineHeight: 18, color: t.peligro },
    oculto: { display: 'none' },
  }),
);
