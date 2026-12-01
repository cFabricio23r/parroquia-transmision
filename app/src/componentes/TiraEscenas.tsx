// Tira de escenas debajo de la vista previa (pantallas 2 y 3 del lienzo).
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Escena } from '../estado/transmision';
import Icono, { type NombreIcono } from './Icono';
import { F, M } from './tema';
import { crearEstilos, useTema } from './temaApp';

type EscenaDeTira = { id: Escena; nombre: string; icono: NombreIcono };

export const ESCENAS: EscenaDeTira[] = [
  { id: 'inicio', nombre: 'Inicio', icono: 'home' },
  { id: 'camara', nombre: 'Cámara', icono: 'video' },
  { id: 'portada', nombre: 'Portada', icono: 'star' },
  { id: 'avisos', nombre: 'Avisos', icono: 'megaphone' },
  // La oración de comunión espiritual, para quienes no pueden comulgar (2026-11-27).
  { id: 'comunion', nombre: 'Comunión', icono: 'cup' },
  // La pantalla de horarios de la parroquia (etapa 3).
  { id: 'horarios', nombre: 'Horarios', icono: 'clock' },
  { id: 'gracias', nombre: 'Gracias', icono: 'sparkle' },
  // Pantalla final (Tarea 9d): solo sale cuando se toca; al terminar se sigue pasando a Gracias.
  { id: 'produccion', nombre: 'Producción', icono: 'layers' },
];

/** Orden de la tira en Preparar (vertical). Es el mismo que En vivo, para que los botones no cambien de
 *  lugar entre las dos pantallas (decisión del 2026-11-06; el plan de la 9c ponía Cámara primero). */
export const ESCENAS_PREPARAR: EscenaDeTira[] = ESCENAS;

interface Props {
  escena: Escena;
  desactivada: boolean;
  onElegir: (escena: Escena) => void;
  /** Por defecto, el orden de En vivo. */
  escenas?: EscenaDeTira[];
  estilo?: StyleProp<ViewStyle>;
  /** Etiqueta para lectores de pantalla, delante del nombre (por defecto «Escena»). */
  prefijo?: string;
  /** En filas (Preparar en vertical): 4 botones por fila en vez de todos en una. */
  enFilas?: boolean;
  /** El ancho de la tira, si se sabe: si no entran botones de 44, se reparten por igual y nada se sale. */
  ancho?: number;
}

const HUECO = 3;
export const entranDe44 = (ancho: number, n: number): boolean => ancho >= n * 44 + (n - 1) * HUECO;

export default function TiraEscenas({ escena, desactivada, onElegir, escenas = ESCENAS, estilo, prefijo = 'Escena', enFilas = false, ancho }: Props) {
  const t = useTema();
  const e = usarEstilos();
  const justa = !enFilas && ancho !== undefined && !entranDe44(ancho, escenas.length);
  return (
    <View style={[medidas.tira, enFilas && medidas.tiraEnFilas, estilo]}>
      {escenas.map((x) => {
        const elegida = escena === x.id;
        return (
          <Pressable
            key={x.id}
            accessibilityRole="button"
            accessibilityLabel={`${prefijo} ${x.nombre}`}
            accessibilityState={{ selected: elegida, disabled: desactivada }}
            disabled={desactivada}
            onPress={() => onElegir(x.id)}
            style={[medidas.boton, e.boton, enFilas && medidas.botonEnFilas, justa && medidas.botonJusto, elegida && e.elegida, desactivada && e.apagado]}
          >
            <Icono nombre={x.icono} color={elegida ? t.primarioTexto : t.texto2} tamano={16} />
            {/* Con la letra del sistema grande, un nombre que no entra se achica; nunca por debajo de 11. */}
            <Text
              style={[e.texto, elegida && e.textoElegido]}
              numberOfLines={1}
              maxFontSizeMultiplier={justa ? 1 : 1.3}
              adjustsFontSizeToFit
              minimumFontScale={0.77}
            >
              {x.nombre}
            </Text>
            {elegida ? <View style={e.raya} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const medidas = StyleSheet.create({
  tira: { height: M.abajoAlto, flexDirection: 'row', gap: HUECO },
  // Cada botón ocupa lo que pide su nombre y reparte lo que sobra; nunca menos de 44 de ancho.
  boton: { flexGrow: 1, flexShrink: 1, minWidth: 44, minHeight: 44 },
  botonJusto: { flexBasis: 0, minWidth: 0 },
  // Dos filas de 4 (Preparar, parado, 2026-11-27): 22 % deja 4 por fila con los huecos, nunca 5.
  tiraEnFilas: { flexWrap: 'wrap', height: undefined, gap: 6 },
  botonEnFilas: { flexShrink: 0, flexBasis: '22%', flexGrow: 1, minHeight: 44 },
});

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    boton: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea,
      backgroundColor: t.superficie,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingHorizontal: 1,
    },
    elegida: { borderColor: t.primario, backgroundColor: t.primarioSuave, paddingBottom: 4 },
    texto: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: t.texto2 },
    textoElegido: { fontFamily: F.negrita, color: t.primarioTexto },
    raya: { position: 'absolute', bottom: 3, width: 18, height: 3, borderRadius: 2, backgroundColor: t.primario },
    apagado: { opacity: 0.5 },
  }),
);

/** Para las pruebas: el alto de la tira y el reparto de los botones. */
export const estilosTira = medidas;
