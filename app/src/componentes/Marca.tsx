// Las marcas: el Visor (la del producto), el isotipo de la parroquia y el crédito. Son las mismas del
// sitio (plataforma/app/componentes/Marcas.tsx).
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { crearEstilos, useTema } from './temaApp';
import { F } from './tema';

const ESQUINAS =
  'M14 38 V22 Q14 14 22 14 H38 M82 14 H98 Q106 14 106 22 V38 M106 82 V98 Q106 106 98 106 H82 M38 106 H22 Q14 106 14 98 V82';

/** El Visor: el encuadre de la cámara, la cruz y el punto rojo. Grueso hasta 48 dp, fino desde ahí. */
export function xmlVisor(c: { primario: string; tinta: string; vivo: string }, grueso: boolean, conPunto = true): string {
  const g = grueso ? 12 : 8;
  const cruz = grueso
    ? '<rect x="51" y="30" width="18" height="60" rx="3"/><rect x="34" y="44" width="52" height="18" rx="3"/>'
    : '<rect x="53" y="32" width="14" height="56" rx="3"/><rect x="38" y="46" width="44" height="14" rx="3"/>';
  const punto = !conPunto
    ? ''
    : grueso
      ? `<circle cx="89" cy="31" r="9" fill="${c.vivo}"/>`
      : `<circle cx="88" cy="32" r="7" fill="${c.vivo}"/>`;
  return `<svg viewBox="0 0 120 120"><path d="${ESQUINAS}" fill="none" stroke="${c.primario}" stroke-width="${g}" stroke-linecap="round"/><g fill="${c.tinta}">${cruz}</g>${punto}</svg>`;
}

export function Visor({ tamano }: { tamano: number }) {
  const t = useTema();
  return <SvgXml xml={xmlVisor(t, tamano <= 48)} width={tamano} height={tamano} />;
}

const TEMPLO =
  'M108 828V791L89 766H108V477L90 452H130L200 335V327H209V299H193V287H209V271H222V287H238V299H222V327H233V335L291 452H312L348 558L334 571V648C350 648 366 638 366 621H383C383 603 398 589 416 589V573C452 578 488 568 495 544H510C512 530 520 521 531 519V489H515V476H531V459H545V476H562V489H545V519C556 521 565 530 567 544H582C590 566 626 578 662 573V589C680 589 695 603 695 621H720C720 638 736 648 755 648V571L743 558L776 450H798L855 335V327H864V299H849V287H864V271H877V287H892V299H877V327H887V335L963 450H996L977 477V766H996L977 791V828Z';

export function Isotipo({ alto }: { alto: number }) {
  const t = useTema();
  const xml = `<svg viewBox="13 180 1052 717"><defs><mask id="t" maskUnits="userSpaceOnUse" x="13" y="180" width="1052" height="717"><rect x="13" y="180" width="1052" height="717" fill="#fff"/><path d="${TEMPLO}" fill="#000"/><path fill="#fff" d="M167 558H228V708H167Z"/><path fill="#fff" d="M296 626L320 651V755L296 730Z"/><path fill="#fff" d="M855 450V422A32 32 0 0 1 919 422V450Z"/><circle fill="#fff" cx="885" cy="542" r="48"/></mask></defs><g mask="url(#t)"><path d="M36 192H375V828H74Z" fill="${t.isoA}"/><path d="M375 222H690V828H375Z" fill="${t.isoB}"/><path d="M690 192H1045L1004 828H690Z" fill="${t.isoA}"/><path d="M46 828H1032V855H46Z" fill="${t.isoB}"/><path d="M25 855H1053V885H25Z" fill="${t.isoA}"/></g></svg>`;
  return <SvgXml xml={xml} width={(alto * 1052) / 717} height={alto} />;
}

/** «Parroquia en Vivo» en la letra de títulos. */
export function MarcaPalabra({ tamano }: { tamano: number }) {
  const e = usarEstilos();
  return (
    <Text style={[e.palabra, { fontSize: tamano, lineHeight: Math.round(tamano * 1.2) }]}>
      Parroquia <Text style={e.palabraCursiva}>en Vivo</Text>
    </Text>
  );
}

/** «Hecho por Comunicaciones Parroquia Ciudad Arce». `chico`: una línea. `partido`: el nombre en dos líneas. */
export function Credito({ chico = false, partido = false }: { chico?: boolean; partido?: boolean }) {
  const e = usarEstilos();
  return (
    <View style={e.credito} accessible accessibilityLabel="Hecho por Comunicaciones Parroquia Ciudad Arce">
      <Isotipo alto={chico ? 18 : 28} />
      {chico ? (
        <Text style={e.chico}>
          Hecho por <Text style={e.chicoFuerte}>Comunicaciones Parroquia Ciudad Arce</Text>
        </Text>
      ) : (
        <>
          <View style={e.regla} />
          <View style={e.textos}>
            <Text style={e.k}>HECHO POR</Text>
            <Text style={e.n}>{partido ? 'Comunicaciones\nParroquia Ciudad Arce' : 'Comunicaciones Parroquia Ciudad Arce'}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    palabra: { fontFamily: F.titulo, color: t.tinta, letterSpacing: -0.3 },
    palabraCursiva: { fontFamily: F.tituloCursiva },
    credito: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    regla: { width: 1, alignSelf: 'stretch', minHeight: 28, backgroundColor: t.linea2 },
    textos: { flexShrink: 1 },
    k: { fontFamily: F.negrita, fontSize: 11, lineHeight: 15, letterSpacing: 0.9, color: t.suave },
    n: { fontFamily: F.semi, fontSize: 13, lineHeight: 17, color: t.tinta },
    chico: { fontFamily: F.medio, fontSize: 12, lineHeight: 16, color: t.suave, flexShrink: 1 },
    chicoFuerte: { fontFamily: F.semi, color: t.texto2 },
  }),
);
