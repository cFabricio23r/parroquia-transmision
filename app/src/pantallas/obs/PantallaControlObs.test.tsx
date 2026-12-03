// Pruebas de la pantalla que une «Conectar» y el control: qué se muestra según lo guardado,
// y qué se guarda y se borra. Las contraseñas son falsas.
import { act } from 'react';

import type { ClienteObs, EstadoCliente } from '../../obs/cliente';
import type { AlmacenObs } from '../../obs/almacenObs';
import type { Conexion } from '../../obs/protocolo';
import { dibujar } from './ayudaPruebas';
import PantallaControlObs from './PantallaControlObs';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
jest.mock('expo-camera', () => ({ useCameraPermissions: () => [{ granted: true }, jest.fn()], CameraView: () => null }));
jest.mock('expo-crypto', () => ({ digestStringAsync: jest.fn(), CryptoDigestAlgorithm: { SHA256: 'SHA-256' }, CryptoEncoding: { BASE64: 'base64' } }));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(async () => null), setItemAsync: jest.fn(), deleteItemAsync: jest.fn() }));
const mockDespierta = jest.fn(async (_etiqueta: string) => undefined);
const mockDuerme = jest.fn(async (_etiqueta: string) => undefined);
jest.mock('expo-keep-awake', () => ({ activateKeepAwakeAsync: (e: string) => mockDespierta(e), deactivateKeepAwake: (e: string) => mockDuerme(e) }));

const GUARDADA: Conexion = { ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' };

function armar(guardada: Conexion | null) {
  const datos: Record<string, Conexion> = guardada ? { 'ciudad-arce': guardada } : {};
  const almacen: AlmacenObs = {
    leer: jest.fn(async (s) => datos[s] ?? null),
    guardar: jest.fn(async (s, c) => {
      datos[s] = c;
    }),
    borrar: jest.fn(async (s) => {
      delete datos[s];
    }),
    borrarTodo: jest.fn(),
  };
  let alEstado: ((e: EstadoCliente) => void) | null = null;
  const conexiones: Conexion[] = [];
  const cliente: ClienteObs = {
    conectar: (c) => {
      conexiones.push(c);
    },
    cerrar: () => undefined,
    pedir: async () => ({}),
    alEstado: (f) => {
      alEstado = f;
      return () => undefined;
    },
    alEvento: () => () => undefined,
  };
  const onVolver = jest.fn();
  return dibujar(<PantallaControlObs slug="ciudad-arce" onVolver={onVolver} almacen={almacen} crearCliente={() => cliente} />).then((d) => ({
    ...d,
    almacen,
    conexiones,
    onVolver,
    datos,
    estado: (e: EstadoCliente) => act(async () => alEstado?.(e)),
  }));
}

beforeEach(() => jest.clearAllMocks());

describe('PantallaControlObs', () => {
  it('sin conexión guardada muestra «Conectar» y no conecta', async () => {
    const d = await armar(null);
    expect(d.textos()).toContain('Conecta este celular al OBS de la PC');
    expect(d.conexiones).toEqual([]);
  });
  it('con conexión guardada entra directo al control y conecta', async () => {
    const d = await armar(GUARDADA);
    expect(d.textos()).toContain('Conectando con OBS…');
    expect(d.conexiones).toEqual([GUARDADA]);
  });
  it('al conectar a mano guarda los datos de esa parroquia y pasa al control', async () => {
    const d = await armar(null);
    await d.tocar('Escribir los datos a mano');
    await d.escribir('Dirección de la PC', '10.0.0.7');
    await d.tocar('Conectar');
    const nueva = { ip: '10.0.0.7', puerto: 4455, clave: null };
    expect(d.almacen.guardar).toHaveBeenCalledWith('ciudad-arce', nueva);
    expect(d.conexiones).toEqual([nueva]);
    expect(d.textos()).toContain('Conectando con OBS…');
  });
  it('«Desconectar» confirmado borra lo guardado y vuelve a Preparar', async () => {
    const d = await armar(GUARDADA);
    await d.tocar('Desconectar');
    expect(d.almacen.borrar).not.toHaveBeenCalled();
    await d.tocar('Sí, desconectar');
    expect(d.almacen.borrar).toHaveBeenCalledWith('ciudad-arce');
    expect(d.onVolver).toHaveBeenCalledTimes(1);
  });
  it('volver no borra nada', async () => {
    const d = await armar(GUARDADA);
    await d.tocar('Volver a Preparar');
    expect(d.onVolver).toHaveBeenCalledTimes(1);
    expect(d.almacen.borrar).not.toHaveBeenCalled();
    expect(d.datos['ciudad-arce']).toEqual(GUARDADA);
  });
  it('«Corregir a mano» trae la dirección de antes, y volver de ahí regresa al control', async () => {
    const d = await armar(GUARDADA);
    await d.estado({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    await d.tocar('Corregir a mano');
    expect(d.boton('Dirección de la PC')!.props.value).toBe('192.168.1.20');
    expect(d.boton('Contraseña de OBS')!.props.value).toBe('');
    await d.tocar('Volver');
    await d.tocar('Volver');
    expect(d.onVolver).not.toHaveBeenCalled();
    expect(d.boton('Volver a Preparar')).toBeDefined();
    expect(d.datos['ciudad-arce']).toEqual(GUARDADA);
  });
  it('contraseña copiada a mano de OBS, que la muestra codificada: si no coincide, prueba una vez decodificada y guarda la que sirve', async () => {
    const d = await armar(null);
    await d.tocar('Escribir los datos a mano');
    await d.escribir('Dirección de la PC', '10.0.0.7');
    await d.escribir('Contraseña de OBS', 'a%20b%2Fc');
    await d.tocar('Conectar');
    expect(d.conexiones).toEqual([{ ip: '10.0.0.7', puerto: 4455, clave: 'a%20b%2Fc' }]);
    await d.estado({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    const decodificada = { ip: '10.0.0.7', puerto: 4455, clave: 'a b/c' };
    expect(d.conexiones[d.conexiones.length - 1]).toEqual(decodificada);
    expect(d.datos['ciudad-arce']).toEqual(decodificada);
    // Si tampoco coincide, no sigue probando: muestra el error.
    const cuantas = d.conexiones.length;
    await d.estado({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    expect(d.conexiones).toHaveLength(cuantas);
    expect(d.textos()).toContain('La contraseña no coincide con la de OBS.');
  });
  it('la contraseña guardada no entra en la pantalla', async () => {
    const d = await armar(GUARDADA);
    await d.estado({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    expect(d.todos((i) => Object.values(i.props).some((v) => typeof v === 'string' && v.includes('CLAVE-FALSA')))).toHaveLength(0);
  });
  it('la pantalla no se apaga mientras está abierto, y se suelta al cerrar', async () => {
    const d = await armar(GUARDADA);
    expect(mockDespierta).toHaveBeenCalledWith('control-obs');
    await act(async () => d.raiz.unmount());
    expect(mockDuerme).toHaveBeenCalledWith('control-obs');
  });
});
