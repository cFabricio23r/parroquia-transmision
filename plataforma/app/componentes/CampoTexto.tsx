import type { InputHTMLAttributes, ReactNode } from 'react';
import { Icono, type NombreIcono } from './Icono';

export type PropsCampoTexto = {
  id: string;
  etiqueta: ReactNode;
  ayuda?: string;
  error?: string;
  /** Variante de 40 px para campos dentro de otros controles (alt de una imagen). */
  compacto?: boolean;
  /** Ícono dentro del campo, a la izquierda. */
  icono?: NombreIcono;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>;

/** ids de ayuda y error presentes, para aria-describedby. */
export function describirCon(id: string, ayuda?: string, error?: string): string | undefined {
  return [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
}

/** Campo de texto: el <label> envuelve la etiqueta, el input, la ayuda y el error. */
export function CampoTexto({ id, etiqueta, ayuda, error, compacto, icono, className, ...resto }: PropsCampoTexto) {
  const control = (
    <input
      id={id}
      name={id}
      className={['pv-campo-control', className].filter(Boolean).join(' ')}
      aria-labelledby={`${id}-etiqueta`}
      aria-describedby={describirCon(id, ayuda, error)}
      aria-invalid={error ? true : undefined}
      {...resto}
    />
  );
  return (
    <label className={compacto ? 'pv-campo pv-campo--compacto' : 'pv-campo'}>
      <span id={`${id}-etiqueta`} className="pv-campo-etiqueta">{etiqueta}</span>
      {icono ? (
        <span className="pv-campo-caja pv-campo-caja--icono">
          <Icono nombre={icono} />
          {control}
        </span>
      ) : (
        control
      )}
      {ayuda && (
        <span id={`${id}-ayuda`} className="pv-campo-ayuda">
          {ayuda}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </label>
  );
}
