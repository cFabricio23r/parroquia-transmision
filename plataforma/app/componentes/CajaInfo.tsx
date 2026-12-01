import type { ReactNode } from 'react';
import { Icono, type NombreIcono } from './Icono';

/** Nota callada con su ícono («hint» del diseño). */
export function CajaInfo({ icono = 'info', children }: { icono?: NombreIcono; children: ReactNode }) {
  return (
    <div className="pv-info">
      <Icono nombre={icono} tamano={14} />
      <span>{children}</span>
    </div>
  );
}

export type TonoCaja = 'info' | 'aviso' | 'error' | 'listo';
const ICONO_CAJA: Record<TonoCaja, NombreIcono> = { info: 'info', aviso: 'alert', error: 'alert', listo: 'check' };

/** Caja con fondo («callout» del diseño): información, aviso, error o listo. */
export function Caja({ tono, icono, rol, className, children }: { tono: TonoCaja; icono?: NombreIcono; rol?: 'alert' | 'status'; className?: string; children: ReactNode }) {
  return (
    <div className={['pv-caja', `pv-caja--${tono}`, className].filter(Boolean).join(' ')} role={rol}>
      <Icono nombre={icono ?? ICONO_CAJA[tono]} />
      <div className="pv-caja-cuerpo">{children}</div>
    </div>
  );
}
