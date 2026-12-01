// Los textos de ejemplo de las vistas previas de Rótulos y de Títulos en cámara. Solo se ven en el editor. Sin React.
export const CELEBRANTE_EJEMPLO = 'P. Juan Pérez';

/** Con los nombres del estado de vicaria (rotulosDe, tipos.js). */
export const TEXTOS_EJEMPLO = {
  lectura1: 'Isaías 63, 16-17; 64, 1-8',
  salmoNum: '79',
  salmoResp: 'Oh Dios, restáuranos; que brille tu rostro y nos salve',
  lectura2: '1 Corintios 1, 3-9',
  evangelio: 'Marcos 13, 33-37',
} as const;

/** Los seis rótulos de la misa dominical en su orden, y qué lleva cada uno. */
export const ROTULOS_DOMINICAL = [
  { id: 'persona', nombre: 'Celebrante', lleva: 'Quien preside' },
  { id: 'lectura1', nombre: '1.ª lectura', lleva: 'Cita' },
  { id: 'salmo', nombre: 'Salmo', lleva: 'Número y respuesta' },
  { id: 'lectura2', nombre: '2.ª lectura', lleva: 'Cita' },
  { id: 'evangelio', nombre: 'Evangelio', lleva: 'Cita' },
  { id: 'fieles', nombre: 'Oración de los fieles', lleva: 'Respuesta' },
] as const;

/** Qué lleva un rótulo según su id (tipos.js), para la lista de «Editar tipo». */
export const LLEVA_ROTULO: Record<string, string> = {
  guia: 'Nombre de quien guía',
  fieles: 'Respuesta',
  bendicion: 'Bendición con el Santísimo',
  persona: 'Nombre y cargo',
  lectura1: 'Cita bíblica',
  lectura2: 'Cita bíblica',
  evangelio: 'Cita bíblica',
  salmo: 'Número y respuesta',
  rosario: 'Misterio',
  santisimo: 'Sin texto propio',
  oracion: 'Texto libre',
  lugar: 'Lugar o estación',
  libre: 'Texto libre',
};
