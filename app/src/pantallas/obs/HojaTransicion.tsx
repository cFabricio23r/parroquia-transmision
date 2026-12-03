// La hoja para elegir la transición de OBS y su duración. Las transiciones son las que están creadas en
// OBS, con su nombre: la app no asume ninguna. Sin campos de texto: la duración va con − y +.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Boton from '../../componentes/Boton';
import Hoja from '../../componentes/Hoja';
import Icono from '../../componentes/Icono';
import { F } from '../../componentes/tema';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { DURACION, textoDuracion, type TransicionActual, type TransicionObs } from '../../obs/estadoControl';

interface Props {
  visible: boolean;
  transiciones: TransicionObs[];
  actual: TransicionActual | null;
  onElegir: (nombre: string) => void;
  onDuracion: (sentido: 1 | -1) => void;
  onCerrar: () => void;
}

export default function HojaTransicion(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const ms = p.actual && !p.actual.fija ? p.actual.duracionMs : null;
  return (
    <Hoja
      visible={p.visible}
      tipo="centro"
      titulo="Transición de OBS"
      subtitulo={`${p.transiciones.length} en esta PC`}
      onCerrar={p.onCerrar}
      sinX
      pie={<Boton texto="Listo" variante="primario" grande onPress={p.onCerrar} estilo={e.listo} />}
    >
      <Text style={e.nota}>Son las que están creadas en OBS, con su nombre. Se usa en el próximo cambio de escena.</Text>
      <View accessibilityRole="radiogroup" style={e.lista}>
        {p.transiciones.map((x) => {
          const elegida = p.actual?.nombre === x.nombre;
          return (
            <Pressable
              key={x.nombre}
              accessibilityRole="radio"
              accessibilityLabel={x.fija ? `${x.nombre}, duración fija` : x.nombre}
              accessibilityState={{ checked: elegida }}
              onPress={() => p.onElegir(x.nombre)}
              style={[e.opcion, elegida && e.opcionElegida]}
            >
              <View style={[e.marca, elegida && e.marcaElegida]}>{elegida ? <Icono nombre="check" color={t.sobrePrimario} tamano={14} grosor={2.5} /> : null}</View>
              <Text style={e.nombre} numberOfLines={2}>
                {x.nombre}
              </Text>
              {x.fija ? <Text style={e.fija}>duración fija</Text> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={e.duracion}>
        <View style={e.duracionTextos}>
          <Text style={e.duracionTitulo}>Duración</Text>
          {ms === null ? <Text style={e.fija}>{p.actual?.fija ? 'duración fija' : 'OBS no la informa'}</Text> : null}
        </View>
        <Boton texto="−" etiqueta="Menos duración" grande desactivado={ms === null || ms <= DURACION.minMs} onPress={() => p.onDuracion(-1)} estilo={e.paso} />
        <Text style={[e.valor, ms === null && e.valorApagado]} accessibilityLiveRegion="polite">
          {ms === null ? '—' : textoDuracion(ms)}
        </Text>
        <Boton texto="+" etiqueta="Más duración" grande desactivado={ms === null || ms >= DURACION.maxMs} onPress={() => p.onDuracion(1)} estilo={e.paso} />
      </View>
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    nota: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.texto2 },
    lista: { gap: 8 },
    opcion: {
      minHeight: 52,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    opcionElegida: { borderColor: t.primario, borderWidth: 2, backgroundColor: t.primarioSuave },
    marca: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: t.linea2, alignItems: 'center', justifyContent: 'center' },
    marcaElegida: { borderColor: t.primario, backgroundColor: t.primario },
    nombre: { flex: 1, fontFamily: F.semi, fontSize: 16, lineHeight: 21, color: t.tinta },
    fija: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    duracion: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: t.linea, paddingTop: 12 },
    duracionTextos: { flex: 1 },
    duracionTitulo: { fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: t.tinta },
    paso: { width: 56, paddingHorizontal: 0 },
    valor: { minWidth: 58, textAlign: 'center', fontFamily: F.negrita, fontSize: 17, lineHeight: 22, color: t.tinta, fontVariant: ['tabular-nums'] },
    valorApagado: { color: t.suave },
    listo: { flex: 1 },
  }),
);
