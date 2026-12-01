// El botón del diseño: 44 dp (52 grande), con ícono opcional.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import Icono, { type NombreIcono } from './Icono';
import { crearEstilos, useTema } from './temaApp';
import { F } from './tema';

export type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro' | 'vivo';

interface Props {
  texto?: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  iconoDespues?: NombreIcono;
  grande?: boolean;
  desactivado?: boolean;
  /** El nombre accesible si no es el texto. Obligatorio sin texto. */
  etiqueta?: string;
  ayuda?: string;
  estilo?: StyleProp<ViewStyle>;
  /** En vez de texto: varias líneas. */
  children?: ReactNode;
}

export default function Boton(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const v = p.variante ?? 'secundario';
  const color = { primario: t.sobrePrimario, secundario: t.tinta, fantasma: t.primarioTexto, peligro: t.peligro, vivo: '#FFFFFF' }[v];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.etiqueta ?? p.texto}
      accessibilityHint={p.ayuda}
      accessibilityState={{ disabled: p.desactivado === true }}
      disabled={p.desactivado}
      onPress={p.onPress}
      style={({ pressed }) => [
        e.boton,
        e[v],
        p.grande && e.grande,
        !p.texto && !p.children && e.soloIcono,
        p.estilo,
        pressed && e.apretado,
        p.desactivado && e.apagado,
      ]}
    >
      {p.icono ? <Icono nombre={p.icono} color={color} tamano={p.grande ? 20 : 18} /> : null}
      {p.texto ? (
        <Text style={[e.texto, p.grande && e.textoGrande, { color }]} numberOfLines={2}>
          {p.texto}
        </Text>
      ) : null}
      {p.children ? <View style={e.hijos}>{p.children}</View> : null}
      {p.iconoDespues ? <Icono nombre={p.iconoDespues} color={color} tamano={18} /> : null}
    </Pressable>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    boton: {
      minHeight: 44,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    grande: { minHeight: 52, paddingHorizontal: 20 },
    soloIcono: { width: 44, paddingHorizontal: 0 },
    primario: { backgroundColor: t.primario },
    secundario: { borderColor: t.linea2 },
    fantasma: { paddingHorizontal: 8 },
    peligro: { borderColor: t.peligroLinea, backgroundColor: t.superficie },
    vivo: { backgroundColor: t.vivoChip },
    apretado: { transform: [{ scale: 0.97 }] },
    apagado: { opacity: 0.45 },
    texto: { fontFamily: F.semi, fontSize: 14, lineHeight: 18, flexShrink: 1, textAlign: 'center' },
    textoGrande: { fontSize: 16, lineHeight: 20 },
    hijos: { flexShrink: 1 },
  }),
);
