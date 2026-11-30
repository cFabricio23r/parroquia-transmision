// «Cómo funciona»: los tres momentos, del editor a la misa.
import type { ReactNode } from 'react';
import { PASOS } from '../../lib/sitio/contenido';
import { TarjetaEditor } from './TarjetaEditor';
import { Telefono } from './Telefono';

const ILUSTRACIONES: ReactNode[] = [<TarjetaEditor key="editor" />, <Telefono key="previa" variante="previa" />, <Telefono key="vivo" variante="vivo" />];

export function ComoFunciona() {
  return (
    <section id="como-funciona" className="st-franja" aria-labelledby="st-como-titulo">
      <div className="lp-wrap st-como">
        <div className="st-cabeza">
          <span className="placa">Cómo funciona</span>
          <h2 id="st-como-titulo" className="sec-h">
            Tres momentos, del escritorio al altar.
          </h2>
          <p className="lede">El editor y la app comparten los mismos datos. Lo que publicas en la semana llega al celular el domingo.</p>
          <p className="st-ilustracion">Los dibujos de esta sección son ilustraciones: la app y el editor pueden verse distinto.</p>
        </div>
        <ol className="st-pasos">
          {PASOS.map((p, i) => (
            <li className="col st-paso" key={p.titulo}>
              <div className="st-paso-marco">{ILUSTRACIONES[i]}</div>
              <div className={`how-line${i === 2 ? ' live last' : ''}`} aria-hidden="true">
                <i />
              </div>
              <span className="how-when">{p.cuando}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
