// Pruebas de render de «Conectar»: pasos, lector del QR de OBS y datos a mano. Las contraseñas son falsas.
import { act, type ComponentProps } from 'react';

import { dibujar } from './ayudaPruebas';
import ConectarObs from './ConectarObs';

let mockPermiso: { granted: boolean } | null = { granted: true };
const mockPedir = jest.fn(async () => ({ granted: true }));
let mockAlLeer: ((r: { data: string; type: string }) => void) | null = null;
let mockAjustes: unknown = null;
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [mockPermiso, mockPedir],
  CameraView: (p: { onBarcodeScanned?: (r: { data: string; type: string }) => void; barcodeScannerSettings?: unknown }) => {
    mockAlLeer = p.onBarcodeScanned ?? null;
    mockAjustes = p.barcodeScannerSettings;
    return null;
  },
}));

beforeEach(() => {
  mockPermiso = { granted: true };
  mockPedir.mockClear();
  mockPedir.mockResolvedValue({ granted: true });
  mockAlLeer = null;
  mockAjustes = null;
});

function mostrar(mas: Partial<ComponentProps<typeof ConectarObs>> = {}) {
  const f = { onConectar: jest.fn(), onVolver: jest.fn() };
  return dibujar(<ConectarObs {...f} {...mas} />).then((d) => ({ ...d, ...f }));
}
const leer = (data: string) =>
  act(async () => {
    mockAlLeer?.({ data, type: 'qr' });
  });

describe('ConectarObs: pasos', () => {
  it('explica los tres pasos en OBS y que hace falta el mismo wifi', async () => {
    const d = await mostrar();
    const t = d.textos().replace(/ \| /g, '');
    expect(t).toContain('Conecta este celular al OBS de la PC');
    expect(t).toContain('Abre Herramientas y entra a Ajustes del servidor WebSocket.');
    expect(t).toContain('Marca Habilitar servidor WebSocket y toca Aplicar.');
    expect(t).toContain('Solo la primera vez.');
    expect(t).toContain('Toca Mostrar información de conexión. Sale un código QR en la pantalla.');
    expect(t).toContain('El celular y la PC tienen que estar en el mismo wifi. No hace falta internet.');
    expect(t).toContain('La contraseña de OBS se guarda solo en este celular.');
    expect(d.boton('Escanear el código de OBS')).toBeDefined();
    expect(d.boton('Escribir los datos a mano')).toBeDefined();
  });
  it('volver avisa', async () => {
    const d = await mostrar();
    await d.tocar('Volver');
    expect(d.onVolver).toHaveBeenCalledTimes(1);
  });
});

