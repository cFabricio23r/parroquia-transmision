'use client';
// Los campos de un tipo (SEMANA.camposDeTipo) agrupados por rótulo, con «Faltan N de M» en vivo (SEMANA.contarFaltas), y
// las piezas que comparten los cajones de la semana. Un rótulo de un solo campo lleva su nombre como etiqueta; los
// de varios van en un grupo con su título.
import { Boton } from '../../../../componentes/Boton';
import { CampoSelect } from '../../../../componentes/CampoSelect';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { Chip } from '../../../../componentes/Chip';
import { Icono } from '../../../../componentes/Icono';
import {
  AVISO_TIPO_EDITOR,
  AYUDA_FB_DESCRIPCION,
  AYUDA_FB_TITULO,
  ETIQUETA_FB_DESCRIPCION,
  ETIQUETA_FB_TITULO,
  textoFaltasDe,
} from '../../../../../lib/editor/semana-textos';
import type { OperacionSemana } from '../../../../../lib/semana-editor';
import { SEMANA, type Campo, type TipoCampos } from '../../../../../lib/semana';

export type Guardar = (op: OperacionSemana) => Promise<string | undefined>;

/** Los datos del tipo (grupo con id '') y después un grupo por rótulo, en el orden del tipo. */
export function gruposDeCampos(campos: Campo[]): { id: string; nombre: string; campos: Campo[] }[] {
  const grupos = new Map<string, { id: string; nombre: string; campos: Campo[] }>();
  for (const c of campos) {
    const g = grupos.get(c.grupo);
    if (g) g.campos.push(c);
    else grupos.set(c.grupo, { id: c.grupo, nombre: c.grupoNombre, campos: [c] });
  }
  return [...grupos.values()];
}

/** «Guía: Ana · Celebrante (Cargo): DIÁCONO»: los campos con algo escrito, con el nombre de su rótulo. */
export function resumenDatos(tipo: TipoCampos | null, datos: Record<string, unknown>): string {
  if (!tipo) return '';
  return gruposDeCampos(SEMANA.camposDeTipo(tipo))
    .flatMap((g) =>
      g.campos.map((c) => {
        const principal = c.parte === 't' || g.campos.length === 1;
        const nombre = !g.id ? c.etiqueta : principal ? g.nombre : `${g.nombre} (${c.etiqueta})`;
        return { nombre, v: SEMANA.leerCampo(datos, c.ruta).trim() };
      }),
    )
    .filter((x) => x.v)
    .map((x) => `${x.nombre}: ${x.v}`)
    .join(' · ');
}

/** Lo que sale si el campo queda vacío y viene del tipo (no un ejemplo ni «El lugar de arriba»). */
const vieneDelTipo = (c: Campo) => c.opcional && c.ejemplo !== '' && !/^(Ej\.|El )/.test(c.ejemplo);

type Bloque = { clave: string; sueltos: { campo: Campo; etiqueta: string }[] } | { clave: string; grupo: { nombre: string; campos: Campo[] } };

/** Los campos sueltos seguidos van juntos (de dos en dos); cada rótulo de varios campos es un bloque. */
function bloquesDe(tipo: TipoCampos): Bloque[] {
  const bloques: Bloque[] = [];
  for (const g of gruposDeCampos(SEMANA.camposDeTipo(tipo))) {
    if (g.id && g.campos.length > 1) {
      bloques.push({ clave: g.id, grupo: g });
      continue;
    }
    const sueltos = g.campos.map((campo) => ({ campo, etiqueta: g.id ? g.nombre : campo.etiqueta }));
    const ultimo = bloques.at(-1);
    if (ultimo && 'sueltos' in ultimo) ultimo.sueltos.push(...sueltos);
    else bloques.push({ clave: `sueltos-${g.id}`, sueltos });
  }
  return bloques;
}

