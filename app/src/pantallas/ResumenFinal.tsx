// «Transmisión terminada» (tableros P-fin-subiendo y P-fin-sin-red): lo que quedó anotado y si ya se subió.
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Boton from '../componentes/Boton';
import Hoja from '../componentes/Hoja';
import Icono from '../componentes/Icono';
import { F } from '../componentes/tema';
import { crearEstilos, useTema } from '../componentes/temaApp';
import type { EstadoTransmision } from '../estado/transmision';
import type { AlmacenReportes } from '../reportes/almacen';
import {
  ESTADOS_SUBIDA,
  textoBateriaReporte,
  textoDuracion,
  textoRotulos,
  textoSenal,
  textoTitulo,
  type EstadoSubida,
} from '../reportes/textos';
import type { Reporte } from '../reportes/tipos';

interface Props {
  reporte: Reporte;
  hayRed: boolean;
  almacen: Pick<AlmacenReportes, 'esperar' | 'leerCola' | 'final' | 'suscribir'>;
  subir(): Promise<unknown>;
  onListo(): void;
}

/** Solo al terminar de verdad, con el reporte de esta parroquia y sin nada más encima. */
export function resumenALaVista(d: {
  fase: EstadoTransmision['fase'];
  reporte: Reporte | null;
  parroquiaId: string;
  conPortada: boolean;
  enAjustes: boolean;
  cerroFb: boolean;
}): boolean {
  return d.fase === 'terminado' && d.reporte?.parroquiaId === d.parroquiaId && !d.conPortada && !d.enAjustes && !d.cerroFb;
}

const ICONOS = { subiendo: 'upload', subido: 'check', sinRed: 'wifioff', fallo: 'alert', rechazado: 'alert' } as const;

/** Sigue si la base ya aceptó el reporte, y lo intenta subir al mostrarse y al cambiar la red. */
function useSubida(p: Props): { estado: EstadoSubida; fallo: boolean; intentar(): void } {
  const { almacen, subir, hayRed } = p;
  const id = p.reporte.id;
  const subirRef = useRef(subir);
  subirRef.current = subir;
  const vivo = useRef(true);
  const [final, setFinal] = useState(almacen.final(id));
  // Todavía no se miró.
  const [mirado, setMirado] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const enVuelo = useRef(0);

  const mirar = useCallback(async () => {
    await almacen.esperar();
    const f = almacen.final(id);
    if (vivo.current) {
      setFinal(f);
      setMirado(true);
    }
    return f;
  }, [almacen, id]);

  const intentar = useCallback(async () => {
    enVuelo.current += 1;
    setSubiendo(true);
    try {
      await almacen.esperar();
      await subirRef.current();
    } catch {
      // Sigue en la cola: se ve abajo.
    }
    const f = await mirar();
    enVuelo.current -= 1;
    if (!vivo.current || enVuelo.current > 0) return;
    setSubiendo(false);
    if (f === null) setFallo(true);
  }, [almacen, mirar]);

  useEffect(() => {
    vivo.current = true;
    const dejar = almacen.suscribir(() => void mirar());
    return () => {
      vivo.current = false;
      dejar();
    };
  }, [almacen, mirar]);

  useEffect(() => {
    void intentar();
  }, [intentar, hayRed]);

  const estado: EstadoSubida = final ?? (subiendo || !mirado ? 'subiendo' : hayRed ? 'fallo' : 'sinRed');
  return { estado, fallo, intentar: () => void intentar() };
}

export default function ResumenFinal(p: Props) {
  const e = usarEstilos();
  const t = useTema();
  const { estado, fallo, intentar } = useSubida(p);
  const r = p.reporte.resumen;
  const datos: [string, string][] = [
    ['Duración', textoDuracion(r.duracionSeg)],
    ['Rótulos', textoRotulos(r.rotulos)],
    ['Señal', textoSenal(r.cortes)],
    ['Batería', textoBateriaReporte(r.bateria)],
  ];
  const aviso = estado !== 'subiendo' && estado !== 'subido';
  return (
    <Hoja
      visible
      tipo="centro"
      titulo="Transmisión terminada"
      subtitulo={textoTitulo(p.reporte)}
      onCerrar={p.onListo}
      sinX
      pie={<Boton variante="primario" grande texto="Listo" onPress={p.onListo} estilo={e.listo} />}
    >
      <View style={e.datos}>
        {datos.map(([k, v]) => (
          <View key={k} style={e.dato} accessible accessibilityLabel={`${k}: ${v}`}>
            <Text style={e.clave}>{k}</Text>
            <Text style={e.valor}>{v}</Text>
          </View>
        ))}
      </View>
      {r.recortado ? <Text style={e.nota}>Se anotó solo el comienzo.</Text> : null}
      <View style={[e.estado, aviso && e.estadoAviso]}>
        <Icono nombre={ICONOS[estado]} color={aviso ? t.aviso : estado === 'subido' ? t.bien : t.suave} tamano={18} />
        <Text style={e.estadoTexto} accessibilityLiveRegion="polite">
          {ESTADOS_SUBIDA[estado]}
        </Text>
      </View>
      {(estado === 'subiendo' || estado === 'sinRed' || estado === 'fallo') && fallo ? (
        <Boton grande icono="refresh" texto="Intentar ahora" desactivado={estado === 'subiendo'} onPress={intentar} />
      ) : null}
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    datos: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: t.linea, borderRadius: 12, paddingVertical: 4 },
    dato: { flexGrow: 1, flexBasis: '45%', paddingHorizontal: 14, paddingVertical: 8, gap: 2 },
    clave: { fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase', color: t.suave },
    valor: { fontFamily: F.negrita, fontSize: 18, lineHeight: 24, color: t.tinta, fontVariant: ['tabular-nums'] },
    nota: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.texto2 },
    estado: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    estadoAviso: { alignItems: 'flex-start', borderWidth: 1, borderColor: t.avisoLinea, borderRadius: 8, padding: 12 },
    estadoTexto: { flex: 1, fontFamily: F.medio, fontSize: 14, lineHeight: 20, color: t.texto2 },
    listo: { flex: 1 },
  }),
);