describe('ConectarObs: lector', () => {
  it('lee solo códigos QR, y uno de OBS conecta', async () => {
    const d = await mostrar();
    await d.tocar('Escanear el código de OBS');
    expect(mockAjustes).toEqual({ barcodeTypes: ['qr'] });
    await leer('obsws://192.168.1.20:4455/CLAVE-FALSA');
    expect(d.onConectar).toHaveBeenCalledWith({ ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' }, 'qr');
  });
  it('un QR que no es de OBS muestra el aviso y no conecta', async () => {
    const d = await mostrar();
    await d.tocar('Escanear el código de OBS');
    await leer('https://facebook.com');
    expect(d.onConectar).not.toHaveBeenCalled();
    expect(d.textos()).toContain('Ese código no es de OBS. Busca el que sale en «Mostrar información de conexión».');
    await leer('obsws://192.168.1.20:4455');
    expect(d.onConectar).toHaveBeenCalledWith({ ip: '192.168.1.20', puerto: 4455, clave: null }, 'qr');
  });
  it('el mismo código leído varias veces conecta una sola vez', async () => {
    const d = await mostrar();
    await d.tocar('Escanear el código de OBS');
    await leer('obsws://192.168.1.20:4455/x');
    await leer('obsws://192.168.1.20:4455/x');
    expect(d.onConectar).toHaveBeenCalledTimes(1);
  });
  it('sin permiso lo pide; si lo niegan, queda solo escribir a mano', async () => {
    mockPermiso = { granted: false };
    mockPedir.mockResolvedValue({ granted: false });
    const d = await mostrar();
    await d.tocar('Escanear el código de OBS');
    expect(mockPedir).toHaveBeenCalledTimes(1);
    expect(mockAlLeer).toBeNull();
    expect(d.textos()).toContain('Sin permiso de cámara no se puede leer el código.');
    expect(d.boton('Escanear el código de OBS')).toBeUndefined();
    expect(d.boton('Escribir los datos a mano')).toBeDefined();
  });
  it('si dan el permiso, abre el lector', async () => {
    mockPermiso = { granted: false };
    // Como el hook de verdad: al darlo, el permiso que devuelve pasa a concedido.
    mockPedir.mockImplementation(async () => (mockPermiso = { granted: true }));
    const d = await mostrar();
    await d.tocar('Escanear el código de OBS');
    expect(mockAlLeer).not.toBeNull();
  });
  it('si empieza en el lector sin permiso, no abre la cámara: lo pide, y si lo niegan vuelve a los pasos', async () => {
    mockPermiso = { granted: false };
    mockPedir.mockResolvedValue({ granted: false });
    const d = await mostrar({ inicio: 'escaner' });
    expect(mockAlLeer).toBeNull();
    expect(mockPedir).toHaveBeenCalledTimes(1);
    expect(d.textos()).toContain('Sin permiso de cámara no se puede leer el código.');
  });
  it('puede empezar en el lector', async () => {
    await mostrar({ inicio: 'escaner' });
    expect(mockAlLeer).not.toBeNull();
  });
});

describe('ConectarObs: datos a mano', () => {
  it('tres campos, con 4455 puesto y la contraseña oculta', async () => {
    const d = await mostrar();
    await d.tocar('Escribir los datos a mano');
    expect(d.boton('Dirección de la PC')!.props.value).toBe('');
    expect(d.boton('Puerto')!.props.value).toBe('4455');
    expect(d.boton('Contraseña de OBS')!.props.secureTextEntry).toBe(true);
    await d.tocar('Ver la contraseña');
    expect(d.boton('Contraseña de OBS')!.props.secureTextEntry).toBe(false);
    expect(d.boton('Ocultar la contraseña')).toBeDefined();
  });
  it('datos válidos conectan', async () => {
    const d = await mostrar();
    await d.tocar('Escribir los datos a mano');
    await d.escribir('Dirección de la PC', ' 192.168.1.20 ');
    await d.escribir('Contraseña de OBS', 'CLAVE-FALSA');
    await d.tocar('Conectar');
    expect(d.onConectar).toHaveBeenCalledWith({ ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' }, 'manual');
  });
  it('una dirección rara no conecta y dice qué revisar', async () => {
    const d = await mostrar();
    await d.tocar('Escribir los datos a mano');
    await d.escribir('Dirección de la PC', 'hola mundo');
    await d.tocar('Conectar');
    expect(d.onConectar).not.toHaveBeenCalled();
    expect(d.textos()).toContain('Revisa la dirección de la PC. Es como 192.168.1.20.');
  });
  it('un puerto raro no conecta y dice qué revisar', async () => {
    const d = await mostrar();
    await d.tocar('Escribir los datos a mano');
    await d.escribir('Dirección de la PC', '192.168.1.20');
    await d.escribir('Puerto', '70000');
    await d.tocar('Conectar');
    expect(d.onConectar).not.toHaveBeenCalled();
    expect(d.textos()).toContain('Revisa el puerto. Casi siempre es 4455.');
  });
  it('para corregir solo la dirección: la contraseña vacía usa la guardada, sin mostrarla', async () => {
    const d = await mostrar({ inicio: 'manual', anterior: { ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' } });
    expect(d.textos()).toContain('Déjala vacía para usar la que ya está guardada.');
    await d.escribir('Dirección de la PC', '192.168.1.35');
    await d.tocar('Conectar');
    expect(d.onConectar).toHaveBeenCalledWith({ ip: '192.168.1.35', puerto: 4455, clave: 'CLAVE-FALSA' }, 'manual');
  });
  it('para corregir, una contraseña escrita reemplaza a la guardada', async () => {
    const d = await mostrar({ inicio: 'manual', anterior: { ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' } });
    await d.escribir('Contraseña de OBS', 'OTRA-FALSA');
    await d.tocar('Conectar');
    expect(d.onConectar).toHaveBeenCalledWith({ ip: '192.168.1.20', puerto: 4455, clave: 'OTRA-FALSA' }, 'manual');
  });
  it('para corregir, trae la dirección y el puerto de antes, nunca la contraseña', async () => {
    const d = await mostrar({ inicio: 'manual', anterior: { ip: '192.168.1.20', puerto: 4460, clave: 'CLAVE-FALSA' } });
    expect(d.boton('Dirección de la PC')!.props.value).toBe('192.168.1.20');
    expect(d.boton('Puerto')!.props.value).toBe('4460');
    expect(d.boton('Contraseña de OBS')!.props.value).toBe('');
    expect(d.todos((i) => Object.values(i.props).some((v) => typeof v === 'string' && v.includes('CLAVE-FALSA')))).toHaveLength(0);
  });
});
