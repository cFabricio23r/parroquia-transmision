// «Dónde sale en Facebook» (P-paginas-facebook): panel a la derecha con la página principal (sin casilla),
// una casilla por página extra y el título y la descripción, que valen solo para esta transmisión.
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import Boton from '../componentes/Boton';
import Hoja from '../componentes/Hoja';
import Icono from '../componentes/Icono';
import { crearEstilos, useTema } from '../componentes/temaApp';
import { F } from '../componentes/tema';
import type { TextosVivo } from '../facebook/textos';

interface Props {
  visible: boolean;
  principal: { id: string; nombre: string };
  extras: { id: string; nombre: string; porDefecto: boolean }[];
  /** Ids de las extras marcadas ahora. */
  elegidas: string[];
  onCambiar: (ids: string[]) => void;
  onListo: () => void;
  /** Título y descripción que van a salir en Facebook. */
  textos: TextosVivo;
  /** Los textos tal cual se escribieron (sin recortar). */
  onCambiarTextos: (t: TextosVivo) => void;
  /** ✕, velo o botón Atrás del celular. */
  onCerrar: () => void;
}

/** Marca la que no estaba y desmarca la que estaba. No modifica la lista de entrada. */
export function alternar(elegidas: readonly string[], id: string): string[] {
  return elegidas.includes(id) ? elegidas.filter((x) => x !== id) : [...elegidas, id];
}

type CampoTexto = keyof TextosVivo;

const CAMPOS = {
  titulo: { etiqueta: 'Título', cambiar: 'Cambiar el título', listo: 'Listo con el título', tope: 254 },
  descripcion: { etiqueta: 'Descripción', cambiar: 'Cambiar la descripción', listo: 'Listo con la descripción', tope: 1000 },
} as const;

export default function ElegirPaginas(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const [editando, setEditando] = useState<CampoTexto | null>(null);
  const [borrador, setBorrador] = useState('');
  useEffect(() => {
    if (!p.visible) setEditando(null);
  }, [p.visible]);

  const guardar = () => {
    // Abrir y cerrar sin escribir no cuenta como cambio: el título automático sigue siendo automático.
    if (editando && borrador !== p.textos[editando]) p.onCambiarTextos({ ...p.textos, [editando]: borrador });
    setEditando(null);
  };
  const abrir = (campo: CampoTexto) => {
    guardar();
    setBorrador(p.textos[campo]);
    setEditando(campo);
  };
  // Ni «Listo» ni cerrar (✕, Atrás o tocar afuera) pierden lo que se estaba escribiendo.
  const listo = () => {
    guardar();
    p.onListo();
  };
  const cerrar = () => {
    guardar();
    p.onCerrar();
  };

  const campoTexto = (campo: CampoTexto, ceja: string, valor: ReactNode) => {
    const c = CAMPOS[campo];
    return (
      <View style={[e.parte, e.conLinea]}>
        {editando === campo ? (
          <View style={e.edicion}>
            <Text style={e.ceja}>{ceja}</Text>
            <TextInput
              accessibilityLabel={c.etiqueta}
              value={borrador}
              onChangeText={setBorrador}
              maxLength={c.tope}
              multiline={campo === 'descripcion'}
              numberOfLines={campo === 'descripcion' ? 3 : 1}
              style={[e.campo, campo === 'descripcion' && e.campoLargo]}
              placeholder={c.etiqueta}
              placeholderTextColor={t.suave}
              cursorColor={t.foco}
            />
            <Boton texto="Listo" etiqueta={c.listo} onPress={guardar} estilo={e.listoCampo} />
          </View>
        ) : (
          <View style={e.fila}>
            <View style={e.textos}>
              <Text style={e.ceja}>{ceja}</Text>
              {valor}
            </View>
            <Boton variante="fantasma" texto="Cambiar" etiqueta={c.cambiar} onPress={() => abrir(campo)} />
          </View>
        )}
      </View>
    );
  };

  return (
    <Hoja
      visible={p.visible}
      tipo="lado"
      ancho={440}
      titulo="Dónde sale en Facebook"
      onCerrar={cerrar}
      pie={
        <>
          <Text style={e.nota}>Los cambios valen solo para esta transmisión.</Text>
          <Boton variante="primario" texto="Listo" onPress={listo} estilo={e.listo} />
        </>
      }
    >
      <View>
        <View style={e.parte}>
          <Text style={e.ceja}>PÁGINA PRINCIPAL</Text>
          <View style={e.principal}>
            <Icono nombre="facebook" color={t.primarioTexto} tamano={16} />
            <Text style={e.nombrePrincipal}>{p.principal.nombre}</Text>
          </View>
          <Text style={e.ayuda}>Se cambia en el editor web, en «App y transmisión».</Text>
        </View>
        {p.extras.length > 0 ? (
          <View style={[e.parte, e.conLinea]}>
            <Text style={e.ceja}>TAMBIÉN MOSTRAR EN</Text>
            {p.extras.map((x) => {
              const marcada = p.elegidas.includes(x.id);
              return (
                <Pressable
                  key={x.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={x.nombre}
                  accessibilityHint={x.porDefecto ? 'Marcada por defecto' : undefined}
                  accessibilityState={{ checked: marcada }}
                  onPress={() => p.onCambiar(alternar(p.elegidas, x.id))}
                  style={e.casilla}
                >
                  <View style={[e.cuadro, marcada && e.cuadroMarcado]}>
                    {marcada ? <Icono nombre="check" color={t.sobrePrimario} tamano={14} grosor={3} /> : null}
                  </View>
                  <Text style={e.nombre}>{x.nombre}</Text>
                  {x.porDefecto ? <Text style={e.defecto}>Marcada por defecto</Text> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {campoTexto('titulo', 'TÍTULO EN FACEBOOK', <Text style={e.valor}>{p.textos.titulo}</Text>)}
        {campoTexto(
          'descripcion',
          'DESCRIPCIÓN',
          <Text style={e.descripcion} numberOfLines={3}>
            {p.textos.descripcion.trim() === '' ? 'Sin descripción' : p.textos.descripcion}
          </Text>,
        )}
      </View>
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    parte: { paddingVertical: 8, gap: 2 },
    conLinea: { borderTopWidth: 1, borderTopColor: t.linea },
    ceja: { fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, color: t.suave },
    principal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    nombrePrincipal: { flex: 1, fontFamily: F.semi, fontSize: 14, lineHeight: 19, color: t.tinta },
    ayuda: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    casilla: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    cuadro: {
      width: 20,
      height: 20,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: t.linea2,
      backgroundColor: t.superficie,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cuadroMarcado: { backgroundColor: t.primario, borderColor: t.primario },
    nombre: { flex: 1, fontFamily: F.semi, fontSize: 14, lineHeight: 19, color: t.tinta },
    defecto: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave, flexShrink: 1, maxWidth: '40%' },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    textos: { flex: 1, gap: 2 },
    valor: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: t.tinta },
    descripcion: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.texto2 },
    edicion: { gap: 6 },
    campo: {
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      backgroundColor: t.fondo,
      color: t.tinta,
      fontFamily: F.regular,
      fontSize: 15,
    },
    campoLargo: { minHeight: 66, textAlignVertical: 'top', paddingVertical: 8 },
    listoCampo: { alignSelf: 'flex-end' },
    nota: { flex: 1, fontFamily: F.regular, fontSize: 12.5, lineHeight: 17, color: t.suave },
    listo: { minWidth: 96 },
  }),
);
