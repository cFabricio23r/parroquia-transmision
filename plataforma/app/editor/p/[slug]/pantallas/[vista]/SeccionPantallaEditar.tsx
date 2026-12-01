'use client';
// F5 · Editar una pantalla (tableros W-pantalla-editar y W-pantalla-comunion): el fondo, el contenido (imagen,
// distribución, textos y qué se muestra), la letra y los tamaños, y «Volver a como venía». Todo se escribe con las ayudas de lib/editor/pantallas
// (plan 4, Decisiones 1–5 y 27): cualquier cambio pone `modo: 'personalizada'` y conserva lo que el
// editor no muestra. Abrir la página no escribe nada.
import Link from 'next/link';
import { useState } from 'react';
import { contraste, MIN_CONTRASTE } from '../../../../../../lib/contraste';
import { avisosDePantallas } from '../../../../../../lib/editor/estados';
import { MENSAJE_HEX, RE_HEX } from '../../../../../../lib/editor/imagen';
import {
  conEncuadre,
  conInterruptor,
  conLetra,
  conTamano,
  encendido,
  letraDe,
  LETRAS_DE_VISTA,
  OPCIONES_LETRA_FRASE_VISTA,
  OPCIONES_LETRA_TITULO_VISTA,
  FAMILIA_LETRA_FRASE,
  encuadreDe,
  fotoEncuadrable,
  OPCIONES_TAMANO_TEXTO,
  tamanoDe,
  type CualFoto,
  type CualTamano,
  fondoGaleriaInicial,
  imagenFijaInicial,
  opcionesFondoGaleria,
  opcionesImagenFija,
  opcionFondo,
  opcionImagen,
  ponerEnPantalla,
  ponerTexto,
  vistaEditor,
  volverComoVenia,
  type OpcionFondo,
  type OpcionImagen,
} from '../../../../../../lib/editor/pantallas';
import { hrefSeccion } from '../../../../../../lib/editor/secciones';
import { Boton } from '../../../../../componentes/Boton';
import { CajaRevisar } from '../../../../../componentes/CajaRevisar';
import { CampoColor } from '../../../../../componentes/CampoColor';
import { Chip } from '../../../../../componentes/Chip';
import { CampoSelect } from '../../../../../componentes/CampoSelect';
import { CampoTextoDePantalla } from './CampoTextoDePantalla';
import { DeslizadoresFoto } from '../../../../../componentes/DeslizadoresFoto';
import { Dialogo } from '../../../../../componentes/Dialogo';
import { Grupo } from '../../../../../componentes/Grupo';
import { Icono } from '../../../../../componentes/Icono';
import { Interruptor } from '../../../../../componentes/Interruptor';
import { ListaTipografias } from '../../../../../componentes/ListaTipografias';
import { Segmentado } from '../../../../../componentes/Segmentado';
import { FAMILIA_TIPOGRAFIA, OPCIONES_TIPOGRAFIA } from '../../../../../../lib/editor/rotulos';
import { CabezaSeccion } from '../../CabezaSeccion';
import { useBorrador, useNotaVistaPrevia } from '../../ProveedorBorrador';

export const NOTA_VISTA_PREVIA = 'La vista previa usa las pantallas de verdad, con el borrador.';
/** La nota debajo de la vista previa; las demás pantallas llevan la general. */
export const NOTA_DE_VISTA: Record<string, string> = {
  avisos: 'Muestra los avisos activos hoy, numerados. El orden se cambia en «Avisos fijos».',
  comunion: 'En la app es una escena más. Se lee entera: la oración va en letra común, no en cursiva.',
};
export const TEXTO_BORRADOR = 'Los cambios se guardan solos como borrador.';
export const MENSAJE_SIN_CONTRASTE = 'El texto blanco no se lee sobre este color. Elige uno más oscuro.';
export const MENSAJE_SIN_FOTOS = 'Todavía no hay fotos en la galería.';

type Objeto = Record<string, unknown>;
const objeto = (v: unknown): Objeto => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {});
const texto = (v: unknown) => (typeof v === 'string' ? v : '');

const OPCIONES_FONDO: { valor: OpcionFondo; texto: string }[] = [
  { valor: 'parroquia', texto: 'Colores de la parroquia' },
  { valor: 'galeria', texto: 'Foto de la galería' },
  { valor: 'color', texto: 'Color liso' },
];
const OPCIONES_IMAGEN: { valor: OpcionImagen; texto: string }[] = [
  { valor: 'tipo', texto: 'La del tipo de transmisión' },
  { valor: 'fija', texto: 'Siempre la misma' },
  { valor: 'ninguna', texto: 'Sin imagen' },
];
// En Comunión, sin elegir otra, sale siempre la custodia (pantallas.js).
const OPCIONES_IMAGEN_COMUNION = OPCIONES_IMAGEN.map((o) => (o.valor === 'tipo' ? { ...o, texto: 'La custodia' } : o));
export const NOTA_CUSTODIA_COMUNION = 'La custodia, aunque la transmisión de ese día use otra imagen.';
const OPCIONES_DISTRIBUCION = [
  { valor: 'derecha', texto: 'Imagen a la derecha' },
  { valor: 'izquierda', texto: 'Imagen a la izquierda' },
  { valor: 'centro', texto: 'Centrado' },
];

