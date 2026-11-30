// El celular con la app, como ilustración: antes de salir al aire («previa») y al aire («vivo»).
// La imagen de la cámara es la foto de la misa con la capa real de rótulos ya compuesta.
import { IMG } from '../../lib/sitio/contenido';
import { Icono } from './Iconos';
import { Visor } from './Marcas';

const ROTULO = {
  vivo: 'Dibujo ilustrativo de la app al aire: la cámara con el rótulo del Evangelio y la lista de rótulos para tocar',
  previa: 'Dibujo ilustrativo de la app antes de empezar: vista previa de la cámara, la página de Facebook y el botón para iniciar',
} as const;

export function Telefono({ variante, compacto = false }: { variante: 'vivo' | 'previa'; compacto?: boolean }) {
  const vivo = variante === 'vivo';
  return (
    <div className={`phone onair${compacto ? ' st-compacto' : ''}`} role="img" aria-label={ROTULO[variante]}>
      <div className="ph-screen" aria-hidden="true">
        <div className="ph-top">
          <Visor tamano={14} fijo />
          <span>{vivo ? 'Misa dominical' : 'Vista previa'}</span>
          {vivo ? (
            <span className="chip chip-live num st-reloj">
              <span className="dot" />
              00:42:15
            </span>
          ) : (
            <span className="chip st-nadie">Nadie la ve todavía</span>
          )}
        </div>
        <div className="ph-body">
          <div className="col st-camara">
            <div className="ph-frame">
              <div className="ph-pic">
                <img src={IMG(vivo ? 'misa-evangelio-chica.jpg' : 'misa-reposo-chica.jpg')} alt="" width={704} height={396} loading="lazy" />
              </div>
              <span className={`vz${vivo ? ' air' : ''}`}>
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
            {!vivo && (
              <div className="mb st-estado">
                <span className="st-punto-bien" />
                Batería 92 % · Señal buena
              </div>
            )}
          </div>
          {vivo ? (
            <div className="col st-lista">
              {!compacto && (
                <div className="mb done">
                  <Icono nombre="listo" tamano={12} grosor={2.5} />
                  2.ª lectura
                </div>
              )}
              <div className="mb on">
                <i />
                Evangelio
              </div>
              <div className="mb">Oración de los fieles</div>
              <div className="mb">+ Rótulo rápido</div>
              <div className="mb st-ocultar">
                <Icono nombre="ocultar" tamano={12} />
                Ocultar
              </div>
            </div>
          ) : (
            <div className="col st-lista">
              <div className="col st-sale">
                <span>
                  <Icono nombre="facebook" tamano={12} />
                  Sale en Facebook
                </span>
                <b>Inmaculada Concepción de María, Ciudad Arce</b>
              </div>
              <div className="mb go">Iniciar transmisión</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
