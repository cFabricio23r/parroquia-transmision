// «¿Terminar?» (tablero P-terminar). Despacha terminar_con_gracias, seguir o terminar_ahora.
import { StyleSheet, Text, View } from 'react-native';

import Boton from '../componentes/Boton';
import Hoja from '../componentes/Hoja';
import { F } from '../componentes/tema';
import { crearEstilos } from '../componentes/temaApp';
import { formatoDuracion } from '../estado/formato';

interface Props {
  visible: boolean;
  segundos: number;
  /** Segundos que faltan si ya corre la cuenta de Gracias; null si no. */
  cuentaFinal: number | null;
  onGracias: () => void;
  onSeguir: () => void;
  onAhora: () => void;
  /** Cerrar sin elegir (✕ o el botón Atrás del celular). */
  onCerrar: () => void;
}

export default function ConfirmarTerminar(p: Props) {
  const e = usarEstilos();
  const enCuenta = p.cuentaFinal !== null && p.cuentaFinal > 0;
  return (
    <Hoja
      visible={p.visible}
      tipo="centro"
      titulo={enCuenta ? `Termina en ${p.cuentaFinal} s` : '¿Terminar la transmisión?'}
      onCerrar={p.onCerrar}
      sinX
    >
      <Text style={e.texto}>
        {enCuenta ? (
          'Se está mostrando «Gracias». Puedes seguir transmitiendo o cortar ya.'
        ) : (
          <>
            Lleva <Text style={e.fuerte}>{formatoDuracion(p.segundos)}</Text> al aire. Después de terminar no se puede volver a la misma transmisión.
          </>
        )}
      </Text>
      {enCuenta ? null : (
        <Boton variante="primario" grande etiqueta="Mostrar «Gracias» y terminar en 10 s" onPress={p.onGracias} estilo={e.gracias}>
          <Text style={e.graciasTexto}>Mostrar «Gracias» y terminar en 10 s</Text>
          <Text style={e.graciasSub}>Recomendado · puedes cancelar durante esos 10 s</Text>
        </Boton>
      )}
      <View style={e.fila}>
        <Boton texto="Seguir transmitiendo" grande onPress={p.onSeguir} estilo={e.mitad} />
        <Boton texto="Terminar ahora" grande icono="stop" variante="peligro" onPress={p.onAhora} estilo={e.mitad} />
      </View>
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    texto: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.texto2 },
    fuerte: { fontFamily: F.negrita, color: t.tinta },
    gracias: { minHeight: 60 },
    graciasTexto: { fontFamily: F.semi, fontSize: 16, lineHeight: 20, color: t.sobrePrimario, textAlign: 'center' },
    graciasSub: { fontFamily: F.medio, fontSize: 12, lineHeight: 16, color: t.sobrePrimario, textAlign: 'center' },
    fila: { flexDirection: 'row', gap: 8 },
    mitad: { flex: 1, paddingHorizontal: 8 },
  }),
);
