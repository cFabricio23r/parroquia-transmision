import { redirect } from 'next/navigation';
import { logosDeParroquias } from '../../lib/logo-parroquia';
import { misParroquias } from '../../lib/mis-parroquias';
import { etiquetaUsuario, inicial } from '../../lib/persona';
import { clienteServidor } from '../../lib/supabase/servidor';
import { usuarioActual } from '../../lib/usuario-actual';
import { Boton } from '../componentes/Boton';
import { CajaInfo } from '../componentes/CajaInfo';
import { Chip } from '../componentes/Chip';
import { EmblemaParroquia } from '../componentes/EmblemaParroquia';
import { ID_CONTENIDO } from '../componentes/Encabezado';
import { Icono } from '../componentes/Icono';
import { MarcoPagina } from '../componentes/MarcoPagina';
import { MensajeEstado } from '../componentes/MensajeEstado';
import { Tarjeta } from '../componentes/Tarjeta';
import { salir } from './acciones-sesion';

export const metadata = { title: '¿Qué vas a editar? · Parroquia en Vivo' };
export const dynamic = 'force-dynamic';

/** C1 · Elegir parroquia (W-elegir-parroquia) y «Sin parroquia asignada» (A5). */
export default async function ElegirParroquia() {
  const sesion = await clienteServidor();
  const u = await usuarioActual(sesion);
  if (!u) redirect('/editor/entrar');
  // RLS: un coordinador ve solo sus parroquias; un administrador, todas.
  const parroquias = await misParroquias(sesion);
  const usuario = { etiqueta: etiquetaUsuario(u), inicial: inicial(u.nombre, u.correo) };
  // Si la base no respondió, un estado en español con «Volver a intentar» (no la página de error de Next).
  if (!parroquias) {
    return (
      <MarcoPagina usuario={usuario}>
        <main id={ID_CONTENIDO} tabIndex={-1} className="pv-sin-parroquia">
          <MensajeEstado
            codigo="no-se-pudo-cargar"
            rol="alert"
            nivel={1}
            accion={
              <Boton variante="secundario" href="/editor">
                Volver a intentar
              </Boton>
            }
          />
        </main>
      </MarcoPagina>
    );
  }
  // Con una sola parroquia se va directo a ella (un administrador se queda: necesita el enlace a la administración).
  if (parroquias.length === 1 && !u.esAdmin) redirect(`/editor/p/${parroquias[0].slug}`);

  if (!parroquias.length && !u.esAdmin) {
    return (
      <MarcoPagina usuario={usuario}>
        <main id={ID_CONTENIDO} tabIndex={-1} className="pv-sin-parroquia">
          <MensajeEstado
            codigo="sin-parroquia"
            rol="alert"
            nivel={1}
            accion={
              <form action={salir}>
                <Boton variante="secundario" type="submit">
                  Cerrar sesión
                </Boton>
              </form>
            }
          />
        </main>
      </MarcoPagina>
    );
  }

  const logos = await logosDeParroquias(
    sesion,
    parroquias.map((p) => ({ id: p.id, slug: p.slug, publicada: p.version !== null, logos: p.logos })),
  );

  return (
    <MarcoPagina usuario={usuario}>
      <main id={ID_CONTENIDO} tabIndex={-1} className="pv-elegir">
        <div className="pv-elegir-cabeza">
          <div>
            <h1 className="pv-elegir-titulo">¿Qué vas a editar?</h1>
            <p className="pv-elegir-texto">
              {u.esAdmin ? 'Administras la vicaría: ves todas las parroquias.' : 'Ves solo las parroquias que te asignaron.'}
            </p>
          </div>
          {u.esAdmin && (
            <Boton variante="secundario" href="/editor/admin">
              <Icono nombre="settings" />
              Administrar parroquias
            </Boton>
          )}
        </div>
        <Tarjeta>
          {parroquias.length ? (
            <ul className="pv-elegir-lista">
              {parroquias.map((p, i) => (
                <li key={p.id} className="pv-elegir-fila">
                  <span className="pv-elegir-emblema">
                    <EmblemaParroquia logo={logos[p.id]} tamano={22} grosor={1.75} />
                  </span>
                  <span className="pv-elegir-datos">
                    <span className="pv-elegir-nombre">{p.nombre}</span>
                    <span className="pv-elegir-slug">
                      {p.lugar && <>{p.lugar} · </>}
                      <span className="pv-mono">/{p.slug}</span>
                    </span>
                  </span>
                  <span className="pv-elegir-chips">
                    {p.desactivada ? (
                      <Chip tono="gris">Desactivada</Chip>
                    ) : p.version === null ? (
                      <>
                        <Chip tono="ambar">Falta publicar por primera vez</Chip>
                        <Chip tono="gris">Borrador</Chip>
                      </>
                    ) : (
                      <Chip tono="verde">Publicada · v{p.version}</Chip>
                    )}
                  </span>
                  <Boton variante={i === 0 ? 'primario' : 'secundario'} compacto href={`/editor/p/${p.slug}`} aria-label={`Editar ${p.nombre}`}>
                    Editar
                  </Boton>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pv-elegir-vacio">Todavía no hay parroquias.</p>
          )}
        </Tarjeta>
        <CajaInfo>Los cambios quedan como borrador hasta que los publicas. Cada parroquia publica por separado.</CajaInfo>
      </main>
    </MarcoPagina>
  );
}
