// Colores, letras y medidas de la app: los tokens del lienzo (TEMAS), en oscuro y en claro.
// Lo que va encima del video (SOBRE) es siempre oscuro, en los dos modos.
// En Android una familia propia no cambia de grosor con fontWeight: cada grosor es su propia familia.
const OSCURO = {
  fondo: '#061224',
  superficie: '#0C1B33',
  superficie2: '#122543',
  linea: '#1C3155',
  linea2: '#4A6796',
  tinta: '#F1F6FB',
  suave: '#9DB0C8',
  texto2: '#C9D6E6',
  primario: '#61C2E6',
  primarioHover: '#84D1EE',
  sobrePrimario: '#051733',
  primarioSuave: '#0F3050',
  primarioTexto: '#7CCDEC',
  vivo: '#FF5449',
  vivoChip: '#C8281E',
  bien: '#4FCB97',
  bienSuave: '#0C2A2A',
  aviso: '#F0A04A',
  avisoSuave: '#2B2114',
  avisoLinea: '#6B4A1C',
  peligro: '#FF8F88',
  peligroSuave: '#33161C',
  peligroLinea: '#6B2A2A',
  foco: '#61C2E6',
  pantalla: '#0A1528',
  velo: 'rgba(2, 8, 20, 0.74)',
  isoA: '#F1F6FB',
  isoB: '#F1F6FB',
};

const CLARO = {
  fondo: '#F4FBFF',
  superficie: '#FFFFFF',
  superficie2: '#EAF3FB',
  linea: '#D9E7F5',
  linea2: '#7E93AD',
  tinta: '#0F1726',
  suave: '#51607A',
  texto2: '#24344D',
  primario: '#0B4EA2',
  primarioHover: '#093F85',
  sobrePrimario: '#FFFFFF',
  primarioSuave: '#DFF4FC',
  primarioTexto: '#0B4EA2',
  vivo: '#D92D20',
  vivoChip: '#C8281E',
  bien: '#0B6B45',
  bienSuave: '#E3F4EC',
  aviso: '#8F4A06',
  avisoSuave: '#FBE6CC',
  avisoLinea: '#F0C48F',
  peligro: '#B3261E',
  peligroSuave: '#FCE9E6',
  peligroLinea: '#F3B8B3',
  foco: '#0B4EA2',
  pantalla: '#061224',
  velo: 'rgba(5, 23, 51, 0.5)',
  isoA: '#0B4EA2',
  isoB: '#0A90D1',
};

export type Colores = { [K in keyof typeof OSCURO]: string };
export type NombreTema = 'oscuro' | 'claro';
export const TEMAS: Record<NombreTema, Colores> = { oscuro: OSCURO, claro: CLARO };

/** Lo que se dibuja encima del video. */
export const SOBRE = {
  fondo: 'rgba(5, 23, 51, 0.72)',
  fondoFirme: 'rgba(5, 23, 51, 0.88)',
  borde: 'rgba(241, 246, 251, 0.14)',
  texto: '#F1F6FB',
  primario: '#61C2E6',
  vivo: '#FF5449',
  avisoFondo: 'rgba(43, 33, 20, 0.94)',
  avisoLinea: '#6B4A1C',
  avisoTexto: '#F0A04A',
} as const;

export const F = {
  regular: 'HankenGrotesk_400Regular',
  medio: 'HankenGrotesk_500Medium',
  semi: 'HankenGrotesk_600SemiBold',
  negrita: 'HankenGrotesk_700Bold',
  titulo: 'Newsreader_600SemiBold',
  tituloCursiva: 'Newsreader_500Medium_Italic',
  /** Temporal (C, extra y negra): para las pantallas que faltan pasar; se borra al terminar el rediseño. */
  extra: 'HankenGrotesk_700Bold',
  negra: 'HankenGrotesk_700Bold',
} as const;

/** Archivos de la letra, para useFonts. */
export const FUENTES = {
  [F.regular]: require('@expo-google-fonts/hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf'),
  [F.medio]: require('@expo-google-fonts/hanken-grotesk/500Medium/HankenGrotesk_500Medium.ttf'),
  [F.semi]: require('@expo-google-fonts/hanken-grotesk/600SemiBold/HankenGrotesk_600SemiBold.ttf'),
  [F.negrita]: require('@expo-google-fonts/hanken-grotesk/700Bold/HankenGrotesk_700Bold.ttf'),
  [F.titulo]: require('@expo-google-fonts/newsreader/600SemiBold/Newsreader_600SemiBold.ttf'),
  [F.tituloCursiva]: require('@expo-google-fonts/newsreader/500Medium_Italic/Newsreader_500Medium_Italic.ttf'),
};

/** Medidas del lienzo (celular acostado de 844×390 dp). */
export const M = {
  vistaAncho: 456,
  vistaAlto: 256,
  panelAncho: 358,
  barraAlto: 52,
  abajoAlto: 56,
  separacion: 10,
} as const;

export const C = {
  fondo: '#061224',
  fondo2: '#0C1B33',
  caja: '#0C1B33',
  borde: '#1C3155',
  boton: '#122543',
  primario: '#0B4EA2',
  seleccion: '#61C2E6',
  seleccionFondo: '#0F3050',
  texto: '#F1F6FB',
  textoClaro: '#C9D6E6',
  suave: '#9DB0C8',
  rojo: '#C8281E',
  rojoSuave: '#ffd9d4',
  verde: '#4FCB97',
  ambar: '#F0A04A',
  ambarFondo: '#2B2114',
  ambarTexto: '#F0A04A',
  sobreVista: 'rgba(5, 23, 51, 0.86)',
} as const;
