// Portada animada al abrir (P-splash-storyboard, 1,4 s). Va encima de la app ya montada y es siempre oscura.
// El primer cuadro es igual al splash del sistema (app.json): el Visor de 150 dp, centrado sobre el
// mismo fondo. De ahí la marca sube, late el punto, aparece el nombre y al pie, la autoría (TRAMOS).
// Un toque la salta al último cuadro. Con «reducir movimiento» se ve ese cuadro quieto. Cuándo se va lo
// decide App.tsx (fasePortada): la animación terminó o se tocó, y además el panel ya cargó.
// Todo se anima con Animated y el driver nativo (solo opacidad y transformaciones).
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Credito, MarcaPalabra, xmlVisor } from '../componentes/Marca';
import { TEMAS } from '../componentes/tema';
import { TemaFijo } from '../componentes/temaApp';
import { DURACION_ANIMACION_MS, SALIDA_MS, TRAMOS, animacionTerminada, type Tramo } from '../portada/portada';

/** Ancho del Visor en el splash del sistema (app.json, `imageWidth` de expo-splash-screen). */
const LADO = 150;
const ESCALA = LADO / 120;
// El punto rojo del Visor fino: centro (88, 32) y radio 7, en su cuadro de 120.
const PUNTO = { x: 88 * ESCALA, y: 32 * ESCALA, r: 7 * ESCALA };
const ANILLO_FINAL = 2.8;
const ANILLO_R = PUNTO.r * ANILLO_FINAL;

const CURVA = Easing.bezier(0.23, 1, 0.32, 1);
const O = TEMAS.oscuro;
const VISOR = xmlVisor(O, false, false);

interface Props {
  /** false: empieza a desvanecerse y, al terminar, deja de dibujarse. */
  visible: boolean;
  /** Barra de estado, recorte y navegación, en dp (los lee App). */
  zonas: { top: number; bottom: number; left: number; right: number };
  /** Se llama una sola vez, cuando ya no hay que esperar la animación (terminó, se tocó o no hay). */
  onTerminada: () => void;
}

/** Lo que se anima; cada pieza va de 0 (primer cuadro) a 1 (último). */
const PIEZAS = ['marca', 'latido', 'anillo', 'nombre', 'autoria'] as const;
type Pieza = (typeof PIEZAS)[number];

