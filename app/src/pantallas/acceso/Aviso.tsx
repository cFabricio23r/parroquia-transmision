// «Ya no tienes acceso a …» (P-aviso-sin-acceso), con el celular acostado. La misma tarjeta sirve para
// «Todavía no tienes una parroquia para transmitir» y para la app mal armada.
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import Boton from '../../componentes/Boton';
import { Credito, MarcaPalabra, Visor } from '../../componentes/Marca';
import { crearEstilos } from '../../componentes/temaApp';
import { F } from '../../componentes/tema';
import { TEXTOS, textoConfig, textoSinAcceso } from './textos';

/** La confirmación antes de cerrar la sesión (Aviso y Ajustes). */
export function confirmarCerrarSesion(alConfirmar: () => void): void {
  const t = TEXTOS.cerrarSesion;
  Alert.alert(t.titulo, t.cuerpo, [
    { text: t.cancelar, style: 'cancel' },
    { text: t.cerrar, style: 'destructive', onPress: alConfirmar },
  ]);
}

/** Queda un reporte sin subir: true si igual se quiere cerrar la sesión. */
export function avisarReporteSinSubir(): Promise<boolean> {
  const t = TEXTOS.reporteSinSubir;
  return new Promise((listo) => {
    Alert.alert(
      t.titulo,
      t.cuerpo,
      [
        { text: t.volver, style: 'cancel', onPress: () => listo(false) },
        { text: t.cerrar, style: 'destructive', onPress: () => listo(true) },
      ],
      { cancelable: true, onDismiss: () => listo(false) },
    );
  });
}

export default function Aviso({
  tipo,
  nombre,
  hayOtras,
  onElegir,
  onCerrarSesion,
}: {
  tipo: 'sin-acceso' | 'sin-parroquias' | 'config';
  /** El nombre de la parroquia perdida, o la variable que falta con `tipo: 'config'`. */
  nombre?: string;
  hayOtras?: boolean;
  onElegir?: () => void;
  onCerrarSesion?: () => void;
}) {
  const e = usarEstilos();
  let titulo: string;
  let cuerpo: string | null;
  if (tipo === 'sin-acceso') {
    titulo = textoSinAcceso(nombre ?? '');
    cuerpo = TEXTOS.sinAcceso.cuerpo;
  } else if (tipo === 'sin-parroquias') {
    titulo = TEXTOS.sinParroquias.titulo;
    cuerpo = TEXTOS.sinParroquias.cuerpo;
  } else {
    titulo = textoConfig(nombre ?? '');
    cuerpo = null;
  }
  const elegir = tipo === 'sin-acceso' && hayOtras === true ? onElegir : undefined;
  const cerrar = tipo === 'config' ? undefined : onCerrarSesion;

  return (
    <ScrollView style={e.raiz} contentContainerStyle={e.centro}>
      <View style={e.tarjeta} accessibilityLiveRegion="polite">
        <View style={e.marca}>
          <Visor tamano={26} />
          <MarcaPalabra tamano={18} />
        </View>
        <Text accessibilityRole="header" style={e.titulo}>
          {titulo}
        </Text>
        {cuerpo ? <Text style={e.cuerpo}>{cuerpo}</Text> : null}
        {elegir || cerrar ? (
          <View style={e.botones}>
            {elegir ? <Boton variante="primario" grande texto={TEXTOS.sinAcceso.elegir} onPress={elegir} estilo={e.ancho} /> : null}
            {cerrar ? (
              <Boton
                variante={elegir ? 'secundario' : 'primario'}
                grande
                icono="logout"
                texto={TEXTOS.sinAcceso.cerrar}
                onPress={cerrar}
                estilo={elegir ? null : e.ancho}
              />
            ) : null}
          </View>
        ) : null}
      </View>
      <Credito chico />
    </ScrollView>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    raiz: { flex: 1, backgroundColor: t.fondo },
    centro: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 18 },
    tarjeta: {
      width: '100%',
      maxWidth: 580,
      gap: 12,
      paddingVertical: 24,
      paddingHorizontal: 28,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea,
      backgroundColor: t.superficie,
    },
    marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    titulo: { fontFamily: F.titulo, fontSize: 25, lineHeight: 31, letterSpacing: -0.4, color: t.tinta, paddingTop: 6 },
    cuerpo: { fontFamily: F.regular, fontSize: 15, lineHeight: 24, color: t.texto2 },
    botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 8 },
    ancho: { flexGrow: 1 },
  }),
);
