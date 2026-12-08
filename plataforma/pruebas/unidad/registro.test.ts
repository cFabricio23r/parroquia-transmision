import { describe, expect, it } from 'vitest';
import { ACCIONES_VISIBLES, chipRegistro, fraseRegistro, parroquiaRegistro, quienRegistro } from '../../lib/registro';

const persona = (nombres: Record<string, string>) => (id: string) => nombres[id] ?? null;
const sinNadie = () => null;

describe('fraseRegistro (Decisión 16)', () => {
  it('una frase por acción, sin la parroquia (tiene su columna)', () => {
    const f = (accion: string, detalle: Record<string, unknown> = {}, quien: (id: string) => string | null = sinNadie) => fraseRegistro({ accion, detalle }, quien);
    const fabricio = persona({ u1: 'Fabricio Ramírez' });
    expect(f('publicar', { numero: 4 })).toBe('Publicó la versión 4');
    expect(f('restaurar', { numero: 2, nuevo: 5 })).toBe('Volvió a la versión 2 y la publicó como versión 5');
    expect(f('invitar', { correo: 'maria.lopez@correo.com' })).toBe('Invitó a maria.lopez@correo.com');
    expect(f('aceptar_invitacion', { correo: 'x@y', rol: 'coordinador' })).toBe('Aceptó la invitación');
    expect(f('aceptar_invitacion', { correo: 'x@y', rol: 'administrador' })).toBe('Aceptó la invitación de administrador');
    expect(f('asignar', { usuario_id: 'u1' }, fabricio)).toBe('Asignó a Fabricio Ramírez');
    expect(f('quitar_acceso', { usuario_id: 'u1' }, fabricio)).toBe('Quitó el acceso de Fabricio Ramírez');
    expect(f('quitar_acceso', { usuario_id: 'u9' })).toBe('Quitó el acceso de una cuenta borrada');
    expect(f('anular_invitacion', { correo: 'p@x' })).toBe('Anuló la invitación de p@x');
    expect(f('crear_parroquia', { slug: 's', nombre: 'Santa Ana' })).toBe('Creó la parroquia');
    expect(f('desactivar', { slug: 's', nombre: 'Viejo' })).toBe('Desactivó la parroquia');
    expect(f('reactivar')).toBe('Reactivó la parroquia');
    expect(f('cambiar_visible', { nombre: 'X', visible: true })).toBe('Mostró la parroquia en la app');
    expect(f('cambiar_visible', { nombre: 'X', visible: false })).toBe('Quitó la parroquia de la app');
  });
  it('borrar un reporte dice su fecha, con el año si no es el actual', () => {
    const f = (detalle: Record<string, unknown>) => fraseRegistro({ accion: 'borrar_reporte', detalle }, sinNadie, new Date('2026-12-01T12:00:00Z'));
    expect(f({ fecha: '2026-11-29' })).toBe('Borró el reporte del 29 de noviembre');
    expect(f({ fecha: '2025-11-01' })).toBe('Borró el reporte del 1 de noviembre de 2025');
    for (const fecha of [undefined, null, 'x', '2026-13-01', 20261129]) expect(f({ fecha })).toBe('Borró un reporte');
  });
  it('una acción desconocida se devuelve tal cual', () => {
    expect(fraseRegistro({ accion: 'otra_cosa', detalle: {} }, sinNadie)).toBe('otra_cosa');
  });
});

describe('parroquiaRegistro (columna Parroquia)', () => {
  it('el nombre actual; borrada, el del detalle; sin nombre, «Parroquia eliminada»; «—» si no es de ninguna', () => {
    expect(parroquiaRegistro({ accion: 'publicar', detalle: { nombre: 'Viejo' }, parroquia: 'Santa Lucía' })).toBe('Santa Lucía');
    expect(parroquiaRegistro({ accion: 'crear_parroquia', detalle: { nombre: 'Santa Ana' }, parroquia: null })).toBe('Santa Ana');
    expect(parroquiaRegistro({ accion: 'desactivar', detalle: {}, parroquia: null })).toBe('Parroquia eliminada');
    expect(parroquiaRegistro({ accion: 'aceptar_invitacion', detalle: { rol: 'administrador' }, parroquia: null })).toBe('—');
    expect(parroquiaRegistro({ accion: 'aceptar_invitacion', detalle: { rol: 'coordinador' }, parroquia: null })).toBe('Parroquia eliminada');
  });
});