export default function Portada({ visible, zonas: z, onTerminada }: Props) {
  const opacidad = useRef(new Animated.Value(1)).current;
  const [montada, setMontada] = useState(true);
  const valores = useRef(
    Object.fromEntries(PIEZAS.map((p) => [p, new Animated.Value(0)])) as Record<Pieza, Animated.Value>,
  ).current;
  const animacion = useRef<Animated.CompositeAnimation | null>(null);
  const avisada = useRef(false);
  const alTerminar = useRef(onTerminada);
  alTerminar.current = onTerminada;

  const avisar = useCallback((e: { transcurridoMs: number; tocada: boolean; reducirMovimiento: boolean }) => {
    if (avisada.current || !animacionTerminada(e)) return;
    avisada.current = true;
    alTerminar.current();
  }, []);

  /** Deja todo en el último cuadro, sin animar. */
  const alFinal = useCallback(() => {
    animacion.current?.stop();
    for (const p of PIEZAS) valores[p].setValue(1);
  }, [valores]);

  // Arranca al montarse, que es cuando App esconde el splash del sistema (ya cargaron las fuentes).
  useEffect(() => {
    let vigente = true;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reducir) => {
        if (!vigente || avisada.current) return;
        if (reducir) {
          alFinal();
          avisar({ transcurridoMs: 0, tocada: false, reducirMovimiento: true });
          return;
        }
        animacion.current = Animated.parallel(
          PIEZAS.map((pieza) => {
            const tramo: Tramo = TRAMOS[pieza];
            return Animated.timing(valores[pieza], {
              toValue: 1,
              delay: tramo.desde,
              duration: tramo.hasta - tramo.desde,
              // El latido va y vuelve: con la curva, la ida ocuparía casi nada.
              easing: pieza === 'latido' ? Easing.inOut(Easing.quad) : CURVA,
              useNativeDriver: true,
            });
          }),
        );
        animacion.current.start();
        // El reloj de la regla es este, no el final de Animated (que no avisa si se detiene).
        reloj = setTimeout(
          () => avisar({ transcurridoMs: DURACION_ANIMACION_MS, tocada: false, reducirMovimiento: false }),
          DURACION_ANIMACION_MS,
        );
      });
    return () => {
      vigente = false;
      if (reloj) clearTimeout(reloj);
      animacion.current?.stop();
    };
  }, [alFinal, avisar, valores]);

  useEffect(() => {
    if (visible) return;
    Animated.timing(opacidad, { toValue: 0, duration: SALIDA_MS, useNativeDriver: true }).start(() => setMontada(false));
  }, [visible, opacidad]);

  const saltar = useCallback(() => {
    alFinal();
    avisar({ transcurridoMs: 0, tocada: true, reducirMovimiento: false });
  }, [alFinal, avisar]);

  if (!montada) return null;

  const v = valores;
  const entre = (a: number, b: number) => ({ inputRange: [0, 1], outputRange: [a, b] });

  return (
    <TemaFijo tema="oscuro">
      <Animated.View
        style={[StyleSheet.absoluteFill, estilos.base, { opacity: opacidad }]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={saltar}
          accessibilityRole="button"
          accessibilityLabel="Parroquia en Vivo. Cargando."
          accessibilityHint="Toca para saltar la presentación."
        >
          <Animated.View
            style={[
              estilos.visor,
              { transform: [{ translateY: v.marca.interpolate(entre(0, -56)) }, { scale: v.marca.interpolate(entre(1, 0.86)) }] },
            ]}
          >
            <SvgXml xml={VISOR} width={LADO} height={LADO} />
            <Animated.View
              style={[
                estilos.anillo,
                {
                  opacity: v.anillo.interpolate({ inputRange: [0, 0.001, 1], outputRange: [0, 0.9, 0] }),
                  transform: [{ scale: v.anillo.interpolate(entre(1 / ANILLO_FINAL, 1)) }],
                },
              ]}
            />
            <Animated.View
              style={[
                estilos.punto,
                { transform: [{ scale: v.latido.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.3, 1] }) }] },
              ]}
            />
          </Animated.View>
          <Animated.View
            style={[
              estilos.nombre,
              { left: z.left, right: z.right, opacity: v.nombre, transform: [{ translateY: v.nombre.interpolate(entre(8, 0)) }] },
            ]}
          >
            <MarcaPalabra tamano={32} />
          </Animated.View>
          <Animated.View style={[estilos.autoria, { bottom: 20 + z.bottom, left: z.left + 16, right: z.right + 16, opacity: v.autoria }]}>
            <Credito />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </TemaFijo>
  );
}

const estilos = StyleSheet.create({
  base: { backgroundColor: O.fondo, overflow: 'hidden' },
  visor: { position: 'absolute', left: '50%', top: '50%', width: LADO, height: LADO, marginLeft: -LADO / 2, marginTop: -LADO / 2 },
  punto: {
    position: 'absolute',
    left: PUNTO.x - PUNTO.r,
    top: PUNTO.y - PUNTO.r,
    width: PUNTO.r * 2,
    height: PUNTO.r * 2,
    borderRadius: PUNTO.r,
    backgroundColor: O.vivo,
  },
  anillo: {
    position: 'absolute',
    left: PUNTO.x - ANILLO_R,
    top: PUNTO.y - ANILLO_R,
    width: ANILLO_R * 2,
    height: ANILLO_R * 2,
    borderRadius: ANILLO_R,
    borderWidth: 3,
    borderColor: O.vivo,
  },
  nombre: { position: 'absolute', top: '50%', marginTop: 24, alignItems: 'center' },
  autoria: { position: 'absolute', alignItems: 'center' },
});
