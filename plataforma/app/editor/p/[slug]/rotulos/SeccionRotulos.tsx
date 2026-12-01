'use client';
// F6 · Rótulos y estilo (tablero W-rotulos): arriba, a todo el ancho, los rótulos de la misa dominical como salen;
// después, la letra y los colores (de la paleta de la parroquia), el diseño, la posición y los cargos sugeridos.
// Se escribe al apretar (plan 4, Decisiones 8–12); abrir la página no escribe nada.
import {
  conValor,
  disenoDe,
  errorColorRotulo,
  esquinasDe,
  FAMILIA_TIPOGRAFIA,
  NOTA_MINIMAL,
  notaAcento,
  OPCIONES_DISENO,
  OPCIONES_ESQUINAS,
  OPCIONES_POSICION,
  OPCIONES_TIPOGRAFIA,
  opcionesColorRotulo,
  posicionDe,
  tipografiaDe,
  usaCampo,
} from '../../../../../lib/editor/rotulos';
import { ROTULOS_DOMINICAL } from '../../../../../lib/editor/rotulos-ejemplo';
import { CajaRevisar } from '../../../../componentes/CajaRevisar';
import { Grupo } from '../../../../componentes/Grupo';
import { Interruptor } from '../../../../componentes/Interruptor';
import { ListaTipografias } from '../../../../componentes/ListaTipografias';
import { Segmentado } from '../../../../componentes/Segmentado';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador, useNotaVistaPrevia } from '../ProveedorBorrador';
import { CamaraRotulo } from './CamaraRotulo';
import { CampoCargos } from './CampoCargos';
import { CampoColorParroquia } from './CampoColorParroquia';

export const TEXTO_ROTULOS = 'Cómo se ven los textos que salen sobre la cámara.';
export const ETIQUETA_LOGO = 'Logo pequeño en la esquina mientras hay rótulo';
export const AYUDA_CARGOS = 'Salen en la ceja, arriba del nombre. En la app se puede escribir otro.';
export const NOTA_TEXTO_BARRA = 'El texto de la barra se edita en «Títulos en cámara» y en cada tipo.';
export const textoGaleriaRotulos = (n: number) =>
  `${n === 1 ? 'El único' : `Los ${n}`} que ofrece la app, en el orden de la misa. Sus textos se cargan en «Semana».`;
/** Dónde sale el rótulo y qué pasa mientras tanto con la cápsula y la barra. */
export const notaPosicion = (posicion: string, conLogo: boolean) =>
  `El rótulo sale ${(OPCIONES_POSICION.find((o) => o.valor === posicion) ?? OPCIONES_POSICION[0]).texto.toLowerCase()}. Mientras está arriba, ${
    conLogo ? 'la cápsula de la parroquia queda en el logo solo y la barra se esconde.' : 'la cápsula de la parroquia y la barra se esconden.'
  }`;

type Objeto = Record<string, unknown>;
const objeto = (v: unknown): Objeto => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {});
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const RE_HEX = /^#[0-9a-fA-F]{6}$/;

