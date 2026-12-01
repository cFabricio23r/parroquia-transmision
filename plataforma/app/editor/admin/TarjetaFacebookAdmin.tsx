'use client';
import { useState } from 'react';
import { Boton } from '../../componentes/Boton';
import { Dialogo } from '../../componentes/Dialogo';
import { Icono } from '../../componentes/Icono';

export const TITULO_PASOS_FACEBOOK = 'Para que una parroquia pueda conectar su Facebook';
export const PASOS_FACEBOOK = [
  'En la app de Meta de la vicaría, invita la cuenta de Facebook de la parroquia como «tester».',
  'La parroquia acepta la invitación desde su cuenta de Facebook.',
  'El coordinador entra a «App y transmisión» y toca «Conectar con Facebook».',
] as const;
export const NOTA_PASOS_FACEBOOK = 'Se hace una sola vez por cuenta. Cada parroquia elige sus páginas; aquí solo se ve el estado.';

/** La fila bajo la tabla (W-admin-parroquias). «Ver la guía» abre los pasos completos, con los de Meta. */
export function TarjetaFacebookAdmin() {
  const [guia, setGuia] = useState(false);
  return (
    <section className="pv-admin-fb-fila" aria-labelledby="pv-admin-fb-titulo">
      <Icono nombre="facebook" tamano={18} />
      <div className="pv-admin-fb-textos">
        <h2 id="pv-admin-fb-titulo">Conectar Facebook en 3 pasos</h2>
        <p>1. La parroquia entra a «App y transmisión». 2. Conecta su página con su cuenta de Facebook. 3. Elige dónde sale la misa.</p>
      </div>
      <Boton variante="secundario" compacto aria-haspopup="dialog" onClick={() => setGuia(true)}>
        Ver la guía
      </Boton>
      <Dialogo abierto={guia} titulo="Conectar Facebook" onCerrar={() => setGuia(false)}>
        <p className="pv-dialogo-texto">{TITULO_PASOS_FACEBOOK}:</p>
        <ol className="pv-admin-fb-pasos">
          {PASOS_FACEBOOK.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        <p className="pv-dialogo-texto">{NOTA_PASOS_FACEBOOK}</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="secundario" onClick={() => setGuia(false)}>
            Cerrar
          </Boton>
        </div>
      </Dialogo>
    </section>
  );
}
