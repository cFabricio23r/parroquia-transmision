// «¿Desde qué parroquia vas a transmitir?» (P-elegir), con el celular parado. De cada parroquia solo se
// sabe el nombre: ni lugar, ni rol, ni próxima transmisión, ni logo, así que no se dibujan.
import { useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Boton from '../../componentes/Boton';
import Icono from '../../componentes/Icono';
import { MarcaPalabra, Visor } from '../../componentes/Marca';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { F } from '../../componentes/tema';
import type { ControlSesion } from '../../sesion/control';
import Marco, { NotaError } from './Marco';
import { TEXTOS, textoContinuar, textoElegir } from './textos';

export default function ElegirParroquia({ control }: { control: ControlSesion }) {
  const t = useTema();
  const e = usarEstilos();
  const estado = useSyncExternalStore(control.tienda.suscribir, control.tienda.obtener);
  const [elegida, setElegida] = useState<string | null>(estado.parroquia?.id ?? null);
  const [ocupado, setOcupado] = useState(false);

  const lista = estado.parroquias;
  const seleccion = lista.find((p) => p.id === elegida) ?? null;

  async function continuar() {
    if (!seleccion || ocupado) return;
    setOcupado(true);
    try {
      await control.elegir(seleccion);
    } finally {
      setOcupado(false);
    }
  }

  async function reintentar() {
    if (ocupado) return;
    setOcupado(true);
    try {
      await control.revisar();
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Marco arriba={20}>
      <View style={e.marca}>
        <Visor tamano={28} />
        <MarcaPalabra tamano={19} />
      </View>
      <View style={e.cabeza}>
        <Text accessibilityRole="header" style={e.titulo}>
          {TEXTOS.elegir.titulo}
        </Text>
        {lista.length > 0 ? <Text style={e.subtitulo}>{textoElegir(lista.length)}</Text> : null}
      </View>

      <NotaError texto={lista.length === 0 ? TEXTOS.elegir.sinRed : null} />
      {lista.length > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={TEXTOS.elegir.grupo} style={e.grupo}>
          {lista.map((p) => {
            const marcada = p.id === elegida;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityLabel={p.nombre}
                accessibilityState={{ checked: marcada, disabled: ocupado }}
                disabled={ocupado}
                onPress={() => setElegida(p.id)}
                style={[e.opcion, marcada && e.opcionMarcada]}
              >
                <View style={e.emblema}>
                  <Icono nombre="church" color={t.suave} tamano={18} />
                </View>
                <Text style={e.nombre}>{p.nombre}</Text>
                <View style={[e.circulo, marcada && e.circuloMarcado]}>
                  {marcada ? <Icono nombre="check" color={t.sobrePrimario} tamano={14} grosor={3} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={e.empuje} />
      {lista.length > 0 ? (
        <Boton
          variante="primario"
          grande
          texto={textoContinuar(seleccion?.nombre ?? null)}
          desactivado={!seleccion || ocupado}
          onPress={() => void continuar()}
          estilo={e.continuar}
        />
      ) : (
        <Boton
          variante="primario"
          grande
          texto={TEXTOS.elegir.reintentar}
          desactivado={ocupado}
          onPress={() => void reintentar()}
          estilo={e.continuar}
        />
      )}
    </Marco>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    cabeza: { gap: 8, paddingTop: 32, paddingBottom: 20 },
    titulo: { fontFamily: F.titulo, fontSize: 28, lineHeight: 34, letterSpacing: -0.4, color: t.tinta },
    subtitulo: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.suave },
    grupo: { gap: 10 },
    opcion: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 84,
      paddingVertical: 12,
      paddingHorizontal: 13,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea,
      backgroundColor: t.superficie,
    },
    opcionMarcada: { borderWidth: 2, paddingHorizontal: 12, borderColor: t.primario, backgroundColor: t.primarioSuave },
    emblema: {
      width: 52,
      height: 36,
      borderRadius: 4,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: t.linea2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nombre: { flex: 1, fontFamily: F.negrita, fontSize: 16, lineHeight: 20, color: t.tinta },
    circulo: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: t.linea2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circuloMarcado: { backgroundColor: t.primario, borderColor: t.primario },
    empuje: { flexGrow: 1, minHeight: 20 },
    continuar: { minHeight: 56, marginBottom: 20 },
  }),
);
