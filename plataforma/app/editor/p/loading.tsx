// Carga del editor (W-carga): mientras el marco lee la parroquia, antes de que haya barra y menú. Dentro del
// editor, al cambiar de sección, se ve la silueta de [slug]/loading.tsx.
import { Credito, MarcaPalabra } from '../../componentes/Marcas';

const ESQUINAS =
  'M14 38 V22 Q14 14 22 14 H38 M82 14 H98 Q106 14 106 22 V38 M106 82 V98 Q106 106 98 106 H82 M38 106 H22 Q14 106 14 98 V82';
const TEXTO_CARGANDO = 'Cargando tu parroquia…';

export default function CargandoEditor() {
  return (
    <div className="pv-carga" role="status">
      <svg className="pv-carga-esquinas" width="96" height="96" viewBox="0 0 120 120" aria-hidden="true">
        <path pathLength="100" d={ESQUINAS} fill="none" strokeWidth="8" strokeLinecap="round" />
        <g className="pv-carga-cruz">
          <rect x="53" y="32" width="14" height="56" rx="3" />
          <rect x="38" y="46" width="44" height="14" rx="3" />
        </g>
        <circle className="pv-carga-punto" cx="88" cy="32" r="7" />
      </svg>
      <div className="pv-carga-textos">
        <MarcaPalabra tamano={30} />
        <span className="pv-carga-texto">{TEXTO_CARGANDO}</span>
        <span className="pv-carga-barra" aria-hidden="true">
          <i />
        </span>
      </div>
      <div className="pv-carga-pie">
        <Credito tamano="medio" clase="pv-credito" />
      </div>
    </div>
  );
}
