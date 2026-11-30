// Marcas de la página de inicio y del editor: el Visor (logo del producto), el isotipo de la parroquia y el crédito.
// Los colores salen de las variables --st-: la página de inicio las define en `.sitio` y el editor las
// apunta a sus --pv- en tokens.css. Las reglas de `.serif` y `.credito` de sitio.css valen solo bajo `.sitio`:
// el editor pasa `clase` (pv-…) y trae las suyas en marco.css.
import { useId } from 'react';
import { CREDITO } from '../../lib/sitio/contenido';

const ESQUINAS =
  'M14 38 V22 Q14 14 22 14 H38 M82 14 H98 Q106 14 106 22 V38 M106 82 V98 Q106 106 98 106 H82 M38 106 H22 Q14 106 14 98 V82';

/** Logo del producto: el encuadre de la cámara, una cruz y el punto rojo de grabación. Decorativo. */
export function Visor({ tamano, fijo = false }: { tamano: number; fijo?: boolean }) {
  // `fijo`: colores del modo oscuro, para lo que siempre va sobre fondo oscuro (la app en el celular).
  const trazo = fijo ? '#61C2E6' : 'var(--st-primario)';
  const tinta = fijo ? '#F1F6FB' : 'var(--st-tinta)';
  const punto = fijo ? '#FF5449' : 'var(--st-vivo)';
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 120 120" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <path d={ESQUINAS} fill="none" stroke={trazo} strokeWidth="12" strokeLinecap="round" />
      <rect x="51" y="30" width="18" height="60" rx="3" fill={tinta} />
      <rect x="34" y="44" width="52" height="18" rx="3" fill={tinta} />
      <circle cx="89" cy="31" r="9" fill={punto} />
    </svg>
  );
}

const TEMPLO =
  'M108 828V791L89 766H108V477L90 452H130L200 335V327H209V299H193V287H209V271H222V287H238V299H222V327H233V335L291 452H312L348 558L334 571V648' +
  'C350 648 366 638 366 621H383C383 603 398 589 416 589V573C452 578 488 568 495 544H510C512 530 520 521 531 519V489H515V476H531V459H545V476H562V489H545V519' +
  'C556 521 565 530 567 544H582C590 566 626 578 662 573V589C680 589 695 603 695 621H720C720 638 736 648 755 648V571L743 558L776 450H798L855 335V327H864V299H849V287H864V271H877V287H892V299H877V327H887V335L963 450H996L977 477V766H996L977 791V828Z';

/**
 * Isotipo de la Parroquia de Ciudad Arce (de _recursos/brand/2026-10-21/parroquia-isotipo.svg). El templo es
 * un recorte, así que sirve sobre cualquier fondo. Sin `tinta` sigue el modo (azul en claro, blanco en oscuro).
 */
export function Isotipo({ alto, tinta }: { alto: number; tinta?: string }) {
  const id = useId();
  const a = tinta ?? 'var(--st-iso-a)';
  const b = tinta ?? 'var(--st-iso-b)';
  const ancho = Math.round(((alto * 1052) / 717) * 10) / 10;
  return (
    <svg width={ancho} height={alto} viewBox="13 180 1052 717" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="13" y="180" width="1052" height="717">
          <rect x="13" y="180" width="1052" height="717" fill="#fff" />
          <path d={TEMPLO} fill="#000" />
          <g fill="#fff">
            <path d="M167 558H228V708H167Z" />
            <path d="M296 626L320 651V755L296 730Z" />
            <path d="M855 450V422A32 32 0 0 1 919 422V450Z" />
            <circle cx="885" cy="542" r="48" />
          </g>
        </mask>
      </defs>
      <g mask={`url(#${id})`}>
        <path d="M36 192H375V828H74Z" fill={a} />
        <path d="M375 222H690V828H375Z" fill={b} />
        <path d="M690 192H1045L1004 828H690Z" fill={a} />
        <path d="M46 828H1032V855H46Z" fill={b} />
        <path d="M25 855H1053V885H25Z" fill={a} />
      </g>
    </svg>
  );
}

/** «Parroquia en Vivo» en la letra de títulos. */
export function MarcaPalabra({ tamano = 18, clase }: { tamano?: number; clase?: string }) {
  return (
    <span className={clase ? `serif ${clase}` : 'serif'} style={{ fontSize: tamano, lineHeight: 1.15, whiteSpace: 'nowrap' }}>
      Parroquia <em>en Vivo</em>
    </span>
  );
}

/** «Hecho por Comunicaciones Parroquia Ciudad Arce» con el isotipo. chico = una línea; medio y grande = dos. */
export function Credito({ tamano, clase }: { tamano: 'chico' | 'medio' | 'grande'; clase?: string }) {
  const nombre = `Hecho por ${CREDITO}`;
  const extra = clase ? ` ${clase}` : '';
  if (tamano === 'chico') {
    return (
      <span className={`credito sm${extra}`} role="img" aria-label={nombre}>
        <Isotipo alto={20} />
        <span className="n" aria-hidden="true">
          Hecho por <b>{CREDITO}</b>
        </span>
      </span>
    );
  }
  return (
    <span className={`credito${extra}`} role="img" aria-label={nombre}>
      <Isotipo alto={tamano === 'grande' ? 40 : 32} />
      <span className="rule" aria-hidden="true" />
      <span className="col" aria-hidden="true">
        <span className="k">Hecho por</span>
        <span className="n">{CREDITO}</span>
      </span>
    </span>
  );
}
