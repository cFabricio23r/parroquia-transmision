// Página de inicio de Parroquia en Vivo (/). Estática: un ejemplo fijo con los datos de Ciudad Arce.
import type { Metadata } from 'next';
import './estilos/sitio.css';
import { IMG } from '../lib/sitio/contenido';
import { ComoFunciona } from './sitio/ComoFunciona';
import { Descarga } from './sitio/Descarga';
import { Horario } from './sitio/Horario';
import { Invitacion } from './sitio/Invitacion';
import { MarcoSitio } from './sitio/MarcoSitio';
import { Portada } from './sitio/Portada';
import { QueOfrece } from './sitio/QueOfrece';
import { Vicaria } from './sitio/Vicaria';

const DESCRIPCION =
  'Una app para transmitir y un editor web para prepararlo todo: los rótulos, las pantallas, los avisos y la imagen de tu parroquia. Sin computadora en la iglesia.';

export const metadata: Metadata = {
  metadataBase: new URL('https://envivo.parroquiaciudadarce.org'),
  title: 'Parroquia en Vivo · La misa de tu parroquia, en vivo desde un celular',
  description: DESCRIPCION,
  openGraph: {
    title: 'Parroquia en Vivo',
    description: DESCRIPCION,
    locale: 'es_SV',
    type: 'website',
    images: [{ url: IMG('compartir.jpg'), width: 1200, height: 630, alt: 'Una misa al aire con el rótulo del Evangelio de la parroquia' }],
  },
};

export default function PaginaInicio() {
  return (
    <MarcoSitio enInicio>
      <main>
        <Portada />
        <Horario />
        <QueOfrece />
        <ComoFunciona />
        <Vicaria />
        <Descarga />
        <Invitacion />
      </main>
    </MarcoSitio>
  );
}
