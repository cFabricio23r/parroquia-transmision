'use client';
// La app Android para los celulares de la parroquia: descargarla, pasar el enlace o escanear el QR.
import { useEffect, useRef, useState } from 'react';
import { RUTA_APP, URL_APP } from '../../../../../lib/descarga-app';
import { Boton, clasesBoton } from '../../../../componentes/Boton';
import { Grupo } from '../../../../componentes/Grupo';
import { Icono } from '../../../../componentes/Icono';
import { QrApp } from '../../../../componentes/QrApp';

type EstadoCopia = 'listo' | 'copiado' | 'fallo';
const TEXTO_COPIA: Record<EstadoCopia, string> = { listo: 'Copiar enlace', copiado: 'Copiado', fallo: 'No se pudo copiar' };
const ANUNCIO: Record<EstadoCopia, string> = { listo: '', copiado: 'Enlace copiado.', fallo: 'No se pudo copiar' };

export function TarjetaDescarga() {
  const [copia, setCopia] = useState<EstadoCopia>('listo');
  const reloj = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reloj.current), []);
  const copiar = async () => {
    let estado: EstadoCopia = 'copiado';
    try {
      await navigator.clipboard.writeText(URL_APP);
    } catch {
      estado = 'fallo';
    }
    setCopia(estado);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setCopia('listo'), 2000);
  };
  return (
    <Grupo id="apt-descarga" titulo="Descarga la app" texto="Para los celulares que transmiten. Se entra con la misma cuenta del editor.">
      <div className="apt-descarga">
        <QrApp tamano={132} className="apt-descarga-qr" />
        <div className="apt-descarga-textos">
          <p className="apt-texto">
            Enlace para compartir:{' '}
            <span className="apt-descarga-enlace">{URL_APP.replace('https://', '')}</span>
          </p>
          <div className="apt-acciones">
            <a className={clasesBoton('primario')} href={RUTA_APP} target="_blank" rel="noopener">
              <Icono nombre="download" />
              Descargar para Android
            </a>
            <Boton variante="secundario" onClick={copiar}>
              <Icono nombre={copia === 'copiado' ? 'check' : 'copy'} />
              {TEXTO_COPIA[copia]}
            </Boton>
          </div>
          <p className="apt-ayuda">Android 7 o más nuevo. Si el celular lo pregunta, permite instalar apps de este origen.</p>
        </div>
      </div>
      <span className="pv-solo-lectores" role="status">
        {ANUNCIO[copia]}
      </span>
    </Grupo>
  );
}
