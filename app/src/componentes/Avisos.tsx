// Avisos sobre la vista previa (tablero P-envivo-reconectando): una caja por aviso, ámbar o roja, con el
// título y el detalle. Van sobre el video, así que son oscuros en los dos modos.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Aviso } from '../avisos/avisos';
import Icono, { type NombreIcono } from './Icono';
import { F, SOBRE, TEMAS } from './tema';

const D = TEMAS.oscuro;
const ICONOS: Record<Aviso['id'], NombreIcono> = { senal: 'wifioff', sin_red: 'wifioff', bateria: 'battery', calor: 'alert' };

/** La caja de un mensaje sobre el video. `rojo` se anuncia en el momento; lo demás, cuando se pueda. */
export function CajaSobreVideo(p: { nivel: Aviso['nivel'] | 'bien' | 'neutro'; icono?: NombreIcono; titulo?: string; texto: string; children?: ReactNode }) {
  const color = { rojo: D.peligro, ambar: SOBRE.avisoTexto, bien: D.bien, neutro: SOBRE.texto }[p.nivel];
  return (
    <View
      style={[estilos.caja, estilos[p.nivel]]}
      accessibilityRole={p.nivel === 'rojo' || p.nivel === 'ambar' ? 'alert' : undefined}
      accessibilityLiveRegion={p.nivel === 'rojo' ? 'assertive' : 'polite'}
    >
      {p.icono ? <Icono nombre={p.icono} color={color} /> : null}
      <Text style={[estilos.texto, { color }]}>
        {p.titulo ? <Text style={estilos.titulo}>{p.titulo}. </Text> : null}
        {p.texto}
      </Text>
      {p.children}
    </View>
  );
}

export default function Avisos({ avisos }: { avisos: Aviso[] }) {
  return avisos.map((a) => <CajaSobreVideo key={a.id} nivel={a.nivel} icono={ICONOS[a.id]} titulo={a.titulo.replace(/[.…]+$/, '')} texto={a.detalle} />);
}

const estilos = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 8, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12 },
  ambar: { backgroundColor: SOBRE.avisoFondo, borderColor: SOBRE.avisoLinea },
  rojo: { backgroundColor: D.peligroSuave, borderColor: D.peligroLinea },
  bien: { backgroundColor: SOBRE.fondoFirme, borderColor: SOBRE.borde },
  neutro: { backgroundColor: SOBRE.fondoFirme, borderColor: SOBRE.borde },
  texto: { flexShrink: 1, fontFamily: F.medio, fontSize: 13, lineHeight: 18 },
  titulo: { fontFamily: F.negrita },
});
