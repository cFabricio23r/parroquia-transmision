// La subida de la app: una sola por proceso (la usan el sincronizador, el resumen y el cierre de sesión).
import { controlSesion } from '../sesion/control';
import { guardiaEnVivo } from '../sesion/guardia';
import { almacenReportes } from './almacen';
import { crearSubida } from './subir';

export const subidaReportes = crearSubida({
  almacen: almacenReportes,
  cuentaId: () => controlSesion.tienda.obtener().cuenta?.usuarioId ?? null,
  enVivo: guardiaEnVivo.enVivo,
  sesion: controlSesion.sesion,
  cliente: controlSesion.cliente,
});
