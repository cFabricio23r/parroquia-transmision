'use client';
import { useState } from 'react';
import { Boton } from './Boton';
import { CampoTexto } from './CampoTexto';
import { Icono } from './Icono';

/**
 * Imagen con su miniatura (56 px), el nombre del archivo, para qué sirve y «Cambiar»; debajo, el alt
 * obligatorio y «Elegir de la galería». Sin archivo: una caja punteada con «Subir imagen».
 * La etiqueta nombra al grupo: dentro hay varios controles.
 */
export function CampoImagen({
  id,
  etiqueta,
  opcional,
  src,
  archivo,
  ayuda,
  fondo,
  textoVacio,
  alt,
  onAlt,
  onCambiar,
  onElegir,
  errorAlt,
  error,
  falta,
  ocupado,
}: {
  id: string;
  etiqueta: string;
  opcional?: boolean;
  src?: string | null;
  /** Nombre del archivo. Con él hay imagen, aunque no tenga URL para la miniatura. */
  archivo?: string;
  /** Para qué es la imagen y qué archivos sirven. */
  ayuda?: string;
  /** Detrás de un logo: «cuadros» (fondo claro) o un color. Sin esto la miniatura es una foto que llena la caja. */
  fondo?: 'cuadros' | (string & {});
  textoVacio: string;
  alt: string;
  onAlt: (v: string) => void;
  onCambiar: () => void;
  onElegir?: () => void;
  errorAlt?: string;
  /** Error de la imagen (por ejemplo, de la subida), debajo del grupo. */
  error?: string;
  /** «Falta …» de una imagen obligatoria sin archivo: debajo del grupo, sin role=alert (no es un evento). */
  falta?: string;
  /** Subiendo: «Subiendo…» en lugar de los botones. */
  ocupado?: boolean;
}) {
  const [sinCargar, setSinCargar] = useState<string | null>(null);
  const hay = Boolean(src || archivo);
  const galeria = onElegir && (
    <Boton variante={hay ? 'fantasma' : 'secundario'} compacto onClick={onElegir}>
      Elegir de la galería
    </Boton>
  );
  const subiendo = (
    <span className="pv-imagen-acciones pv-imagen-subiendo" role="status">
      Subiendo…
    </span>
  );
  return (
    <div className="pv-imagen" role="group" aria-labelledby={`${id}-etiqueta`} aria-describedby={falta && !error ? `${id}-falta` : undefined}>
      <span id={`${id}-etiqueta`} className="pv-campo-etiqueta">
        {etiqueta}
        {opcional && <span className="pv-opcional"> (opcional)</span>}
      </span>
      {hay ? (
        <div className="pv-imagen-archivo">
          <div
            className={['pv-miniatura', fondo ? 'pv-miniatura--logo' : 'pv-miniatura--foto', fondo === 'cuadros' && 'pv-miniatura--cuadros'].filter(Boolean).join(' ')}
            style={fondo && fondo !== 'cuadros' ? { background: fondo } : undefined}
          >
            {src && sinCargar !== src ? <img alt="" src={src} onError={() => setSinCargar(src)} /> : <Icono nombre="image" tamano={22} />}
          </div>
          <div className="pv-imagen-textos">
            <span className="pv-imagen-nombre">{archivo ?? textoVacio}</span>
            {ayuda && <span className="pv-campo-ayuda">{ayuda}</span>}
          </div>
          {ocupado ? (
            subiendo
          ) : (
            <span className="pv-imagen-acciones">
              <Boton variante="secundario" compacto onClick={onCambiar}>
                Cambiar
              </Boton>
            </span>
          )}
        </div>
      ) : (
        <div className={falta ? 'pv-imagen-vacia pv-imagen-vacia--falta' : 'pv-imagen-vacia'}>
          <Icono nombre="image" tamano={22} />
          <span className="pv-imagen-vacia-titulo">Todavía no hay imagen</span>
          {ayuda && <span className="pv-campo-ayuda">{ayuda}</span>}
          {ocupado ? (
            subiendo
          ) : (
            <span className="pv-imagen-acciones">
              <Boton compacto onClick={onCambiar}>
                <Icono nombre="upload" tamano={14} />
                Subir imagen
              </Boton>
              {galeria}
            </span>
          )}
        </div>
      )}
      <div className="pv-imagen-alt">
        <CampoTexto
          id={`${id}-alt`}
          etiqueta="Descripción para lectores de pantalla (alt)"
          compacto
          value={alt}
          onChange={(e) => onAlt(e.target.value)}
          error={errorAlt}
        />
        {hay && !ocupado && galeria && <span className="pv-imagen-acciones">{galeria}</span>}
      </div>
      {error && (
        <span id={`${id}-error`} className="pv-campo-error" role="alert">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
      {falta && !error && (
        <span id={`${id}-falta`} className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {falta}
        </span>
      )}
    </div>
  );
}
