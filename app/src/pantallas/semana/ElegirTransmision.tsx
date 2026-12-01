// «Transmisiones de hoy» (P-elegir-transmision): una tarjeta al centro sobre Antes de iniciar.
// Vista «hoy»: la próxima destacada con «Usar esta» y «Editar», las demás con «Usar esta».
// Vista «semana»: desde el lunes hasta seis días después de hoy. «Editar» cierra la tarjeta y lleva a los campos del panel.
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import Boton from '../../componentes/Boton';
import Hoja from '../../componentes/Hoja';
import Icono from '../../componentes/Icono';
import { crearEstilos, useTema } from '../../componentes/temaApp';
import { F } from '../../componentes/tema';
import { formatoHora } from '../../estado/formato';
import { SEMANA, type TipoCampos } from '../../semana/nucleo';
import type { ItemApp } from '../../semana/pendientes';
import { proximaDeHoy, sinPunto, subtituloElegir, TEXTOS_SEMANA as T } from '../../semana/textos';

export interface PropsElegir {
  /** Los ítems desde el lunes hasta seis días después de hoy, ya combinados con los pendientes. */
  items: ItemApp[];
  /** Hoy, 'AAAA-MM-DD'. */
  hoy: string;
  tipos: TipoCampos[];
  hayRed: boolean;
  /** Cuándo se bajó la semana; null si nunca se bajó. */
  bajadaEn: string | null;
  onUsar(item: ItemApp): void;
  onEditar(item: ItemApp): void;
  onSinPreparar(): void;
  onCerrar(): void;
}

function linea(item: ItemApp, tipo: TipoCampos | null): string {
  return SEMANA.textoDia(item.fecha) + ', ' + formatoHora(item.hora) + ', ' + (tipo ? tipo.nombre : item.tipo);
}

const ANCHO_DOS_BOTONES = 560;

function Fila(p: {
  item: ItemApp;
  tipos: TipoCampos[];
  destacada?: boolean;
  onUsar(item: ItemApp): void;
  onEditar?(item: ItemApp): void;
}) {
  const t = useTema();
  const e = usarEstilos();
  const tipo = SEMANA.tipoDeClave(p.tipos, p.item.tipo);
  const l = linea(p.item, tipo);
  const faltan = tipo ? SEMANA.contarFaltas(tipo, p.item.datos) : null;
  const [hora, ...sufijo] = formatoHora(p.item.hora).split(' ');
  const origen = SEMANA.textoOrigen(p.item);
  // Parado, con «Editar» y «Usar esta» no queda lugar para el texto: los botones van debajo.
  const angosta = useWindowDimensions().width < ANCHO_DOS_BOTONES && p.onEditar !== undefined;
  const datos = (
    <>
      <View style={e.hora} accessible accessibilityLabel={formatoHora(p.item.hora)}>
        <Text style={e.horaTexto}>{hora}</Text>
        {sufijo.length > 0 ? <Text style={e.horaSufijo}>{sufijo.join(' ')}</Text> : null}
      </View>
      <View style={e.textos}>
        <Text style={e.titulo}>{tipo ? tipo.nombre : p.item.tipo}</Text>
        <View style={e.linea}>
          {p.destacada ? (
            <View style={e.chip}>
              <View style={e.punto} />
              <Text style={e.chipTexto}>{T.proxima}</Text>
            </View>
          ) : null}
          <View style={e.estado}>
            <Icono nombre={faltan === 0 ? 'check' : 'alert'} color={faltan === 0 ? t.bien : t.aviso} tamano={14} grosor={faltan === 0 ? 3 : 1.75} />
            <Text style={[e.detalle, faltan !== 0 && e.aviso]}>{sinPunto(SEMANA.textoEstado(faltan))}</Text>
          </View>
          {origen ? <Text style={e.detalle}>{origen}</Text> : null}
        </View>
        {!tipo ? (
          <Text style={e.aviso} accessibilityLiveRegion="polite">
            {T.tipoNoDisponible}
          </Text>
        ) : null}
        {p.item.pendiente ? <Text style={e.aviso}>{T.pendiente}</Text> : null}
        {p.item.rechazado ? <Text style={e.aviso}>{T.rechazado}</Text> : null}
      </View>
    </>
  );
  return (
    <View style={[e.fila, p.destacada && e.filaDestacada, angosta && e.filaAngosta]} testID={angosta ? 'fila-angosta' : undefined}>
      {angosta ? <View style={e.datos}>{datos}</View> : datos}
      <View style={e.botones}>
        {p.onEditar ? (
          <Boton icono="edit" texto={T.editar} etiqueta={T.editar + ': ' + l} desactivado={!tipo} onPress={() => p.onEditar?.(p.item)} />
        ) : null}
        <Boton
          variante={p.destacada ? 'primario' : 'secundario'}
          texto={T.usar}
          etiqueta={T.usar + ': ' + l}
          desactivado={!tipo}
          onPress={() => p.onUsar(p.item)}
        />
      </View>
    </View>
  );
}

