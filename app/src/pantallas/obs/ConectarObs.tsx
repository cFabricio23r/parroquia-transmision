// «Conectar»: cómo sacar el código QR en OBS, el lector de ese código y los datos a mano.
// Es la única pantalla del control con campos de texto. La contraseña de OBS no se muestra
// nunca sin pedirlo, no se rellena con la guardada y no va a mensajes de error.
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import Boton from '../../componentes/Boton';
import Icono from '../../componentes/Icono';
import { F } from '../../componentes/tema';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { leerQr, validarManual, type Conexion } from '../../obs/protocolo';

type Modo = 'pasos' | 'escaner' | 'manual';

interface Props {
  /** Dónde empieza. Por defecto, en los pasos. */
  inicio?: Modo;
  /** Para corregir: se traen la dirección y el puerto, nunca la contraseña. */
  anterior?: Conexion | null;
  /** origen 'manual': la contraseña la escribió una persona (OBS la muestra codificada como en una URL). */
  onConectar: (c: Conexion, origen: 'qr' | 'manual') => void;
  onVolver: () => void;
}

const NO_ES_DE_OBS = 'Ese código no es de OBS. Busca el que sale en «Mostrar información de conexión».';

export default function ConectarObs(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const [modo, setModo] = useState<Modo>(p.inicio ?? 'pasos');
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [sinPermiso, setSinPermiso] = useState(false);
  const [avisoQr, setAvisoQr] = useState<string | null>(null);
  const yaLeido = useRef(false);

  const [ip, setIp] = useState(p.anterior?.ip ?? '');
  const [puerto, setPuerto] = useState(String(p.anterior?.puerto ?? 4455));
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<'ip' | 'puerto' | null>(null);

  const { onVolver } = p;
  const atras = () => {
    if (modo === 'pasos') onVolver();
    else setModo('pasos');
  };
  const atrasRef = useRef(atras);
  atrasRef.current = atras;
  useEffect(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      atrasRef.current();
      return true;
    });
    return () => s.remove();
  }, []);

  async function escanear() {
    setAvisoQr(null);
    yaLeido.current = false;
    let dado = permiso?.granted === true;
    if (!dado) {
      try {
        dado = (await pedirPermiso()).granted;
      } catch {
        dado = false;
      }
    }
    if (dado) setModo('escaner');
    else setSinPermiso(true);
  }
  // Si se entra directo al lector (p. ej. «Escanear otra vez»), el permiso se pide igual.
  const empezoEnLector = useRef(p.inicio === 'escaner');
  useEffect(() => {
    if (!empezoEnLector.current || permiso === null) return;
    empezoEnLector.current = false;
    if (!permiso.granted) {
      setModo('pasos');
      void escanear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permiso]);

  function alLeer(texto: string) {
    if (yaLeido.current) return;
    const c = leerQr(texto);
    if (!c) {
      setAvisoQr(NO_ES_DE_OBS);
      return;
    }
    yaLeido.current = true;
    p.onConectar(c, 'qr');
  }

  function conectarAMano() {
    // Para corregir solo la dirección: con el campo vacío se usa la contraseña guardada, sin mostrarla.
    const c = validarManual(ip, puerto, clave === '' && p.anterior?.clave ? p.anterior.clave : clave);
    if ('error' in c) {
      setError(c.error);
      return;
    }
    setError(null);
    p.onConectar(c, 'manual');
  }

  const barra = (titulo: string) => (
    <View style={e.barra}>
      <Boton icono="x" etiqueta="Volver" grande onPress={atras} estilo={{ width: 52, paddingHorizontal: 0 }} />
      <Text accessibilityRole="header" style={e.barraTitulo} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {titulo}
      </Text>
    </View>
  );

  if (modo === 'escaner') {
    return (
      <View style={e.raiz}>
        {barra('Escanear el código de OBS')}
        <View style={e.visor}>
          {permiso?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={(r) => alLeer(r.data)}
            />
          ) : null}
        </View>
        <View style={e.bajoVisor}>
          <Text style={avisoQr ? e.aviso : e.nota} accessibilityLiveRegion="polite">
            {avisoQr ?? 'Apunta al código QR que sale en OBS, en «Mostrar información de conexión».'}
          </Text>
          <Boton texto="Escribir los datos a mano" grande onPress={() => setModo('manual')} />
        </View>
      </View>
    );
  }

  if (modo === 'manual') {
    return (
      <View style={e.raiz}>
        {barra('Escribir los datos a mano')}
        <ScrollView style={e.cuerpo} contentContainerStyle={e.cuerpoDentro} keyboardShouldPersistTaps="handled">
          <Text style={e.nota}>Están en OBS, en «Mostrar información de conexión».</Text>
          <View style={e.campo}>
            <Text style={e.etiqueta}>Dirección de la PC (IP del servidor)</Text>
            <TextInput
              accessibilityLabel="Dirección de la PC"
              value={ip}
              onChangeText={setIp}
              placeholder="192.168.1.20"
              placeholderTextColor={t.suave}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={[e.entrada, error === 'ip' && e.entradaMal]}
            />
            {error === 'ip' ? <Text style={e.aviso}>Revisa la dirección de la PC. Es como 192.168.1.20.</Text> : null}
          </View>
          <View style={e.campo}>
            <Text style={e.etiqueta}>Puerto del servidor</Text>
            <TextInput
              accessibilityLabel="Puerto"
              value={puerto}
              onChangeText={setPuerto}
              keyboardType="number-pad"
              maxLength={5}
              style={[e.entrada, error === 'puerto' && e.entradaMal]}
            />
            {error === 'puerto' ? <Text style={e.aviso}>Revisa el puerto. Casi siempre es 4455.</Text> : null}
          </View>
          <View style={e.campo}>
            <Text style={e.etiqueta}>Contraseña del servidor</Text>
            <View style={e.conOjo}>
              <TextInput
                accessibilityLabel="Contraseña de OBS"
                value={clave}
                onChangeText={setClave}
                secureTextEntry={!verClave}
                autoCapitalize="none"
                autoCorrect={false}
                style={[e.entrada, e.entradaConOjo]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={verClave ? 'Ocultar la contraseña' : 'Ver la contraseña'}
                onPress={() => setVerClave((v) => !v)}
                style={e.ojo}
              >
                <Icono nombre={verClave ? 'eyeoff' : 'eye'} color={t.tinta} tamano={20} />
              </Pressable>
            </View>
            <Text style={e.ayuda}>{p.anterior?.clave ? 'Déjala vacía para usar la que ya está guardada.' : 'Déjala vacía si OBS no pide contraseña.'}</Text>
          </View>
          <Boton texto="Conectar" variante="primario" grande onPress={conectarAMano} />
          <Text style={e.pie}>La contraseña de OBS se guarda solo en este celular.</Text>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={e.raiz}>
      {barra('Controlar OBS de la PC')}
      <ScrollView style={e.cuerpo} contentContainerStyle={e.cuerpoDentro}>
        <Text accessibilityRole="header" style={e.titulo}>
          Conecta este celular al OBS de la PC
        </Text>
        <Text style={e.nota}>En OBS, en la computadora:</Text>
        <Paso numero={1}>
          Abre <Text style={e.fuerte}>Herramientas</Text> y entra a <Text style={e.fuerte}>Ajustes del servidor WebSocket</Text>.
        </Paso>
        <Paso numero={2} nota="Solo la primera vez.">
          Marca <Text style={e.fuerte}>Habilitar servidor WebSocket</Text> y toca <Text style={e.fuerte}>Aplicar</Text>.
        </Paso>
        <Paso numero={3}>
          Toca <Text style={e.fuerte}>Mostrar información de conexión</Text>. Sale un código QR en la pantalla.
        </Paso>
        <View style={e.wifi}>
          <Icono nombre="wifi" color={t.primarioTexto} tamano={20} />
          <Text style={e.wifiTexto}>
            El celular y la PC tienen que estar en el <Text style={e.fuerte}>mismo wifi</Text>. No hace falta internet.
          </Text>
        </View>
        {sinPermiso ? (
          <Text style={e.aviso} accessibilityLiveRegion="polite">
            Sin permiso de cámara no se puede leer el código. Escribe los datos a mano.
          </Text>
        ) : (
          <Boton texto="Escanear el código de OBS" variante="primario" grande onPress={() => void escanear()} />
        )}
        <Boton texto="Escribir los datos a mano" grande onPress={() => setModo('manual')} />
        <Text style={e.pie}>La contraseña de OBS se guarda solo en este celular.</Text>
      </ScrollView>
    </View>
  );
}

function Paso(p: { numero: number; nota?: string; children: React.ReactNode }) {
  const e = usarEstilos();
  return (
    <View style={e.paso}>
      <View style={e.pasoNumero}>
        <Text style={e.pasoNumeroTexto}>{p.numero}</Text>
      </View>
      <View style={e.pasoTextos}>
        <Text style={e.pasoTexto}>{p.children}</Text>
        {p.nota ? <Text style={e.ayuda}>{p.nota}</Text> : null}
      </View>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    raiz: { flex: 1, backgroundColor: t.fondo },
    barra: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: t.linea },
    barraTitulo: { flex: 1, fontFamily: F.negrita, fontSize: 16, lineHeight: 21, color: t.tinta },
    cuerpo: { flex: 1 },
    cuerpoDentro: { padding: 16, gap: 14 },
    titulo: { fontFamily: F.titulo, fontSize: 24, lineHeight: 30, color: t.tinta },
    nota: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: t.texto2 },
    fuerte: { fontFamily: F.negrita, color: t.tinta },
    paso: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    pasoNumero: { width: 30, height: 30, borderRadius: 15, backgroundColor: t.primarioSuave, alignItems: 'center', justifyContent: 'center' },
    pasoNumeroTexto: { fontFamily: F.negrita, fontSize: 15, lineHeight: 19, color: t.primarioTexto },
    pasoTextos: { flex: 1, gap: 2, paddingTop: 4 },
    pasoTexto: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: t.texto2 },
    wifi: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 12, backgroundColor: t.primarioSuave, padding: 12 },
    wifiTexto: { flex: 1, fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.texto2 },
    aviso: { fontFamily: F.semi, fontSize: 14, lineHeight: 20, color: t.aviso },
    ayuda: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    pie: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.suave, textAlign: 'center' },
    visor: { flex: 1, margin: 16, borderRadius: 12, overflow: 'hidden', backgroundColor: t.pantalla },
    bajoVisor: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
    campo: { gap: 6 },
    etiqueta: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.tinta },
    entrada: {
      minHeight: 52,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.superficie,
      paddingHorizontal: 14,
      fontFamily: F.regular,
      fontSize: 17,
      color: t.tinta,
    },
    entradaMal: { borderColor: t.aviso, borderWidth: 2 },
    conOjo: { justifyContent: 'center' },
    entradaConOjo: { paddingRight: 56 },
    ojo: { position: 'absolute', right: 0, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  }),
);