/** Los tamaños de texto de cada pantalla (Avisos no tiene frase; Producción, solo el nombre; EN VIVO, ninguno; Horarios no está en el editor). */
const TAMANOS_DE_VISTA: Record<string, { cual: CualTamano; etiqueta: string }[]> = {
  inicio: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }, { cual: 'frase', etiqueta: 'Tamaño de la frase' }],
  portada: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }, { cual: 'frase', etiqueta: 'Tamaño de la frase' }],
  evento: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }, { cual: 'frase', etiqueta: 'Tamaño de la frase' }],
  gracias: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }, { cual: 'frase', etiqueta: 'Tamaño de la frase' }],
  avisos: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }],
  comunion: [{ cual: 'titulo', etiqueta: 'Tamaño del título' }, { cual: 'frase', etiqueta: 'Tamaño de la oración' }],
  produccion: [{ cual: 'titulo', etiqueta: 'Tamaño del nombre' }],
};

/** El color de «Color liso» al elegirlo: el oscuro de la parroquia si se lee con blanco; si no, #0c3562. */
function colorInicial(colores: unknown): string {
  const oscuro = objeto(colores).oscuro;
  return typeof oscuro === 'string' && RE_HEX.test(oscuro) && contraste('#ffffff', oscuro) >= MIN_CONTRASTE ? oscuro : '#0c3562';
}

/** Decisión 2: el error de «Color del fondo», o nada si se puede escribir. */
export function errorColorFondo(v: string): string | undefined {
  if (!RE_HEX.test(v)) return MENSAJE_HEX;
  if (contraste('#ffffff', v) < MIN_CONTRASTE) return MENSAJE_SIN_CONTRASTE;
  return undefined;
}