describe('chipRegistro', () => {
  it('tipos y tonos', () => {
    expect(chipRegistro('publicar')).toEqual({ texto: 'Publicación', tono: 'verde' });
    expect(chipRegistro('restaurar')).toEqual({ texto: 'Publicación', tono: 'verde' });
    expect(chipRegistro('invitar')).toEqual({ texto: 'Acceso', tono: 'azul' });
    expect(chipRegistro('quitar_acceso')!.tono).toBe('ambar');
    expect(chipRegistro('anular_invitacion')!.tono).toBe('ambar');
    expect(chipRegistro('crear_parroquia')).toEqual({ texto: 'Parroquia', tono: 'gris' });
    expect(chipRegistro('cambiar_visible')).toEqual({ texto: 'Parroquia', tono: 'gris' });
    expect(chipRegistro('borrar_reporte')).toEqual({ texto: 'Parroquia', tono: 'ambar' });
    expect(chipRegistro('guardar_borrador')).toBeNull();
  });
  it('ACCIONES_VISIBLES son las 15 y todas tienen chip', () => {
    expect(ACCIONES_VISIBLES).toHaveLength(15);
    expect(ACCIONES_VISIBLES).toContain('cambiar_visible');
    for (const a of ACCIONES_VISIBLES) expect(chipRegistro(a)).not.toBeNull();
    expect(ACCIONES_VISIBLES).not.toContain('guardar_borrador');
  });
});

describe('App y transmisión (3c)', () => {
  it('frases de la clave y de los ajustes', () => {
    const f = (accion: string, detalle: Record<string, unknown>) => fraseRegistro({ accion, detalle }, sinNadie);
    expect(f('cambiar_clave_transmision', { nombre: 'X', cambio: 'guardar' })).toBe('Guardó la clave de transmisión');
    expect(f('cambiar_clave_transmision', { nombre: 'X', cambio: 'reemplazar' })).toBe('Cambió la clave de transmisión');
    expect(f('cambiar_clave_transmision', { nombre: 'X', cambio: 'quitar' })).toBe('Quitó la clave de transmisión');
    expect(f('cambiar_ajustes_app', { campos: ['servidor', 'estiloFinal'] })).toBe('Cambió los ajustes de la app: servidor y pantalla final');
    expect(f('cambiar_ajustes_app', { campos: ['servidor', 'calidadDefecto', 'estiloFinal'] })).toBe(
      'Cambió los ajustes de la app: servidor, calidad por defecto y pantalla final',
    );
  });
  it('frases de la clave de YouTube', () => {
    const f = (accion: string, detalle: Record<string, unknown>) => fraseRegistro({ accion, detalle }, sinNadie);
    expect(f('cambiar_clave_youtube', { nombre: 'X', cambio: 'guardar' })).toBe('Guardó la clave de YouTube');
    expect(f('cambiar_clave_youtube', { nombre: 'X', cambio: 'reemplazar' })).toBe('Cambió la clave de YouTube');
    expect(f('cambiar_clave_youtube', { nombre: 'X', cambio: 'quitar' })).toBe('Quitó la clave de YouTube');
    expect(chipRegistro('cambiar_clave_youtube')).toEqual(chipRegistro('cambiar_clave_transmision'));
    expect(chipRegistro('cambiar_clave_youtube')).toEqual({ texto: 'Parroquia', tono: 'gris' });
  });
  it('chips grises de Parroquia', () => {
    expect(chipRegistro('cambiar_clave_transmision')).toEqual({ texto: 'Parroquia', tono: 'gris' });
    expect(chipRegistro('cambiar_ajustes_app')).toEqual({ texto: 'Parroquia', tono: 'gris' });
  });
});

describe('quienRegistro (Decisión 17)', () => {
  it('nombre visible, (admin) y raya', () => {
    expect(quienRegistro({ nombre: 'María López', correo: 'm@x', esAdmin: true })).toBe('María López (admin)');
    expect(quienRegistro({ nombre: null, correo: 'm@x', esAdmin: false })).toBe('m@x');
    expect(quienRegistro(null)).toBe('—');
  });
});
