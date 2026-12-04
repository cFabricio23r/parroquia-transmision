// El control de OBS: las escenas que tiene el OBS de la PC, con sus nombres y en su orden, y la
// transición. Un toque pasa la escena al aire. Solo dibuja el estado que le dan: no sabe de sockets.
// Debajo, los rótulos del panel de la PC: el celular los pide y el panel los pone.
// Sin campos de texto y sin botón para iniciar o terminar: eso se hace en OBS, en la PC.
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Boton from '../../componentes/Boton';
import Hoja from '../../componentes/Hoja';
import Icono from '../../componentes/Icono';
import Pastilla from '../../componentes/Pastilla';
import { F } from '../../componentes/tema';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import type { EstadoCliente, FalloConexion } from '../../obs/cliente';
import { enPausa, textoDuracion, type EstadoControl } from '../../obs/estadoControl';
import type { EstadoRotulos, RotuloPanel } from '../../obs/rotulosPanel';
import HojaTransicion from './HojaTransicion';

interface Props {
  cliente: EstadoCliente;
  control: EstadoControl;
  onEscena: (nombre: string) => void;
  onTransicion: (nombre: string) => void;
  onDuracion: (sentido: 1 | -1) => void;
  /** Los rótulos del panel de la PC, tal como el panel los manda. */
  rotulos: EstadoRotulos;
  onRotulo: (id: string) => void;
  onSiguienteRotulo: () => void;
  onOcultarRotulo: () => void;
  /** La ventana está acostada y es ancha: dos columnas. */
  horizontal?: boolean;
  /** Vuelve a Preparar sin borrar nada. */
  onVolver: () => void;
  /** Ya confirmado: borra los datos guardados. */
  onDesconectar: () => void;
  onEscanear: () => void;
  onCorregir: () => void;
}

const FALLOS: Record<Exclude<FalloConexion, 'cortada'>, string> = {
  clave: 'La contraseña no coincide con la de OBS. Escanea el código otra vez.',
  inalcanzable: 'No se encuentra el OBS de la PC. Revisa que OBS esté abierto, con el servidor WebSocket habilitado, y que el celular esté en el mismo wifi.',
  obs_viejo: 'Este OBS es muy viejo para el control. Actualiza OBS en la PC.',
};