export function SeccionRotulos() {
  const { borrador, cambiar, estados } = useBorrador();
  const r = objeto(borrador.rotulos);
  const colores = borrador.colores;
  const { acento, principal, oscuro } = objeto(colores) as Record<string, string>;
  const diseno = disenoDe(r);
  const conLogo = r.logoEsquina !== false;
  useNotaVistaPrevia(
    <span className="pv-previa-notas">
      <span className="pv-campo-ayuda">{notaPosicion(posicionDe(r), conLogo)}</span>
      <span className="pv-campo-ayuda">{NOTA_TEXTO_BARRA}</span>
    </span>,
    `rotulos:${posicionDe(r)}:${conLogo}`,
  );
  const nota = notaAcento(colores, diseno);
  // Minimal no usa esquinas ni fondo: se deshabilitan, pero lo guardado no se borra (si se vuelve a otro diseño, sigue ahí).
  const conEsquinas = usaCampo(diseno, 'esquinas');
  // Con un error (por ejemplo, el acento se borró en Identidad) el campo se ve y se puede cambiar igual: si no, la
  // validación no deja publicar y no hay cómo arreglarlo sin salir de Minimal.
  const errorFondo = errorColorRotulo(colores, r.colorLado);
  const conFondo = usaCampo(diseno, 'colorLado') || errorFondo !== null;
  const conDegradado = conFondo && diseno === 'clasico' && !texto(r.colorLado) && RE_HEX.test(texto(oscuro));
  const cargos = Array.isArray(r.cargos) ? r.cargos.filter((c): c is string => typeof c === 'string') : [];
  const ocultos = objeto(objeto(objeto(borrador.tipos).ajustes).dominical).ocultarRotulos;
  const rotulos = ROTULOS_DOMINICAL.filter((x) => !(Array.isArray(ocultos) && ocultos.includes(x.id)));

  const poner = (clave: string, valor: unknown) => cambiar('rotulos', conValor(borrador.rotulos, clave, valor));

  return (
    <>
      <div className="pv-rotulos-arriba">
        <CabezaSeccion id="pv-titulo-rotulos" titulo="Rótulos y estilo" texto={TEXTO_ROTULOS} />
        {rotulos.length > 0 && (
          <Grupo id="pv-rotulos-galeria" titulo="Rótulos de la misa dominical" texto={textoGaleriaRotulos(rotulos.length)}>
            <ul className="pv-rotulos-galeria">
              {rotulos.map((x) => (
                <li key={x.id} className={x.id === 'persona' ? 'pv-rotulo pv-rotulo--actual' : 'pv-rotulo'}>
                  <CamaraRotulo rotulo={x.id} />
                  <span className="pv-rotulo-fila">
                    <span className="pv-rotulo-nombre">{x.nombre}</span>
                    <span className="pv-campo-ayuda">{x.lleva}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Grupo>
        )}
      </div>
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-rotulos">
        <Grupo id="pv-rotulos-letra" titulo="Letra y color">
          <ListaTipografias
            etiqueta="Tipografía"
            opciones={OPCIONES_TIPOGRAFIA}
            familias={FAMILIA_TIPOGRAFIA}
            valor={tipografiaDe(r)}
            onCambiar={(v) => poner('tipografia', v)}
          />
          <CampoColorParroquia
            id="rotulos-lado"
            etiqueta="Fondo del rótulo"
            opciones={opcionesColorRotulo(colores, 'colorLado', r.colorLado)}
            valor={texto(r.colorLado)}
            error={errorFondo}
            deshabilitado={!conFondo}
            nota={!conFondo ? NOTA_MINIMAL : conDegradado ? `Baja en degradado hasta el oscuro de la parroquia (${oscuro}).` : undefined}
            muestraSinValor={RE_HEX.test(texto(principal)) && RE_HEX.test(texto(oscuro)) ? `linear-gradient(135deg, ${principal}, ${oscuro})` : null}
            onCambiar={(v) => poner('colorLado', v || undefined)}
          />
          <CampoColorParroquia
            id="rotulos-linea"
            etiqueta="Línea de acento"
            opciones={opcionesColorRotulo(colores, 'colorLinea', r.colorLinea)}
            valor={texto(r.colorLinea)}
            error={errorColorRotulo(colores, r.colorLinea)}
            muestraSinValor={RE_HEX.test(texto(acento)) ? acento : null}
            onCambiar={(v) => poner('colorLinea', v || undefined)}
          />
          {nota && (
            <p className="pv-nota-acento">
              El texto claro sobre <b>{nota.hex}</b> tiene {nota.razon}:1. {nota.frase}
            </p>
          )}
          <CajaRevisar problemas={estados.rotulos.avisos} />
          <div className="pv-mostrar">
            <span className="pv-mostrar-nombre" aria-hidden="true">
              {ETIQUETA_LOGO}
            </span>
            <Interruptor etiqueta={ETIQUETA_LOGO} activo={conLogo} onCambiar={(v) => poner('logoEsquina', v ? undefined : false)} />
          </div>
        </Grupo>
        <Grupo id="pv-rotulos-diseno" titulo="Diseño y posición">
          <Segmentado etiqueta="Diseño" opciones={OPCIONES_DISENO} valor={diseno} onCambiar={(v) => poner('diseno', v)} />
          <Segmentado etiqueta="Posición" opciones={OPCIONES_POSICION} valor={posicionDe(r)} onCambiar={(v) => poner('posicion', v)} />
          <Segmentado
            etiqueta="Esquinas"
            opciones={OPCIONES_ESQUINAS}
            valor={esquinasDe(r)}
            onCambiar={(v) => poner('esquinas', v)}
            deshabilitado={!conEsquinas}
            nota={conEsquinas ? undefined : NOTA_MINIMAL}
          />
        </Grupo>
        <Grupo id="pv-rotulos-cargos" titulo="Cargos sugeridos para el rótulo de una persona" texto={AYUDA_CARGOS}>
          <CampoCargos cargos={cargos} onCambiar={(l) => poner('cargos', l)} />
        </Grupo>
      </section>
    </>
  );
}
