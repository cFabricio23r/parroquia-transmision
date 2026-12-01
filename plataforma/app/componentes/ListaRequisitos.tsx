import type { Requisito } from '../../lib/clave';
import { Icono } from './Icono';

/** Requisitos de la contraseña, marcados mientras se escribe. El estado también se dice en texto. */
export function ListaRequisitos({ requisitos }: { requisitos: Requisito[] }) {
  return (
    <ul className="pv-requisitos" aria-live="polite">
      {requisitos.map((r) => (
        <li key={r.texto} className={r.cumplido ? 'pv-requisito pv-requisito--cumplido' : 'pv-requisito'}>
          <Icono nombre={r.cumplido ? 'check' : 'info'} grosor={r.cumplido ? 3 : 2} />
          {r.texto}
          <span className="pv-solo-lectores">{r.cumplido ? ' (cumplido)' : ' (falta)'}</span>
        </li>
      ))}
    </ul>
  );
}