export default function ControlObs(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const [hoja, setHoja] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const c = p.control;
  const listo = p.cliente.fase === 'conectado' && c.cargado;
  const pausa = enPausa(c);

  // El botón Atrás de Android vuelve a Preparar; no cierra la app ni borra nada.
  const { onVolver } = p;
  useEffect(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      onVolver();
      return true;
    });
    return () => s.remove();
  }, [onVolver]);
  // Si se pierde la conexión con la hoja abierta, se cierra: sus datos ya no valen.
  useEffect(() => {
    if (!listo) setHoja(false);
  }, [listo]);

  const escenas = !listo ? null : (
    <>
      <Text style={e.ceja} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">
        {c.escenas.length === 0
          ? 'Escenas de OBS'
          : `Escenas de OBS · ${c.escenas.length} · ${pausa ? 'en pausa mientras cambia' : 'un toque la pasa al aire'}`}
      </Text>
      {c.escenas.length === 0 ? <Text style={e.vacio}>OBS no tiene escenas todavía.</Text> : null}
      <View style={e.escenas}>
        {c.escenas.map((x) => {
          const alAire = x.nombre === c.alAire;
          const pasando = x.nombre === c.pasandoA;
          const apagada = pausa && !pasando && !alAire;
          return (
            <Pressable
              key={x.nombre}
              accessibilityRole="button"
              accessibilityLabel={`Escena ${x.numero}: ${x.nombre}${alAire ? ', al aire' : pasando ? ', pasando' : ''}`}
              accessibilityState={{ selected: alAire, disabled: pausa, busy: pasando }}
              disabled={pausa}
              onPress={() => p.onEscena(x.nombre)}
              android_ripple={{ color: t.linea2 }}
              style={[e.escena, alAire && e.escenaAlAire, pasando && e.escenaPasando, apagada && e.apagado]}
            >
              <View style={[e.numero, alAire && e.numeroAlAire, pasando && e.numeroPasando]}>
                <Text style={[e.numeroTexto, (alAire || pasando) && e.numeroTextoFuerte]} maxFontSizeMultiplier={1.2}>
                  {x.numero}
                </Text>
              </View>
              <View style={e.escenaTextos}>
                <Text style={e.escenaNombre} numberOfLines={2} maxFontSizeMultiplier={1.3}>
                  {x.nombre}
                </Text>
                {alAire ? <Text style={e.marcaAlAire}>AL AIRE</Text> : pasando ? <Text style={e.marcaPasando}>PASANDO…</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      {c.transicion ? (
        <View style={[e.tarjeta, pausa && e.tarjetaPausa]}>
          <View style={e.tarjetaTextos}>
            {pausa ? (
              <>
                <Text style={e.tarjetaTitulo}>{`Pasando con ${c.transicion.nombre}`}</Text>
                <Text style={e.tarjetaDetalle} numberOfLines={2}>{`A «${c.pasandoA}»… espera un momento`}</Text>
              </>
            ) : (
              <>
                <Text style={e.tarjetaCeja}>Transición de OBS</Text>
                <Text style={e.tarjetaTitulo} numberOfLines={2}>
                  {c.transicion.nombre}
                </Text>
                <Text style={e.tarjetaDetalle}>
                  {c.transicion.fija ? 'duración fija' : c.transicion.duracionMs === null ? '' : textoDuracion(c.transicion.duracionMs)}
                </Text>
              </>
            )}
          </View>
          <Boton texto="Cambiar" etiqueta="Cambiar la transición" grande desactivado={pausa} onPress={() => setHoja(true)} />
        </View>
      ) : null}
    </>
  );
  const rotulos = <Rotulos rotulos={p.rotulos} onRotulo={p.onRotulo} onSiguiente={p.onSiguienteRotulo} onOcultar={p.onOcultarRotulo} />;
  const pie = (
    <View style={e.pie}>
      {listo ? <Text style={e.pieTexto}>Para terminar la transmisión, usa OBS en la PC.</Text> : null}
      <Boton texto="Desconectar" variante="fantasma" grande onPress={() => setConfirmar(true)} />
    </View>
  );

  return (
    <View style={e.raiz}>
      <View style={e.barra}>
        <Boton icono="x" etiqueta="Volver a Preparar" grande onPress={p.onVolver} estilo={e.volver} />
        <View style={e.barraTextos}>
          <Text accessibilityRole="header" style={e.titulo} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            OBS · PC
          </Text>
          <Text style={e.subtitulo} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            Control de OBS · mismo wifi
          </Text>
        </View>
        {!listo ? null : c.transmision.activa ? (
          <Pastilla tipo="vivo" etiqueta="EN VIVO" detalle={c.transmision.tiempo ?? undefined} />
        ) : (
          <Pastilla tipo="aviso" etiqueta="Sin transmitir" />
        )}
      </View>

      {p.horizontal && listo ? (
        // Acostado: escenas a la izquierda y rótulos a la derecha, cada columna con su propio desplazamiento.
        <View style={e.columnas}>
          <ScrollView testID="columna-escenas" style={e.columnaEscenas} contentContainerStyle={e.cuerpoDentro}>
            {escenas}
            {pie}
          </ScrollView>
          <ScrollView testID="columna-rotulos" style={e.columnaRotulos} contentContainerStyle={e.cuerpoDentro}>
            {rotulos}
          </ScrollView>
        </View>
      ) : (
      <ScrollView style={e.cuerpo} contentContainerStyle={e.cuerpoDentro}>
        {p.cliente.fase === 'sin_conexion' ? (
          <SinConexion fallo={p.cliente.fallo} intento={p.cliente.intento} onEscanear={p.onEscanear} onCorregir={p.onCorregir} />
        ) : !listo ? (
          <View style={e.aviso} accessibilityLiveRegion="polite">
            <Icono nombre="wifi" color={t.suave} tamano={28} />
            <Text style={e.avisoTitulo}>Conectando con OBS…</Text>
          </View>
        ) : (
          <>
            {escenas}
            {rotulos}
          </>
        )}

        {pie}
      </ScrollView>
      )}

      <HojaTransicion
        visible={hoja && listo}
        transiciones={c.transiciones}
        actual={c.transicion}
        onElegir={p.onTransicion}
        onDuracion={p.onDuracion}
        onCerrar={() => setHoja(false)}
      />
      <Hoja
        visible={confirmar}
        tipo="centro"
        titulo="¿Desconectar este celular de OBS?"
        onCerrar={() => setConfirmar(false)}
        sinX
        pie={
          <>
            <Boton texto="Cancelar" grande onPress={() => setConfirmar(false)} estilo={e.mitad} />
            <Boton
              texto="Desconectar"
              etiqueta="Sí, desconectar"
              variante="peligro"
              grande
              onPress={() => {
                setConfirmar(false);
                p.onDesconectar();
              }}
              estilo={e.mitad}
            />
          </>
        }
      >
        <Text style={e.confirmarTexto}>Se borran de este celular los datos para conectarse. En OBS no cambia nada, y la transmisión sigue igual.</Text>
      </Hoja>
    </View>
  );
}

/** Los rótulos no entran en la pausa del cambio de escena: son del panel, no de OBS. */
function Rotulos(p: { rotulos: EstadoRotulos; onRotulo: (id: string) => void; onSiguiente: () => void; onOcultar: () => void }) {
  const t = useTema();
  const e = usarEstilos();
  const r = p.rotulos;
  if (r.panel === 'falta') {
    return (
      <View style={e.seccion} accessibilityLiveRegion="polite">
        <Text style={e.ceja} maxFontSizeMultiplier={1.3}>
          Rótulos
        </Text>
        <View style={e.faltaPanel}>
          <Text style={e.tarjetaTitulo}>Falta conectar el panel de la PC</Text>
          <Text style={e.tarjetaDetalle}>En la PC: panel, pestaña Preparar, «Control desde el celular».</Text>
        </View>
      </View>
    );
  }
  const sigue = r.rotulos.find((x) => x.id === r.sigue);
  const estado = (x: RotuloPanel): 'aire' | 'sigue' | 'salio' | null =>
    x.id === r.alAire ? 'aire' : x.id === r.sigue ? 'sigue' : r.salieron.includes(x.id) ? 'salio' : null;
  return (
    <View style={e.seccion}>
      <Text style={e.ceja} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">
        {r.rotulos.length === 0 ? 'Rótulos' : `Rótulos · ${r.rotulos.length} · un toque lo muestra`}
      </Text>
      {r.rotulos.length === 0 ? (
        <Text style={e.vacio}>El panel de la PC no tiene rótulos para esta transmisión.</Text>
      ) : (
        <>
          {r.rotulos.map((x) => {
            const est = estado(x);
            const dicho = est === 'aire' ? ', al aire' : est === 'sigue' ? ', sigue' : est === 'salio' ? ', ya salió' : '';
            return (
              <Pressable
                key={x.id}
                accessibilityRole="button"
                accessibilityLabel={`Rótulo: ${x.nombre}${dicho}${x.falta ? ', falta el texto' : ''}`}
                accessibilityState={{ selected: est === 'aire' }}
                onPress={() => p.onRotulo(x.id)}
                android_ripple={{ color: t.linea2 }}
                style={[e.rotulo, est === 'aire' && e.escenaAlAire]}
              >
                <View style={e.escenaTextos}>
                  <Text style={e.escenaNombre} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                    {x.nombre}
                  </Text>
                  <Text style={x.falta ? e.rotuloFalta : e.tarjetaDetalle} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                    {x.falta ? 'Falta el texto' : x.texto}
                  </Text>
                </View>
                {est === 'aire' ? (
                  <Text style={e.marcaAlAire}>AL AIRE</Text>
                ) : est === 'sigue' ? (
                  <Text style={e.marcaSigue}>SIGUE</Text>
                ) : est === 'salio' ? (
                  <Text style={e.marcaSalio}>YA SALIÓ</Text>
                ) : null}
              </Pressable>
            );
          })}
          <View style={e.rotulosBotones}>
            <Boton
              texto={sigue ? `Siguiente: ${sigue.nombre}` : 'Siguiente'}
              variante="primario"
              grande
              desactivado={!sigue}
              onPress={p.onSiguiente}
              estilo={e.mitad}
            />
            <Boton texto="Ocultar" etiqueta="Ocultar el rótulo" grande desactivado={r.alAire === null} onPress={p.onOcultar} />
          </View>
        </>
      )}
    </View>
  );
}

function SinConexion(p: { fallo: FalloConexion; intento: number; onEscanear: () => void; onCorregir: () => void }) {
  const t = useTema();
  const e = usarEstilos();
  const cortada = p.fallo === 'cortada';
  const reintenta = p.fallo === 'cortada' || p.fallo === 'inalcanzable';
  return (
    <View style={e.aviso} accessibilityLiveRegion="polite">
      <Icono nombre="wifioff" color={t.aviso} tamano={32} />
      <Text accessibilityRole="header" style={e.avisoTitulo}>
        {cortada ? 'Se perdió la conexión con OBS' : 'Sin conexión con OBS'}
      </Text>
      {cortada ? (
        <Text style={e.avisoTexto}>
          <Text style={e.fuerte}>La transmisión sigue saliendo desde la PC.</Text> Lo único que se cortó es este control.
        </Text>
      ) : (
        <Text style={e.avisoTexto}>{FALLOS[p.fallo as Exclude<FalloConexion, 'cortada'>]}</Text>
      )}
      {reintenta ? <Text style={e.intento}>{`Intentando conectar otra vez… intento ${p.intento}`}</Text> : null}
      <View style={e.avisoBotones}>
        <Boton texto="Escanear otra vez" variante="primario" grande onPress={p.onEscanear} />
        <Boton texto="Corregir a mano" grande onPress={p.onCorregir} />
      </View>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    raiz: { flex: 1, backgroundColor: t.fondo },
    barra: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: t.linea },
    volver: { width: 52, paddingHorizontal: 0 },
    barraTextos: { flex: 1 },
    titulo: { fontFamily: F.negrita, fontSize: 16, lineHeight: 21, color: t.tinta },
    subtitulo: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    cuerpo: { flex: 1 },
    columnas: { flex: 1, flexDirection: 'row' },
    columnaEscenas: { flex: 6, borderRightWidth: 1, borderRightColor: t.linea },
    columnaRotulos: { flex: 5 },
    cuerpoDentro: { padding: 16, gap: 12, flexGrow: 1 },
    ceja: { fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, color: t.suave, textTransform: 'uppercase' },
    vacio: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: t.texto2 },
    escenas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    escena: {
      minHeight: 64,
      flexBasis: '47%',
      flexGrow: 1,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    escenaAlAire: { borderWidth: 2, borderColor: t.vivo, backgroundColor: t.peligroSuave },
    escenaPasando: { borderWidth: 2, borderColor: t.aviso, backgroundColor: t.avisoSuave },
    apagado: { opacity: 0.45 },
    numero: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: t.linea2, alignItems: 'center', justifyContent: 'center' },
    numeroAlAire: { borderColor: t.vivo },
    numeroPasando: { borderColor: t.aviso },
    numeroTexto: { fontFamily: F.semi, fontSize: 13, lineHeight: 17, color: t.suave, fontVariant: ['tabular-nums'] },
    numeroTextoFuerte: { color: t.tinta },
    escenaTextos: { flex: 1 },
    escenaNombre: { fontFamily: F.semi, fontSize: 15, lineHeight: 19, color: t.tinta },
    marcaAlAire: { fontFamily: F.negrita, fontSize: 11, lineHeight: 15, letterSpacing: 0.8, color: t.vivo },
    marcaPasando: { fontFamily: F.negrita, fontSize: 11, lineHeight: 15, letterSpacing: 0.8, color: t.aviso },
    tarjeta: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
    },
    tarjetaPausa: { borderColor: t.avisoLinea, backgroundColor: t.avisoSuave },
    tarjetaTextos: { flex: 1 },
    tarjetaCeja: { fontFamily: F.semi, fontSize: 11, lineHeight: 15, color: t.suave },
    tarjetaTitulo: { fontFamily: F.negrita, fontSize: 16, lineHeight: 21, color: t.tinta },
    tarjetaDetalle: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.texto2 },
    seccion: { gap: 8 },
    faltaPanel: { borderRadius: 12, borderWidth: 1, borderColor: t.avisoLinea, backgroundColor: t.avisoSuave, padding: 14, gap: 4 },
    rotulo: {
      minHeight: 56,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    rotuloFalta: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.aviso },
    marcaSigue: { fontFamily: F.negrita, fontSize: 11, lineHeight: 15, letterSpacing: 0.8, color: t.tinta },
    marcaSalio: { fontFamily: F.negrita, fontSize: 11, lineHeight: 15, letterSpacing: 0.8, color: t.suave },
    rotulosBotones: { flexDirection: 'row', gap: 8, marginTop: 4 },
    pie: { marginTop: 'auto', paddingTop: 12, alignItems: 'center', gap: 4 },
    pieTexto: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.suave, textAlign: 'center' },
    aviso: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 8 },
    avisoTitulo: { fontFamily: F.negrita, fontSize: 19, lineHeight: 25, color: t.tinta, textAlign: 'center' },
    avisoTexto: { fontFamily: F.regular, fontSize: 15, lineHeight: 22, color: t.texto2, textAlign: 'center' },
    fuerte: { fontFamily: F.negrita, color: t.tinta },
    intento: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.suave, textAlign: 'center' },
    avisoBotones: { alignSelf: 'stretch', gap: 10, marginTop: 10 },
    mitad: { flex: 1 },
    confirmarTexto: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: t.texto2 },
  }),
);
