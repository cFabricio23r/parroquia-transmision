// «Entrar» (P-entrar, P-entrar-error) y «Revisa tu correo» (P-revisa-correo), con el celular parado.
// La contraseña vive en un ref, nunca en un estado que se muestre o se registre; nada va a console.*.
import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import Boton from '../../componentes/Boton';
import EnlacePrivacidad from '../../componentes/EnlacePrivacidad';
import Icono, { type NombreIcono } from '../../componentes/Icono';
import { MarcaPalabra, Visor } from '../../componentes/Marca';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { F } from '../../componentes/tema';
import type { ClientePlataforma } from '../../plataforma/cliente';
import type { ControlSesion } from '../../sesion/control';
import Marco, { NotaError } from './Marco';
import { TEXTOS, mensajeEntrar, textoOlvide, textoReenviado } from './textos';

function Campo(p: {
  etiqueta: string;
  valorInicial?: string;
  tipo: 'email' | 'password';
  alCambiar: (t: string) => void;
  editable: boolean;
  conError?: boolean;
}) {
  const t = useTema();
  const e = usarEstilos();
  const [visible, setVisible] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const esClave = p.tipo === 'password';
  return (
    <View style={e.campo}>
      <Text style={e.campoEtiqueta} nativeID={`etiqueta-${p.tipo}`}>
        {p.etiqueta}
      </Text>
      <View style={[e.campoCaja, p.conError && e.campoError, enfocado && e.campoEnfocado]}>
        <TextInput
          accessibilityLabel={p.etiqueta}
          accessibilityLabelledBy={`etiqueta-${p.tipo}`}
          defaultValue={p.valorInicial}
          onChangeText={p.alCambiar}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          editable={p.editable}
          autoComplete={p.tipo}
          textContentType={esClave ? 'password' : 'emailAddress'}
          keyboardType={esClave ? 'default' : 'email-address'}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={esClave && !visible}
          style={e.campoTexto}
          cursorColor={t.foco}
        />
        {esClave ? (
          <Boton
            variante="fantasma"
            texto={visible ? TEXTOS.entrar.esconder : TEXTOS.entrar.ver}
            etiqueta={visible ? TEXTOS.entrar.ocultar : TEXTOS.entrar.mostrar}
            onPress={() => setVisible((v) => !v)}
          />
        ) : null}
      </View>
    </View>
  );
}

function Paso(p: { icono: NombreIcono; texto: string; primero?: boolean }) {
  const t = useTema();
  const e = usarEstilos();
  return (
    <View style={[e.paso, !p.primero && e.pasoLinea]}>
      <Icono nombre={p.icono} color={t.suave} tamano={18} />
      <Text style={e.pasoTexto}>{p.texto}</Text>
    </View>
  );
}

