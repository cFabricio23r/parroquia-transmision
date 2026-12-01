// Textos y datos de la página de inicio (/). Es un ejemplo fijo con los datos de Ciudad Arce: nada de
// aquí lleva fechas, cifras de audiencia ni dice que hay una transmisión al aire ahora. Las capturas de
// estaticos/sitio/img se hicieron sin la fecha del día ni la cuenta de días; solo muestran la fiesta
// patronal (8 de diciembre), que se repite cada año.

export const RUTA_ENTRAR = '/editor/entrar';

/** Dirección pública de una imagen de estaticos/sitio/img. */
export const IMG = (nombre: string) => '/sitio/img/' + nombre;

export const PARROQUIA = 'Parroquia Inmaculada Concepción de María';
export const CREDITO = 'Comunicaciones Parroquia Ciudad Arce';

export const NAVEGACION = [
  { href: '#que-ofrece', texto: 'Qué ofrece' },
  { href: '#como-funciona', texto: 'Cómo funciona' },
  { href: '#vicaria', texto: 'Para la vicaría' },
  { href: '#descarga', texto: 'Descarga la app' },
] as const;

/** Las transmisiones habituales del templo parroquial de Ciudad Arce. */
export const HORARIO = [
  { dia: 'Martes a viernes', hora: '6:30 p. m.', celebracion: 'Misa entre semana' },
  { dia: 'Jueves', hora: '7:15 p. m.', celebracion: 'Hora Santa' },
  { dia: 'Domingo', hora: '6:00 a. m.', celebracion: 'Misa dominical' },
  { dia: 'Domingo', hora: '9:00 a. m.', celebracion: 'Misa dominical' },
  { dia: 'Domingo', hora: '12:00 m.', celebracion: 'Misa dominical' },
  { dia: 'Domingo', hora: '5:00 p. m.', celebracion: 'Misa dominical' },
] as const;

export const OFRECE = [
  {
    icono: 'celular',
    titulo: 'App Android',
    texto:
      'Transmites con el celular acostado: pantallas y rótulos con un toque, y avisos de batería, señal y temperatura antes de que sean un problema.',
  },
  {
    icono: 'computadora',
    titulo: 'Editor web',
    texto:
      'Preparas todo desde la computadora, con vista previa al instante. Te dice qué falta y guarda un reporte de cada transmisión.',
  },
] as const;

/** Las pantallas del producto, tal como salen al aire (capturas de la plataforma). */
export const GALERIA = [
  {
    img: 'pantalla-inicio.jpg',
    alt: 'Pantalla de Inicio: «En breve comenzamos», con la imagen de la Inmaculada y el templo de fondo',
    etiqueta: 'Pantalla · Inicio',
    titulo: 'Antes de empezar',
    texto: 'La pantalla de espera, con la imagen de tu patrono y tu templo de fondo.',
  },
  {
    img: 'misa-evangelio-chica.jpg',
    alt: 'La misa en cámara con el rótulo «Santo Evangelio, Marcos 13, 33-37» abajo a la izquierda',
    etiqueta: 'Rótulos · sobre la cámara',
    titulo: 'Rótulos sobre la cámara',
    texto: 'Celebrante, lecturas, salmo, evangelio y oración de los fieles. Tocas el que va y sale al aire.',
  },
  {
    img: 'pantalla-avisos.jpg',
    alt: 'Pantalla de Avisos, con cuatro avisos numerados de la parroquia',
    etiqueta: 'Pantalla · Avisos',
    titulo: 'Avisos al día',
    texto: 'Los avisos que cargas aparecen numerados en la pantalla de Avisos durante la transmisión.',
  },
  {
    img: 'pantalla-horarios.jpg',
    alt: 'Pantalla de Horarios de misa, con las redes sociales de la parroquia debajo',
    etiqueta: 'Pantalla · Horarios',
    titulo: 'Horarios y redes',
    texto: 'Las misas, las confesiones y la Hora Santa de tu templo, con tus redes sociales debajo.',
  },
  {
    img: 'pantalla-comunion.jpg',
    alt: 'Pantalla de Comunión espiritual: la oración junto a la custodia',
    etiqueta: 'Pantalla · Comunión',
    titulo: 'Comunión espiritual',
    texto: 'La oración junto a la custodia, para quienes siguen la misa desde su casa.',
  },
  {
    img: 'pantalla-gracias.jpg',
    alt: 'Pantalla de Gracias: «¡Gracias por acompañarnos!»',
    etiqueta: 'Pantalla · Gracias',
    titulo: 'Una despedida',
    texto: 'Gracias despide a quienes acompañaron. También hay Portada de la fiesta patronal y crédito de Producción.',
  },
] as const;

export const PASOS_DESCARGA = [
  { titulo: 'Descarga el archivo', texto: 'En la página de Drive toca Descargar. Si avisa que es una app, acepta.' },
  { titulo: 'Permite la instalación', texto: 'Abre el archivo. Si Android lo pregunta, permite instalar apps de este origen y toca Instalar.' },
  { titulo: 'Entra con tu cuenta', texto: 'Usa el correo y la contraseña de tu invitación. Son los mismos del editor.' },
] as const;

export const PASOS = [
  {
    cuando: 'Entre semana',
    titulo: 'Prepara todo en el editor',
    texto:
      'Desde la computadora cargas los avisos y los rótulos de la misa. El editor te dice qué falta. Publicas y queda listo para el celular y para OBS.',
  },
  {
    cuando: 'Domingo · antes de la misa',
    titulo: 'Abre la app y gira el celular',
    texto: 'Eliges la transmisión de hoy, revisas a qué página de Facebook sale y miras la vista previa. Nadie la ve todavía.',
  },
  {
    cuando: 'Domingo · en la misa',
    titulo: 'Transmite y toca los rótulos',
    texto: 'Inicias la transmisión. Cambias de pantalla con un toque y muestras cada rótulo cuando llega su momento.',
  },
] as const;
