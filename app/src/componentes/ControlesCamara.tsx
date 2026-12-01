// Zoom y pantalla completa, encima de la vista previa al aire (Tarea 9g).
// Pellizcar la vista hace zoom; los botones − y + van de a 0,5× y «1×» vuelve al inicio.
// En pantalla completa van en una cápsula arriba, con EN VIVO, el reloj, los fps y la batería.
// Mientras empieza (P-cuenta) queda solo el micrófono: la vista previa está tapada.
import { memo, useMemo, useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import type { Fase } from '../estado/transmision';
import { formatoBateria, formatoFps, formatoReloj, fpsBajo } from '../estado/formato';
import { etiquetaZoom, limitarZoom, zoomPellizco, zoomSiguiente, type RangoZoom } from '../estado/zoom';
import Icono from './Icono';
import Pastilla from './Pastilla';
import { F, SOBRE, TEMAS } from './tema';

interface Props {
  /** null: el celular no informó zoom; no se muestran los botones ni se puede pellizcar. */
  rango: RangoZoom | null;
  zoom: number;
  onZoom: (zoom: number) => void;
  completa: boolean;
  onCompleta: (completa: boolean) => void;
  fase: Fase;
  segundos: number;
  fps: number | null;
  /** De 0 a 1; null si no se sabe. Se ve en pantalla completa. */
  bateria?: number | null;
  /** Micrófono silenciado (2026-11-27). */
  silenciado: boolean;
  onSilenciar: (si: boolean) => void;
}

function distancia(e: GestureResponderEvent): number {
  const [a, b] = e.nativeEvent.touches;
  if (!a || !b) return Number.NaN;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

const dosDedos = (e: GestureResponderEvent) => e.nativeEvent.touches.length >= 2;

function ControlesCamaraBase(p: Props) {
  // El responder se arma una vez; lee lo actual por ref.
  const actual = useRef(p);
  actual.current = p;
  const inicio = useRef({ dist: Number.NaN, zoom: 1 });

  const pellizco = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: dosDedos,
        onMoveShouldSetPanResponder: dosDedos,
        onPanResponderGrant: (e) => {
          inicio.current = { dist: distancia(e), zoom: actual.current.zoom };
        },
        onPanResponderMove: (e) => {
          const { rango, onZoom } = actual.current;
          if (!rango || !dosDedos(e)) return;
          // Si el segundo dedo llegó después, la distancia de inicio se toma ahora.
          if (!Number.isFinite(inicio.current.dist)) {
            inicio.current = { dist: distancia(e), zoom: actual.current.zoom };
            return;
          }
          onZoom(zoomPellizco(inicio.current.zoom, inicio.current.dist, distancia(e), rango));
        },
        onPanResponderRelease: () => {
          inicio.current = { dist: Number.NaN, zoom: actual.current.zoom };
        },
        onPanResponderTerminate: () => {
          inicio.current = { dist: Number.NaN, zoom: actual.current.zoom };
        },
      }),
    [],
  );

  const { zoom } = p;
  const empezando = p.fase === 'iniciando';
  const rango = empezando ? null : p.rango;
  const reconectando = p.fase === 'reconectando';
  const fps = reconectando ? null : p.fps;
  const bateria = formatoBateria(p.bateria);
  const etiquetaEstado = p.fase === 'terminando' ? 'TERMINANDO' : reconectando ? 'RECONECTANDO' : 'EN VIVO';

  const microfono = (
    <Pressable
      key="microfono"
      accessibilityRole="button"
      accessibilityLabel={p.silenciado ? 'Activar el micrófono' : 'Silenciar el micrófono'}
      accessibilityState={{ selected: p.silenciado }}
      onPress={() => p.onSilenciar(!p.silenciado)}
      style={({ pressed }) => [estilos.boton, p.silenciado && estilos.mudo, pressed && estilos.apretado]}
    >
      <Icono nombre="mic" color={p.silenciado ? '#FFFFFF' : SOBRE.texto} />
      {p.silenciado ? <View style={estilos.tachado} /> : null}
    </Pressable>
  );
  const pantallaCompleta = (
    <Pressable
      key="completa"
      accessibilityRole="button"
      accessibilityLabel={p.completa ? 'Salir de pantalla completa' : 'Pantalla completa'}
      onPress={() => p.onCompleta(!p.completa)}
      style={({ pressed }) => [estilos.boton, pressed && estilos.apretado]}
    >
      <Icono nombre={p.completa ? 'x' : 'monitor'} color={SOBRE.texto} />
    </Pressable>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {rango ? <View style={StyleSheet.absoluteFill} {...pellizco.panHandlers} /> : null}

      {p.completa ? (
        <View style={estilos.filaCapsula} pointerEvents="box-none">
          <View style={estilos.capsula}>
            <Pastilla tipo={reconectando ? 'aviso' : 'vivo'} etiqueta={etiquetaEstado} detalle={formatoReloj(p.segundos)} sobreVideo />
            <View style={estilos.dato} accessible accessibilityLabel={`Video ${formatoFps(fps)}${fpsBajo(fps) ? ', bajo' : ''}`}>
              <Icono nombre={fpsBajo(fps) ? 'alert' : 'video'} color={fpsBajo(fps) ? SOBRE.avisoTexto : TEMAS.oscuro.texto2} tamano={14} />
              <Text style={[estilos.datoTexto, fpsBajo(fps) && estilos.datoAviso]} maxFontSizeMultiplier={1.3}>
                {formatoFps(fps)}
              </Text>
            </View>
            {bateria ? (
              <View style={estilos.dato} accessible accessibilityLabel={`Batería ${bateria}`}>
                <Icono nombre="battery" color={TEMAS.oscuro.texto2} tamano={16} />
                <Text style={estilos.datoTexto} maxFontSizeMultiplier={1.3}>
                  {bateria}
                </Text>
              </View>
            ) : null}
            {p.silenciado ? (
              <Text style={estilos.sinSonido} maxFontSizeMultiplier={1.3}>
                SIN SONIDO
              </Text>
            ) : null}
            {microfono}
            {pantallaCompleta}
          </View>
        </View>
      ) : (
        <View style={estilos.arriba} pointerEvents="box-none">
          {microfono}
          {empezando ? null : pantallaCompleta}
        </View>
      )}

      {rango ? (
        <View style={estilos.zoom}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Alejar"
            onPress={() => p.onZoom(zoomSiguiente(zoom, rango, -1))}
            style={({ pressed }) => [estilos.zoomBoton, pressed && estilos.apretado]}
          >
            <Text style={estilos.signo} maxFontSizeMultiplier={1.3}>−</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Zoom ${etiquetaZoom(zoom)}. Tocar para volver a 1×`}
            onPress={() => p.onZoom(limitarZoom(1, rango))}
            style={({ pressed }) => [estilos.zoomBoton, estilos.nivel, pressed && estilos.apretado]}
          >
            <Text style={estilos.nivelTexto} maxFontSizeMultiplier={1.3}>{etiquetaZoom(zoom)}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Acercar"
            onPress={() => p.onZoom(zoomSiguiente(zoom, rango, 1))}
            style={({ pressed }) => [estilos.zoomBoton, pressed && estilos.apretado]}
          >
            <Text style={estilos.signo} maxFontSizeMultiplier={1.3}>+</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Los controles van pegados al borde derecho, lejos de las esquinas donde va lo que sale al aire.
  arriba: { position: 'absolute', top: 30, right: 16, flexDirection: 'row', gap: 8 },
  boton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: SOBRE.fondo,
    borderWidth: 1,
    borderColor: SOBRE.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apretado: { transform: [{ scale: 0.97 }] },
  mudo: { backgroundColor: TEMAS.oscuro.vivoChip, borderColor: TEMAS.oscuro.vivoChip },
  // Silenciado se nota también por la forma, no solo por el rojo.
  tachado: { position: 'absolute', width: 26, height: 2, backgroundColor: '#FFFFFF', transform: [{ rotate: '-45deg' }] },
  filaCapsula: { position: 'absolute', top: 50, left: 0, right: 0, alignItems: 'center' },
  capsula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: 12,
    backgroundColor: SOBRE.fondoFirme,
    borderWidth: 1,
    borderColor: SOBRE.borde,
  },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  datoTexto: { fontFamily: F.medio, fontSize: 12, color: TEMAS.oscuro.texto2 },
  datoAviso: { fontFamily: F.semi, color: SOBRE.avisoTexto },
  sinSonido: {
    fontFamily: F.negrita,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: TEMAS.oscuro.vivoChip,
    color: '#FFFFFF',
  },
  zoom: {
    position: 'absolute',
    right: 16,
    bottom: 66,
    flexDirection: 'row',
    borderRadius: 8,
    backgroundColor: SOBRE.fondo,
    borderWidth: 1,
    borderColor: SOBRE.borde,
  },
  zoomBoton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  nivel: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: SOBRE.borde },
  signo: { fontFamily: F.negrita, fontSize: 18, color: SOBRE.texto },
  nivelTexto: { fontFamily: F.negrita, fontSize: 14, color: SOBRE.texto },
});

// Memoizado: solo se redibuja si cambian sus props (el reloj entra solo en pantalla completa).
export default memo(ControlesCamaraBase);