export default function Entrar({
  control,
  plataforma,
  aviso,
}: {
  control: ControlSesion;
  plataforma: ClientePlataforma;
  aviso: string | null;
}) {
  const t = useTema();
  const e = usarEstilos();
  const [vista, setVista] = useState<'entrar' | 'olvide'>('entrar');
  const [correo, setCorreo] = useState('');
  const clave = useRef('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDeClave, setErrorDeClave] = useState(false);
  const [anuncio, setAnuncio] = useState<string | null>(null);

  const correoLimpio = correo.trim();

  async function entrar() {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    setErrorDeClave(false);
    try {
      const r = await control.entrar(correoLimpio, clave.current);
      if (r.error) {
        setError(mensajeEntrar(r.error));
        setErrorDeClave(r.error.tipo === 'incorrectos');
      } else clave.current = '';
    } catch {
      setError(mensajeEntrar({ tipo: 'servidor', estado: 0 }));
    } finally {
      setOcupado(false);
    }
  }

  async function pedirEnlace(reenviar: boolean) {
    if (ocupado) return;
    setErrorDeClave(false);
    if (!correoLimpio) {
      setError(TEXTOS.entrar.correoVacio);
      return;
    }
    setOcupado(true);
    setError(null);
    setAnuncio(null);
    try {
      const r = await plataforma.pedirEnlaceContrasena(correoLimpio);
      if (!r.ok) {
        setError(mensajeEntrar(r.error));
        return;
      }
      if (reenviar) setAnuncio(textoReenviado(new Date()));
      else {
        // El campo se desmonta y vuelve vacío: lo escrito tampoco queda guardado.
        clave.current = '';
        setVista('olvide');
      }
    } catch {
      setError(mensajeEntrar({ tipo: 'servidor', estado: 0 }));
    } finally {
      setOcupado(false);
    }
  }

  function volver() {
    setError(null);
    setAnuncio(null);
    setVista('entrar');
  }

  if (vista === 'olvide') {
    return (
      <Marco key="olvide" arriba={16}>
        <Boton variante="fantasma" icono="arrowl" texto={TEXTOS.olvide.volverAtras} onPress={volver} estilo={e.atras} />
        <View style={e.olvideCabeza}>
          <Icono nombre="mail" color={t.primarioTexto} tamano={40} grosor={1.5} />
          <Text accessibilityRole="header" style={e.olvideTitulo}>
            {TEXTOS.olvide.titulo}
          </Text>
          <Text style={e.olvideCuerpo} accessibilityLabel={textoOlvide(correoLimpio)}>
            {TEXTOS.olvide.antes}
            <Text style={e.olvideCorreo}>{correoLimpio}</Text>
            {TEXTOS.olvide.despues}
          </Text>
        </View>
        <View style={e.pasos}>
          <Paso icono="clock" texto={TEXTOS.olvide.vence} primero />
          <Paso icono="search" texto={TEXTOS.olvide.spam} />
          <Paso icono="globe" texto={TEXTOS.olvide.navegador} />
        </View>
        <View style={e.empuje} />
        <View style={e.abajo}>
          <NotaError texto={error} />
          <View accessibilityLiveRegion="polite" style={[e.anuncio, !anuncio && e.oculto]}>
            <Icono nombre="check" color={t.bien} tamano={14} grosor={3} />
            <Text style={e.anuncioTexto}>{anuncio ?? ''}</Text>
          </View>
          <Boton variante="primario" grande texto={TEXTOS.olvide.volver} onPress={volver} estilo={e.alto56} />
          <Boton grande texto={TEXTOS.olvide.reenviar} desactivado={ocupado} onPress={() => void pedirEnlace(true)} />
        </View>
      </Marco>
    );
  }

  return (
    <Marco key="entrar" arriba={error ? 28 : 44}>
      <View style={e.marca}>
        <Visor tamano={56} />
        <View style={e.marcaTextos}>
          <View accessible accessibilityRole="header" accessibilityLabel="Parroquia en Vivo">
            <MarcaPalabra tamano={30} />
          </View>
          <Text style={e.lema}>{TEXTOS.entrar.lema}</Text>
        </View>
      </View>
      <View style={[e.formulario, error ? e.formularioConError : null]}>
        {aviso ? (
          <Text accessibilityLiveRegion="polite" style={e.avisoSesion}>
            {aviso}
          </Text>
        ) : null}
        <NotaError texto={error} />
        <Campo etiqueta={TEXTOS.entrar.correo} tipo="email" valorInicial={correo} alCambiar={setCorreo} editable={!ocupado} />
        <Campo
          etiqueta={TEXTOS.entrar.contrasena}
          tipo="password"
          alCambiar={(x) => {
            clave.current = x;
          }}
          editable={!ocupado}
          conError={errorDeClave}
        />
        <Boton
          variante="primario"
          grande
          texto={ocupado ? TEXTOS.entrar.ocupado : TEXTOS.entrar.boton}
          desactivado={ocupado}
          onPress={() => void entrar()}
          estilo={[e.alto56, e.entrar]}
        />
        <Boton
          variante="fantasma"
          texto={TEXTOS.entrar.olvide}
          desactivado={ocupado}
          onPress={() => void pedirEnlace(false)}
          estilo={e.olvide}
        />
      </View>
      <View style={e.empuje} />
      <Text style={e.pie}>{TEXTOS.entrar.pie}</Text>
      <EnlacePrivacidad />
    </Marco>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    marca: { alignItems: 'center', gap: 14 },
    marcaTextos: { alignItems: 'center', gap: 4 },
    lema: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.suave, textAlign: 'center' },
    formulario: { gap: 16, paddingTop: 40 },
    formularioConError: { paddingTop: 24 },
    avisoSesion: {
      fontFamily: F.semi,
      fontSize: 13,
      lineHeight: 18,
      color: t.aviso,
      backgroundColor: t.avisoSuave,
      borderWidth: 1,
      borderColor: t.avisoLinea,
      borderRadius: 8,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    campo: { gap: 6 },
    campoEtiqueta: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.texto2 },
    campoCaja: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 52,
      paddingLeft: 14,
      paddingRight: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.fondo,
    },
    campoError: { borderColor: t.peligro },
    // Con 1 dp más de borde, el relleno baja lo mismo: el texto no se mueve.
    campoEnfocado: { borderColor: t.foco, borderWidth: 2, paddingLeft: 13, paddingRight: 5 },
    campoTexto: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: F.regular, fontSize: 16, color: t.tinta, padding: 0 },
    alto56: { minHeight: 56 },
    entrar: { marginTop: 4 },
    olvide: { alignSelf: 'center', paddingHorizontal: 12 },
    empuje: { flexGrow: 1, minHeight: 24 },
    pie: {
      fontFamily: F.regular,
      fontSize: 13,
      lineHeight: 18,
      color: t.suave,
      textAlign: 'center',
      maxWidth: 270,
      alignSelf: 'center',
      paddingBottom: 20,
    },
    atras: { alignSelf: 'flex-start', paddingLeft: 0 },
    olvideCabeza: { gap: 14, paddingTop: 40 },
    olvideTitulo: { fontFamily: F.titulo, fontSize: 30, lineHeight: 36, letterSpacing: -0.45, color: t.tinta },
    olvideCuerpo: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: t.texto2 },
    olvideCorreo: { fontFamily: F.semi, color: t.tinta },
    pasos: { paddingTop: 20 },
    paso: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12 },
    pasoLinea: { borderTopWidth: 1, borderTopColor: t.linea },
    pasoTexto: { flex: 1, fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: t.texto2 },
    abajo: { gap: 10, paddingBottom: 20 },
    anuncio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    anuncioTexto: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.texto2, flexShrink: 1 },
    oculto: { display: 'none' },
  }),
);
