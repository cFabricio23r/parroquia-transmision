// La descripción de una imagen: varias líneas a la vista, pero un texto de una sola línea (es el alt).
import { describirCon } from '../../../../componentes/CampoTexto';
import { Icono } from '../../../../componentes/Icono';
import { MAX_TEXTO_IMAGEN } from '../../../../../lib/editor/galeria';

export const AYUDA_ALT = 'Obligatoria. Describe lo que se ve, para quien usa lector de pantalla.';

export function CampoDescripcion({ id, valor, error, onCambiar }: { id: string; valor: string; error?: string; onCambiar: (valor: string) => void }) {
  return (
    <label className="pv-campo">
      <span id={`${id}-etiqueta`} className="pv-campo-etiqueta">
        Descripción
      </span>
      <textarea
        id={id}
        name={id}
        className="pv-campo-control"
        rows={3}
        maxLength={MAX_TEXTO_IMAGEN}
        aria-labelledby={`${id}-etiqueta`}
        aria-describedby={describirCon(id, AYUDA_ALT, error)}
        aria-invalid={error ? true : undefined}
        value={valor}
        onChange={(e) => onCambiar(e.target.value.replace(/[\r\n]+/g, ' '))}
      />
      <span id={`${id}-ayuda`} className="pv-campo-ayuda">
        {AYUDA_ALT}
      </span>
      {error && (
        <span id={`${id}-error`} className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </label>
  );
}

/** La X de arriba a la derecha. Va al final del diálogo: así al abrirlo el foco cae en el primer campo. */
export function CerrarDialogo({ onCerrar }: { onCerrar: () => void }) {
  return (
    <button type="button" className="pv-boton-chico pv-dialogo-x" aria-label="Cerrar" onClick={onCerrar}>
      <Icono nombre="x" tamano={18} />
    </button>
  );
}
