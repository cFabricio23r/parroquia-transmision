// Títulos en cámara (2026-11-27): la lista de la parroquia para la parte blanca de la barra sobre la cámara.
// El panel los muestra como botones en En vivo; los topes (12 títulos, 40 caracteres) son los de vicaria
// (`validarConfig`, `_validarTitulosCamara`).
import { Boton } from '../../../../componentes/Boton';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { Grupo } from '../../../../componentes/Grupo';

export const MAX_TITULOS_CAMARA = 12;
export const MAX_TITULO_CAMARA = 40;
export const AYUDA_TITULOS_CAMARA = 'Salen como botones en el panel, en En vivo. Quien transmite elige cuál se ve en la barra.';
export const SIN_TITULOS_CAMARA = 'Todavía no hay títulos. Si no agregas ninguno, la barra muestra el del tipo de transmisión.';
/** El conteo al lado del título: «3 de 12». */
export const textoConteoTitulos = (n: number) => `${n} de ${MAX_TITULOS_CAMARA}`;

export function ListaTitulosCamara({ titulos, onCambiar }: { titulos: string[]; onCambiar: (t: string[]) => void }) {
  const cambiarUno = (i: number, v: string) => onCambiar(titulos.map((t, j) => (j === i ? v : t)));
  return (
    <Grupo
      id="pv-titulos-camara-titulo"
      className="pv-titulos-camara"
      titulo={
        <span className="pv-seccion-titulo-fila">
          Títulos en cámara
          <span className="pv-conteo">{textoConteoTitulos(titulos.length)}</span>
        </span>
      }
      texto={AYUDA_TITULOS_CAMARA}
    >
      {titulos.length === 0 && <p className="pv-vacio pv-titulos-camara-vacio">{SIN_TITULOS_CAMARA}</p>}
      {titulos.length > 0 && (
        <div className="pv-titulos-camara-lista">
          {titulos.map((t, i) => (
            <div key={i} className="pv-titulo-camara">
              <CampoTexto
                id={`titulo-camara-${i}`}
                etiqueta={`Título ${i + 1}`}
                maxLength={MAX_TITULO_CAMARA}
                value={t}
                onChange={(e) => cambiarUno(i, e.target.value)}
              />
              <Boton variante="secundario" compacto aria-label={`Quitar el título ${i + 1}`} onClick={() => onCambiar(titulos.filter((_, j) => j !== i))}>
                Quitar
              </Boton>
            </div>
          ))}
        </div>
      )}
      <div className="pv-titulos-camara-agregar">
        <Boton variante="secundario" disabled={titulos.length >= MAX_TITULOS_CAMARA} onClick={() => onCambiar([...titulos, ''])}>
          Agregar título
        </Boton>
      </div>
    </Grupo>
  );
}
