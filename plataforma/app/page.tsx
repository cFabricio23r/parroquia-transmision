// Página de inicio de Parroquia en Vivo (/). Estática: un ejemplo fijo con los datos de Ciudad Arce.
import type { Metadata } from 'next';
import './estilos/sitio.css';
import { IMG } from '../lib/sitio/contenido';
import { GUION_TEMA } from '../lib/sitio/tema';
import { ComoFunciona } from './sitio/ComoFunciona';
import { EncabezadoSitio } from './sitio/Encabezado';
import { Horario } from './sitio/Horario';
import { Invitacion } from './sitio/Invitacion';
import { Pie } from './sitio/Pie';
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
    <div className="sitio">
      {/* Antes de pintar: pone el modo guardado para que la página no parpadee. */}
      <script dangerouslySetInnerHTML={{ __html: GUION_TEMA }} />
      <EncabezadoSitio />
      <main>
        <Portada />
        <Horario />
        <QueOfrece />
        <ComoFunciona />
        <Vicaria />
        <Invitacion />
      </main>
      <Pie />
    </div>
  );
}