export function CamposTransmision({
  tipo,
  datos,
  onCambiar,
  marcarFaltas = false,
}: {
  tipo: TipoCampos | null;
  datos: Record<string, unknown>;
  onCambiar: (d: Record<string, unknown>) => void;
  /** En un día concreto se marca cada campo que falta. En una fija o una serie es normal dejarlos vacíos. */
  marcarFaltas?: boolean;
}) {
  const faltan = SEMANA.contarFaltas(tipo, datos);
  const campo = (c: Campo, etiqueta: string) => {
    const id = `sem-campo-${c.ruta.replace(/\./g, '-')}`;
    const valor = SEMANA.leerCampo(datos, c.ruta);
    const vacio = valor.trim() === '';
    const falta = marcarFaltas && vacio && !c.opcional;
    const delTipo = vacio && vieneDelTipo(c);
    return (
      <label key={c.ruta} className={['pv-campo sem-campo', falta && 'sem-campo--falta', delTipo && 'sem-campo--del-tipo'].filter(Boolean).join(' ')}>
        <span id={`${id}-etiqueta`} className="pv-campo-etiqueta">
          {c.opcional && !/opcional$/.test(etiqueta) ? `${etiqueta} (opcional)` : etiqueta}
        </span>
        <span className="pv-campo-caja">
          <input
            id={id}
            name={id}
            className="pv-campo-control"
            type={c.entrada === 'fecha' ? 'date' : 'text'}
            placeholder={c.ejemplo || undefined}
            maxLength={c.entrada === 'fecha' ? undefined : c.max}
            aria-labelledby={`${id}-etiqueta`}
            aria-describedby={falta ? `${id}-falta` : delTipo ? `${id}-tipo` : undefined}
            value={valor}
            onChange={(e) => onCambiar(SEMANA.escribirCampo(structuredClone(datos), c.ruta, e.target.value))}
          />
          {delTipo && (
            <span id={`${id}-tipo`} className="sem-del-tipo">
              Del tipo
            </span>
          )}
        </span>
        {falta && (
          <span id={`${id}-falta`} className="sem-falta-texto">
            <Icono nombre="alert" tamano={14} />
            {c.grupo ? 'Falta: el rótulo sale en amarillo en la app' : 'Falta este dato'}
          </span>
        )}
      </label>
    );
  };
  return (
    <div className="sem-campos">
      <div className="sem-campos-cabeza">
        <h3 className="sem-rotulo">Textos de los rótulos</h3>
        <span role="status" className={faltan === 0 ? 'sem-estado sem-estado--listo' : 'sem-estado sem-estado--falta'}>
          {faltan === 0 && <Icono nombre="check" tamano={14} grosor={2.5} />}
          {textoFaltasDe(tipo, datos)}
        </span>
      </div>
      {!tipo && <p className="sem-aviso">{AVISO_TIPO_EDITOR}</p>}
      {tipo &&
        bloquesDe(tipo).map((b) => {
          if ('sueltos' in b) {
            return (
              <div key={b.clave} className="sem-sueltos">
                {b.sueltos.map((x) => campo(x.campo, x.etiqueta))}
              </div>
            );
          }
          const { nombre, campos } = b.grupo;
          // Con el texto pequeño primero (cargo, número del salmo, título), los dos primeros van en una fila.
          const enFila = campos[0].parte === 'k' ? 2 : 0;
          return (
            <fieldset key={b.clave} className="sem-grupo">
              <legend>{nombre}</legend>
              {campos.some((c) => c.etiqueta === 'Respuesta') && (
                <span className="sem-grupo-chip">
                  <Chip tono="azul">Con respuesta</Chip>
                </span>
              )}
              {enFila > 0 && (
                <div className={campos[0].etiqueta.length > 6 || vieneDelTipo(campos[0]) ? 'sem-par sem-par--ancho' : 'sem-par'}>
                  {campos.slice(0, enFila).map((c) => campo(c, c.etiqueta))}
                </div>
              )}
              {campos.slice(enFila).map((c) => campo(c, c.etiqueta))}
            </fieldset>
          );
        })}
      <fieldset className="sem-grupo">
        <legend>Facebook</legend>
        <CampoTexto
          id="sem-fb-titulo"
          etiqueta={ETIQUETA_FB_TITULO}
          ayuda={AYUDA_FB_TITULO}
          icono="facebook"
          maxLength={SEMANA.LIMITES_FACEBOOK.titulo}
          value={SEMANA.leerCampo(datos, 'facebook.titulo')}
          onChange={(e) => onCambiar(cambiarFacebook(datos, 'titulo', e.target.value))}
        />
        <label className="pv-campo">
          <span id="sem-fb-descripcion-etiqueta" className="pv-campo-etiqueta">
            {ETIQUETA_FB_DESCRIPCION}
          </span>
          <textarea
            id="sem-fb-descripcion"
            name="sem-fb-descripcion"
            className="pv-campo-control"
            rows={3}
            aria-labelledby="sem-fb-descripcion-etiqueta"
            aria-describedby="sem-fb-descripcion-ayuda"
            maxLength={SEMANA.LIMITES_FACEBOOK.descripcion}
            value={SEMANA.leerCampo(datos, 'facebook.descripcion')}
            onChange={(e) => onCambiar(cambiarFacebook(datos, 'descripcion', e.target.value))}
          />
          <span id="sem-fb-descripcion-ayuda" className="pv-campo-ayuda">
            {AYUDA_FB_DESCRIPCION}
          </span>
        </label>
      </fieldset>
    </div>
  );
}

/** Una copia de `datos` con `facebook.<campo>` cambiado; lo demás queda igual. */
export function cambiarFacebook(
  datos: Record<string, unknown>,
  campo: 'titulo' | 'descripcion',
  valor: string,
): Record<string, unknown> {
  return SEMANA.escribirCampo(structuredClone(datos), `facebook.${campo}`, valor);
}

/** El selector de tipo: los tipos publicados y, si el guardado ya no está, ese también (marcado). */
export function SelectTipo({
  id,
  valor,
  disponibles,
  onCambiar,
}: {
  id: string;
  valor: string;
  disponibles: TipoCampos[];
  onCambiar: (v: string) => void;
}) {
  const falta = valor !== '' && !disponibles.some((t) => t.clave === valor);
  return (
    <CampoSelect id={id} etiqueta="Tipo" value={valor} onChange={(e) => onCambiar(e.target.value)}>
      {falta && <option value={valor}>{`${valor} (ya no está)`}</option>}
      {disponibles.map((t) => (
        <option key={t.clave} value={t.clave}>
          {t.nombre}
        </option>
      ))}
    </CampoSelect>
  );
}

/** El pie de un cajón que crea o cambia: Cancelar y Guardar. */
export function PieGuardar({ ocupado, onCerrar, onGuardar }: { ocupado: boolean; onCerrar: () => void; onGuardar: () => void }) {
  return (
    <>
      <span className="sem-cajon-nota">Al guardar llega a la app; no hace falta publicar.</span>
      <Boton variante="fantasma" onClick={onCerrar}>
        Cancelar
      </Boton>
      <Boton ocupado={ocupado} onClick={onGuardar}>
        Guardar
      </Boton>
    </>
  );
}
