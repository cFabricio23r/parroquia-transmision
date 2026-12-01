import { redirect } from 'next/navigation';
import { MENSAJES_ACCESO } from '../../../lib/mensajes-acceso';
import { idsDeMisMembresias, parroquiasVisibles } from '../../../lib/mis-parroquias';
import { etiquetaRol, etiquetaUsuario, inicial } from '../../../lib/persona';
import { clienteServidor } from '../../../lib/supabase/servidor';
import { usuarioActual } from '../../../lib/usuario-actual';
import { Boton } from '../../componentes/Boton';
import { Chip } from '../../componentes/Chip';
import { ID_CONTENIDO } from '../../componentes/Encabezado';
import { Grupo } from '../../componentes/Grupo';
import { Icono } from '../../componentes/Icono';
import { MarcoPagina } from '../../componentes/MarcoPagina';
import { FormCambiarClave } from './FormCambiarClave';
import { FormCuenta } from './FormCuenta';

export const metadata = { title: 'Mi cuenta · Parroquia en Vivo' };
export const dynamic = 'force-dynamic';

/** C2 · Mi cuenta (W-cuenta). */
export default async function Cuenta() {
  const sesion = await clienteServidor();
  const u = await usuarioActual(sesion);
  if (!u) redirect('/editor/entrar');
  // Sin versiones: Mi cuenta solo muestra los nombres (revisión).
  const [parroquias, membresias] = await Promise.all([parroquiasVisibles(sesion), idsDeMisMembresias(sesion, u.id)]);
  // Chips de la Decisión 10: el rol y una por parroquia asignada; un admin sin parroquias, «Todas las parroquias».
  // Si la base no respondió, la página sigue (el nombre y la contraseña se pueden cambiar) y en lugar de
  // las parroquias se dice que no se pudieron leer.
  const sinDatos = !parroquias || !membresias;
  const asignadas = sinDatos ? [] : parroquias.filter((p) => membresias.includes(p.id));
  const chips = (
    <>
      {(u.esAdmin || sinDatos || asignadas.length === 0) && <Chip tono="gris">{etiquetaRol(u.esAdmin)}</Chip>}
      {sinDatos && (
        <span className="pv-campo-error" role="alert">
          {MENSAJES_ACCESO['no-se-pudo-cargar'].texto}
        </span>
      )}
      {asignadas.map((p) => (
        <Chip key={p.id} tono="gris">
          {etiquetaRol(false)} · {p.nombre}
        </Chip>
      ))}
      {u.esAdmin && !sinDatos && asignadas.length === 0 && <Chip tono="gris">Todas las parroquias</Chip>}
    </>
  );
  return (
    <MarcoPagina usuario={{ etiqueta: etiquetaUsuario(u), inicial: inicial(u.nombre, u.correo) }}>
      <main id={ID_CONTENIDO} tabIndex={-1} className="pv-cuenta">
        <div className="pv-cuenta-cabeza">
          <Boton variante="fantasma" compacto href="/editor" className="pv-cuenta-volver">
            <Icono nombre="arrowl" tamano={14} />
            Volver
          </Boton>
          <h1 className="pv-cuenta-titulo">Mi cuenta</h1>
        </div>
        <div className="pv-cuenta-dos">
          <Grupo id="pv-cuenta-datos" titulo="Tus datos">
            <FormCuenta nombre={u.nombre ?? ''} correo={u.correo} chips={chips} />
          </Grupo>
          <Grupo id="pv-cuenta-clave" titulo="Cambiar contraseña">
            <FormCambiarClave />
          </Grupo>
        </div>
      </main>
    </MarcoPagina>
  );
}
