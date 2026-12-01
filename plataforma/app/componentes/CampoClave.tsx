'use client';
import { useState } from 'react';
import { describirCon } from './CampoTexto';
import { Icono } from './Icono';

export interface PropsCampoClave {
  id: string;
  etiqueta: string;
  autoComplete: 'current-password' | 'new-password';
  error?: string;
  /** Controlado: con `valor`, el padre guarda lo escrito (para la lista de requisitos). */
  valor?: string;
  onCambio?: (v: string) => void;
  requerido?: boolean;
  /** Inválida sin texto de error propio: el motivo está en otro lado (`describidaPor`, p. ej. el mensaje A5). */
  invalida?: boolean;
  /** Id extra para aria-describedby (el mensaje que explica por qué no sirve). */
  describidaPor?: string;
  placeholder?: string;
  /** Sin el botón «Mostrar» (los dos campos en una fila de la invitación, muy angostos). */
  conMostrar?: boolean;
}

const TEXTO_MOSTRAR = 'Mostrar contraseña';

/**
 * Nombre accesible del botón: distinto en cada campo de una misma pantalla y empezando con el texto
 * visible (WCAG 2.5.3), p. ej. «Mostrar contraseña nueva» o «Mostrar contraseña repetida».
 */
export function nombreMostrarClave(etiqueta: string): string {
  const e = etiqueta.trim();
  if (/^repite\s/i.test(e)) return `${TEXTO_MOSTRAR} repetida`;
  if (/^crea\s/i.test(e)) return `${TEXTO_MOSTRAR} nueva`;
  if (/^contraseña(\s|$)/i.test(e)) return `Mostrar ${e.charAt(0).toLowerCase()}${e.slice(1)}`;
  return TEXTO_MOSTRAR;
}

/**
 * Contraseña con «Mostrar» dentro del campo, a la derecha (Decisión 3: el texto no cambia; el estado lo dice
 * aria-pressed y el nombre accesible es «Mostrar contraseña…»).
 */
export function CampoClave({ id, etiqueta, autoComplete, error, valor, onCambio, requerido = true, invalida, describidaPor, placeholder, conMostrar = true }: PropsCampoClave) {
  const [visible, setVisible] = useState(false);
  const controlado = valor !== undefined;
  const nombreBoton = nombreMostrarClave(etiqueta);
  return (
    <div className="pv-campo-clave">
      <label className="pv-campo-etiqueta" htmlFor={id}>
        {etiqueta}
      </label>
      <span className={conMostrar ? 'pv-campo-caja pv-campo-caja--icono pv-campo-caja--cola' : 'pv-campo-caja pv-campo-caja--icono'}>
        <Icono nombre="lock" />
        <input
          id={id}
          name={id}
          className="pv-campo-control"
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={requerido}
          aria-describedby={[describirCon(id, undefined, error), describidaPor].filter(Boolean).join(' ') || undefined}
          aria-invalid={error || invalida ? true : undefined}
          {...(controlado ? { value: valor, onChange: (e) => onCambio?.(e.target.value) } : { onChange: (e) => onCambio?.(e.target.value) })}
        />
        {conMostrar && (
          <button type="button" className="pv-mostrar-clave" aria-pressed={visible} aria-controls={id} aria-label={nombreBoton} onClick={() => setVisible((v) => !v)}>
            Mostrar
          </button>
        )}
      </span>
      {error && (
        <span id={`${id}-error`} className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </div>
  );
}