export function SeccionPantallaEditar({ vista }: { vista: string }) {
  const { datos, borrador, cambiar } = useBorrador();
  const v = vistaEditor(vista);
  useNotaVistaPrevia(NOTA_DE_VISTA[vista] ?? NOTA_VISTA_PREVIA, `pantalla:${vista}`);
  const [sinFotos, setSinFotos] = useState(false);
  const [textoColor, setTextoColor] = useState<string | null>(null);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [confirmar, setConfirmar] = useState(false);
  const hrefPantallas = hrefSeccion(datos.slug, 'pantallas');

  if (!v) {
    return (
      <CabezaSeccion titulo="Esa pantalla no existe" texto="Vuelve a la lista de pantallas.">
        <Link href={hrefPantallas} className="pv-enlace">
          Pantallas
        </Link>
      </CabezaSeccion>
    );
  }

  const todas = objeto(borrador.pantallas);
  const existe = Object.hasOwn(todas, vista);
  const p = objeto(todas[vista]);
  const fondo = objeto(p.fondo);
  const poner = (cambio: Objeto) => cambiar('pantallas', ponerEnPantalla(borrador.pantallas, vista, cambio));

  const elegirFondo = (o: OpcionFondo) => {
    setTextoColor(null);
    if (o !== 'galeria') setSinFotos(false);
    if (o === opcionFondo(p)) return;
    if (o === 'parroquia') return poner({ fondo: undefined });
    if (o === 'color') return poner({ fondo: { tipo: 'color', color: colorInicial(borrador.colores) } });
    const id = fondoGaleriaInicial(borrador);
    if (!id) return setSinFotos(true);
    poner({ fondo: { tipo: 'imagen', imagen: id } });
  };
  const elegirImagen = (o: OpcionImagen) => {
    if (o === opcionImagen(p)) return;
    if (o === 'tipo') return poner({ imagen: undefined });
    if (o === 'ninguna') return poner({ imagen: 'ninguna' });
    poner({ imagen: imagenFijaInicial(borrador) });
  };
  const ponerInterruptor = (e: Parameters<typeof encendido>[1], valor: boolean) => {
    const nuevo = conInterruptor(p, e, valor);
    poner({ ocultar: nuevo.ocultar, mostrar: nuevo.mostrar });
  };
  const imagenPatrono = (borrador.patrono as { imagen?: { src?: unknown } } | undefined)?.imagen?.src;
  const conImagenPatrono = typeof imagenPatrono === 'string' && imagenPatrono !== '';
  const deslizadores = (cual: CualFoto, titulo: string) =>
    fotoEncuadrable(p, cual, vista, conImagenPatrono) !== null && (
      <DeslizadoresFoto
        titulo={titulo}
        valores={encuadreDe(p, cual, vista)}
        onCambiar={(valores) => poner({ encuadre: conEncuadre(p, cual, valores, vista).encuadre })}
        onVolver={() => poner({ encuadre: conEncuadre(p, cual, null, vista).encuadre })}
      />
    );
  const escribir = (clave: string, valor: string) => {
    setTextos((t) => ({ ...t, [clave]: valor }));
    poner({ textos: ponerTexto(p, clave, valor).textos });
  };

  const colorMostrado = textoColor ?? texto(fondo.color);
  const errorColor = textoColor !== null ? errorColorFondo(textoColor) : undefined;
  const opcionesFoto = opcionesFondoGaleria(borrador);
  const fotoActual = texto(fondo.imagen);
  const imagenActual = texto(p.imagen);
  const opcionesImagen = opcionesImagenFija(borrador, imagenActual);
  const tamanos = TAMANOS_DE_VISTA[vista] ?? [];
  const letras = LETRAS_DE_VISTA[vista] ?? [];

  const enComunion = vista === 'comunion';
  const textosDeVista = v.textos.length > 0 && (
    <>
      {v.textos.map((t) => (
        <CampoTextoDePantalla
          key={t.clave}
          campo={t}
          valor={textos[t.clave] ?? texto(objeto(p.textos)[t.clave])}
          onCambiar={(valor) => escribir(t.clave, valor)}
        />
      ))}
    </>
  );
  const imagenGrande = v.conFondoEImagen && (
    <div className="pv-grupo-parte">
      <Segmentado
        etiqueta="Imagen grande"
        opciones={vista === 'comunion' ? OPCIONES_IMAGEN_COMUNION : OPCIONES_IMAGEN}
        valor={opcionImagen(p)}
        onCambiar={elegirImagen}
        nota={vista === 'comunion' && opcionImagen(p) === 'tipo' ? NOTA_CUSTODIA_COMUNION : undefined}
      />
      {opcionImagen(p) === 'fija' && (
        <CampoSelect id="pantalla-imagen" etiqueta="¿Cuál imagen?" value={imagenActual} onChange={(e) => poner({ imagen: e.target.value })}>
          {!opcionesImagen.some((o) => o.valor === imagenActual) && <option value={imagenActual}>{imagenActual}</option>}
          {opcionesImagen.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </CampoSelect>
      )}
      {deslizadores('imagen', 'Mover la foto')}
      <CajaRevisar problemas={avisosDePantallas(borrador, vista)} />
    </div>
  );
  const letraYTamano = (
    <>
      {tamanos.length > 0 && (
        <div className="pv-dos pv-dos--tamanos">
          {tamanos.map((t) => (
            <Segmentado
              key={t.cual}
              etiqueta={t.etiqueta}
              opciones={OPCIONES_TAMANO_TEXTO}
              valor={tamanoDe(p, t.cual)}
              onCambiar={(valor) => poner({ tamanos: conTamano(p, t.cual, valor).tamanos })}
            />
          ))}
        </div>
      )}
      {letras.length > 0 && (
        <div className="pv-dos">
          {letras.map((cual) => {
            // Producción no sigue el estilo de todas las pantallas: su letra de siempre es Montserrat.
            const enProduccion = vista === 'produccion';
            const deSiempre = enProduccion ? 'montserrat' : '';
            const titulo = cual === 'titulo';
            return (
              <ListaTipografias
                key={cual}
                etiqueta={enProduccion ? 'Letra del nombre' : titulo ? 'Letra del título' : 'Letra de la frase'}
                nombre={`pantalla-letra-${cual}`}
                opciones={enProduccion ? OPCIONES_TIPOGRAFIA : titulo ? OPCIONES_LETRA_TITULO_VISTA : OPCIONES_LETRA_FRASE_VISTA}
                familias={titulo ? FAMILIA_TIPOGRAFIA : FAMILIA_LETRA_FRASE}
                valor={letraDe(p, cual, deSiempre)}
                onCambiar={(valor) => poner({ letras: conLetra(p, cual, valor, deSiempre).letras })}
              />
            );
          })}
        </div>
      )}
    </>
  );

  return (
    <>
      <CabezaSeccion
        id="pv-titulo-pantalla"
        migas={[{ texto: 'Pantallas', href: hrefPantallas }, { texto: v.nombre }]}
        titulo={v.nombre}
        chip={p.modo === 'personalizada' ? <Chip tono="azul">Personalizada</Chip> : undefined}
        texto={v.descripcion}
      />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-pantalla">
        {enComunion && (
          <>
            <Grupo id="pv-pantalla-textos" titulo="Textos">
              {textosDeVista}
            </Grupo>
            <Grupo id="pv-pantalla-letra" titulo="Imagen y tamaños">
              {imagenGrande}
              {letraYTamano}
            </Grupo>
          </>
        )}

        {v.conFondoEImagen && (
          <Grupo id="pv-pantalla-fondo" titulo="Fondo">
            <Segmentado etiqueta="Tipo de fondo" opciones={OPCIONES_FONDO} valor={opcionFondo(p)} onCambiar={elegirFondo} />
            {opcionFondo(p) === 'galeria' && (
              <CampoSelect
                id="pantalla-foto"
                etiqueta="¿Cuál foto?"
                value={fotoActual}
                onChange={(e) => poner({ fondo: { ...fondo, tipo: 'imagen', imagen: e.target.value } })}
              >
                {!opcionesFoto.some((o) => o.valor === fotoActual) && <option value={fotoActual}>{fotoActual}</option>}
                {opcionesFoto.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.texto}
                  </option>
                ))}
              </CampoSelect>
            )}
            {opcionFondo(p) === 'color' && (
              <CampoColor
                id="pantalla-color"
                etiqueta="Color del fondo"
                valor={colorMostrado}
                error={errorColor}
                onCambiar={(c) => {
                  setTextoColor(c);
                  if (!errorColorFondo(c)) poner({ fondo: { tipo: 'color', color: c } });
                }}
              />
            )}
            {deslizadores('fondo', 'Mover la foto del fondo')}
            {sinFotos && opcionFondo(p) !== 'galeria' && (
              <p className="pv-nota-campo" role="status">
                {MENSAJE_SIN_FOTOS}{' '}
                <Link href={hrefSeccion(datos.slug, 'galeria')} className="pv-enlace pv-enlace--12">
                  Ir a Galería
                </Link>
              </p>
            )}
          </Grupo>
        )}

        <Grupo id="pv-que-se-muestra" titulo="Contenido">
          {!enComunion && imagenGrande}
          {v.conFondoEImagen && (
            <Segmentado
              etiqueta="Distribución"
              opciones={OPCIONES_DISTRIBUCION}
              valor={texto(p.distribucion) || 'izquierda'}
              onCambiar={(d) => poner({ distribucion: d })}
            />
          )}
          {!enComunion && textosDeVista}
          <div className="pv-mostrar-lista">
            {v.interruptores.map((i) => (
              <div key={i.elemento} className="pv-mostrar">
                <span className="pv-mostrar-textos">
                  <span className="pv-mostrar-nombre" aria-hidden="true">
                    {i.etiqueta}
                  </span>
                  {i.ayuda && (
                    <span id={`pv-ayuda-${i.elemento}`} className="pv-campo-ayuda">
                      {i.ayuda}
                    </span>
                  )}
                </span>
                <Interruptor
                  etiqueta={i.etiqueta}
                  activo={encendido(p, i.elemento)}
                  describidoPor={i.ayuda ? `pv-ayuda-${i.elemento}` : undefined}
                  onCambiar={(valor) => ponerInterruptor(i.elemento, valor)}
                />
              </div>
            ))}
          </div>
        </Grupo>

        {!enComunion && tamanos.length + letras.length > 0 && (
          <Grupo id="pv-pantalla-letra" titulo="Letra y tamaño">
            {letraYTamano}
          </Grupo>
        )}

        <div className="pv-seccion-pie">
          {existe ? (
            <Boton variante="fantasma" onClick={() => setConfirmar(true)}>
              <Icono nombre="refresh" />
              Volver a como venía
            </Boton>
          ) : (
            <span />
          )}
          <span className="pv-campo-ayuda">{TEXTO_BORRADOR}</span>
        </div>
        <Dialogo abierto={confirmar} titulo="Volver a como venía" onCerrar={() => setConfirmar(false)}>
          <p className="pv-dialogo-texto">La pantalla de {v.nombre} vuelve a verse como viene. Lo que cambiaste aquí se borra.</p>
          <div className="pv-dialogo-acciones">
            <Boton variante="fantasma" onClick={() => setConfirmar(false)}>
              Cancelar
            </Boton>
            <Boton
              onClick={() => {
                setConfirmar(false);
                setTextos({});
                setTextoColor(null);
                setSinFotos(false);
                cambiar('pantallas', volverComoVenia(borrador.pantallas, vista));
              }}
            >
              Sí, volver
            </Boton>
          </div>
        </Dialogo>
      </section>
    </>
  );
}
