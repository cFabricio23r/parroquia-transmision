import { compararEs } from '../../../../lib/admin-textos';
import { todasLasFilas } from '../../../../lib/admin-parroquias';
import { listarRegistro } from '../../../../lib/registro';
import { servicioDeAdmin } from '../guardia';
import { CabezaSeccion } from '../../../componentes/CabezaSeccion';
import { CajaInfo } from '../../../componentes/CajaInfo';
import { ID_CONTENIDO } from '../../../componentes/Encabezado';
import { Tabla } from '../../../componentes/Tabla';
import { FiltroLugar } from './FiltroLugar';

export const metadata = { title: 'Registro · Administración · Parroquia en Vivo' };
export const dynamic = 'force-dynamic';

const COLUMNAS = [
  { titulo: 'Cuándo', ancho: '138px' },
  { titulo: 'Quién', ancho: '136px' },
  { titulo: 'Qué hizo', ancho: 'minmax(0, 1fr)' },
  { titulo: 'Parroquia', ancho: '236px' },
  { titulo: 'Tipo', ancho: '76px' },
];

/**
 * D3 · Registro de cambios (AB/VicAdminRegistro). Sin admin no lee nada (el layout muestra el aviso).
 * `?parroquia=<uuid>` filtra por parroquia; un valor que no es una parroquia conocida se ignora.
 */
export default async function Registro({ searchParams }: { searchParams: Promise<{ parroquia?: string }> }) {
  const { parroquia } = await searchParams;
  const servicio = await servicioDeAdmin();
  if (!servicio) return null;
  const parroquias = (
    await todasLasFilas<{ id: string; nombre: string }>((d, h) => servicio.from('parroquias').select('id, nombre').order('id').range(d, h))
  ).sort((a, b) => compararEs(a.nombre, b.nombre));
  const elegida = typeof parroquia === 'string' && parroquias.some((p) => p.id === parroquia) ? parroquia : '';
  const filas = await listarRegistro(servicio, elegida || undefined);
  return (
    <main id={ID_CONTENIDO} tabIndex={-1} className="pv-admin">
      <CabezaSeccion
        titulo="Registro de cambios"
        texto="Qué se hizo, quién y cuándo, en todas las parroquias."
        acciones={<FiltroLugar parroquias={parroquias} elegida={elegida} />}
      />
      <Tabla
        etiqueta="Registro de cambios"
        className="pv-tabla--registro"
        columnas={COLUMNAS}
        filas={filas.map((f) => ({
          clave: String(f.id),
          celdas: [
            <time key="c" dateTime={f.en}>
              {f.cuando}
            </time>,
            <b key="q">{f.quien}</b>,
            <span key="f">{f.frase}</span>,
            <span key="p" className="pv-admin-suave">
              {f.parroquia}
            </span>,
            <span key="t" className="pv-admin-suave">
              {f.chip.texto}
            </span>,
          ],
        }))}
      />
      {filas.length === 0 && <p className="pv-admin-nota">Todavía no hay cambios registrados.</p>}
      <CajaInfo icono="lock">
        Solo los administradores de la vicaría ven este registro. No guarda contraseñas ni el contenido de las transmisiones.
      </CajaInfo>
    </main>
  );
}
