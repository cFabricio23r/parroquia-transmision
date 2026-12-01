'use client';
// F3 · Patrono y fiesta (AB/VicEdPatrono): el patrono con su imagen, el día y el mes de la fiesta
// (el día respeta el mes), el lema y desde cuándo corre la cuenta regresiva.
import { faltaCampo } from '../../../../../lib/editor/errores';
import { cambiarMes, CUENTA_POR_DEFECTO, diasDelMes, opcionesCuenta, textoCuenta } from '../../../../../lib/editor/fiesta';
import { hoyIso, MESES } from '../../../../../lib/fecha';
import { CampoSelect } from '../../../../componentes/CampoSelect';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { Grupo } from '../../../../componentes/Grupo';
import { CabezaSeccion } from '../CabezaSeccion';
import { CampoImagenBorrador, type ValorImagen } from '../CampoImagenBorrador';
import { useBorrador, useNotaVistaPrevia } from '../ProveedorBorrador';

export const TEXTO_PATRONO = 'Datos de la Portada de la fiesta.';
export const NOTA_GALERIA_PATRONO = 'Puedes sumar más imágenes del patrono en la Galería y elegir cuál usa cada tipo de transmisión.';
export const AYUDA_LEMA = 'Una frase corta. Sale en la franja de abajo de las pantallas.';

type Patrono = { nombre?: string; corto?: string; imagen?: ValorImagen };
type Fiesta = { dia?: number; mes?: number; lema?: string; cuentaDesdeDias?: number };

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const objeto = <T,>(v: unknown): T => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as T) : ({} as T));
const entero = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) ? v : undefined);

/** Decisión 19: sin lema, la nota explica por qué no se ve la franja; con lema no hace falta. */
export function notaPatrono(lema: string): string | null {
  return lema.trim() ? null : 'Sin lema no aparece la franja de abajo.';
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function SeccionPatrono() {
  const { borrador, cambiar } = useBorrador();
  const patrono = objeto<Patrono>(borrador.patrono);
  const fiesta = objeto<Fiesta>(borrador.fiesta);
  const dia = entero(fiesta.dia);
  const mes = entero(fiesta.mes);
  const cuenta = entero(fiesta.cuentaDesdeDias);
  useNotaVistaPrevia(notaPatrono(texto(fiesta.lema)), `patrono:${!!texto(fiesta.lema).trim()}`);

  const ponerPatrono = (c: Partial<Patrono>) => {
    const nuevo: Record<string, unknown> = { ...objeto<Patrono>(borrador.patrono), ...c };
    for (const [k, v] of Object.entries(c)) if (v === undefined) delete nuevo[k];
    cambiar('patrono', nuevo);
  };
  const ponerFiesta = (f: Record<string, unknown>) => {
    for (const k of Object.keys(f)) if (f[k] === undefined) delete f[k];
    cambiar('fiesta', f);
  };
  const actual = () => ({ ...objeto<Fiesta>(borrador.fiesta) }) as Record<string, unknown>;
  const maxDia = mes ? diasDelMes(mes) : 31;

  return (
    <>
      <CabezaSeccion titulo={<span id="pv-titulo-patrono">Patrono y fiesta</span>} texto={TEXTO_PATRONO} />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-patrono">
      <Grupo id="pv-patrono-patrono" titulo="Patrono">
        <CampoTexto id="patrono-nombre" etiqueta="Nombre del patrono" error={faltaCampo('patrono.nombre', patrono.nombre)} value={texto(patrono.nombre)} onChange={(e) => ponerPatrono({ nombre: e.target.value })} />
        <CampoTexto id="patrono-corto" etiqueta="Nombre corto" error={faltaCampo('patrono.corto', patrono.corto)} value={texto(patrono.corto)} onChange={(e) => ponerPatrono({ corto: e.target.value })} />
        <CampoTexto
          id="fiesta-lema"
          etiqueta="Lema"
          ayuda={AYUDA_LEMA}
          value={texto(fiesta.lema)}
          onChange={(e) => ponerFiesta({ ...actual(), lema: e.target.value === '' ? undefined : e.target.value })}
        />
      </Grupo>
      <Grupo id="pv-patrono-imagen" titulo="Imagen principal">
        <CampoImagenBorrador
          id="patrono-imagen"
          etiqueta="Imagen"
          ayuda="PNG o JPG vertical. Sale en Inicio, Portada, Avisos y Gracias."
          campo="patrono"
          valor={typeof patrono.imagen?.src === 'string' ? { src: patrono.imagen.src, alt: texto(patrono.imagen.alt) } : undefined}
          textoVacio="patrono"
          onCambiar={(v) => ponerPatrono({ imagen: v })}
        />
        <span className="pv-campo-ayuda">{NOTA_GALERIA_PATRONO}</span>
      </Grupo>
      <Grupo id="pv-patrono-fiesta" titulo="Fecha de la fiesta">
        <div className="pv-tres">
          <CampoSelect
            id="fiesta-dia"
            etiqueta="Día"
            error={faltaCampo('fiesta.dia', dia)}
            value={dia ?? ''}
            onChange={(e) => ponerFiesta({ ...actual(), dia: Number(e.target.value) })}
          >
            {dia === undefined && <option value="">Elige</option>}
            {Array.from({ length: maxDia }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            {dia !== undefined && dia > maxDia && <option value={dia}>{dia}</option>}
          </CampoSelect>
          <CampoSelect id="fiesta-mes" etiqueta="Mes" error={faltaCampo('fiesta.mes', mes)} value={mes ?? ''} onChange={(e) => ponerFiesta(cambiarMes(actual(), Number(e.target.value)))}>
            {mes === undefined && <option value="">Elige</option>}
            {MESES.map((m, i) => (
              <option key={m} value={i + 1}>
                {mayuscula(m)}
              </option>
            ))}
          </CampoSelect>
          <CampoSelect
            id="fiesta-cuenta"
            etiqueta="Cuenta regresiva"
            value={cuenta ?? CUENTA_POR_DEFECTO}
            onChange={(e) => ponerFiesta({ ...actual(), cuentaDesdeDias: Number(e.target.value) })}
          >
            {opcionesCuenta(cuenta).map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </CampoSelect>
        </div>
        {dia !== undefined && mes !== undefined && <span className="pv-campo-ayuda">{textoCuenta(dia, mes, cuenta ?? CUENTA_POR_DEFECTO, hoyIso())}</span>}
      </Grupo>
      </section>
    </>
  );
}