export default function ElegirTransmision(p: PropsElegir) {
  const e = usarEstilos();
  const [vista, setVista] = useState<'hoy' | 'semana'>('hoy');
  const visibles = p.items.filter((i) => !i.saltada);
  const deHoy = visibles.filter((i) => i.fecha === p.hoy);
  const proxima = proximaDeHoy(deHoy, new Date());
  // Sin haber bajado nada, lo agregado en la app igual se ve.
  const hayLista = p.bajadaEn !== null || p.items.length > 0;
  const enSemana = vista === 'semana' && hayLista;

  let cuerpo: ReactNode;
  let izquierda: ReactNode = <View />;
  if (!hayLista) {
    cuerpo = (
      <Text style={e.texto} accessibilityLiveRegion="polite">
        {T.sinCache}
      </Text>
    );
  } else if (enSemana) {
    const lunes = SEMANA.lunesDe(p.hoy);
    izquierda = <Boton variante="fantasma" icono="arrowl" texto={T.volver} onPress={() => setVista('hoy')} />;
    const dias = [lunes];
    while (dias[dias.length - 1] < SEMANA.sumarDias(p.hoy, 6)) dias.push(SEMANA.sumarDias(dias[dias.length - 1], 1));
    cuerpo = dias.map((dia) => {
      const delDia = visibles.filter((i) => i.fecha === dia);
      return (
        <View key={dia} style={e.dia}>
          <Text style={e.diaTitulo} accessibilityRole="header">
            {SEMANA.textoDia(dia)}
          </Text>
          {delDia.length === 0 ? <Text style={e.detalle}>{T.sinTransmisiones}</Text> : null}
          {delDia.map((i) => (
            <Fila key={i.clave} item={i} tipos={p.tipos} onUsar={p.onUsar} />
          ))}
        </View>
      );
    });
  } else {
    izquierda = <Boton variante="fantasma" icono="calendar" texto={T.verSemana} onPress={() => setVista('semana')} />;
    cuerpo = (
      <>
        {deHoy.length === 0 ? <Text style={e.texto}>{T.vacioHoy}</Text> : null}
        {deHoy.map((i) => {
          const esProxima = i.clave === proxima;
          return (
            <Fila
              key={i.clave}
              item={i}
              tipos={p.tipos}
              destacada={esProxima}
              onUsar={p.onUsar}
              onEditar={esProxima ? p.onEditar : undefined}
            />
          );
        })}
      </>
    );
  }

  return (
    <Hoja
      visible
      tipo="centro"
      ancho={620}
      titulo={enSemana ? T.semana : T.titulo}
      subtitulo={subtituloElegir(p.hoy, p.bajadaEn, p.hayRed, new Date())}
      onCerrar={p.onCerrar}
      pie={
        <View style={e.pie}>
          {izquierda}
          <Boton texto={T.sinPreparar} onPress={p.onSinPreparar} />
        </View>
      }
    >
      {cuerpo}
      {hayLista ? <Text style={e.nota}>{T.pie}</Text> : null}
    </Hoja>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    texto: { fontFamily: F.medio, fontSize: 14, lineHeight: 20, color: t.texto2 },
    nota: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave },
    dia: { gap: 6 },
    diaTitulo: { fontFamily: F.negrita, fontSize: 13, lineHeight: 18, color: t.suave },
    fila: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      columnGap: 14,
      rowGap: 8,
      minHeight: 68,
      paddingVertical: 10,
      paddingLeft: 14,
      paddingRight: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea,
    },
    filaAngosta: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap' },
    datos: { flexDirection: 'row', alignItems: 'center', columnGap: 14 },
    filaDestacada: { borderWidth: 2, paddingLeft: 13, paddingRight: 11, borderColor: t.primario, backgroundColor: t.primarioSuave },
    hora: { minWidth: 52 },
    horaTexto: { fontFamily: F.negrita, fontSize: 20, lineHeight: 24, color: t.tinta, fontVariant: ['tabular-nums'] },
    horaSufijo: { fontFamily: F.regular, fontSize: 11, lineHeight: 14, color: t.suave },
    textos: { flexGrow: 1, flexShrink: 1, flexBasis: 180, gap: 2 },
    titulo: { fontFamily: F.negrita, fontSize: 14, lineHeight: 18, color: t.tinta },
    linea: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 2 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: t.linea2,
    },
    punto: { width: 6, height: 6, borderRadius: 3, backgroundColor: t.primario },
    chipTexto: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.texto2 },
    estado: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    detalle: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: t.suave, flexShrink: 1 },
    aviso: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.aviso },
    botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' },
    pie: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  }),
);
