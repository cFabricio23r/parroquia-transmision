import { act, type ComponentProps } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import type { AjustesEfectivos } from '../ajustes/origen';

jest.mock('../../modules/transmisor', () => ({ ultimoRegistro: jest.fn(async () => null) }));
jest.mock('expo-clipboard', () => ({ getStringAsync: jest.fn(async () => '') }));
jest.mock('expo-network', () => ({
  NetworkStateType: { NONE: 'NONE', WIFI: 'WIFI', CELLULAR: 'CELLULAR' },
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true, type: 'WIFI' })),
}));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn() }));
jest.mock('../ajustes/ajustesParroquia', () => ({
  ajustesParroquia: {
    leerEfectivos: jest.fn(),
    cambiarEnCelular: jest.fn(),
    volver: jest.fn(),
    seguirConLaDelCelular: jest.fn(),
    cambiarMicrofono: jest.fn(),
    cambiarTransicion: jest.fn(),
  },
}));

import { ajustesParroquia } from '../ajustes/ajustesParroquia';
import Ajustes, { estadoDestino, iniciales, type DatosCuenta } from './Ajustes';

const CLAVE = 'FB-clave-de-prueba';
const base: AjustesEfectivos = {
  ajustes: { servidor: 'rtmps://prueba/', clave: CLAVE, calidad: '720p', microfono: 'celular', estiloFinal: 'azul' },
  origen: { servidor: 'parroquia', clave: 'parroquia', calidad: 'celular', estiloFinal: 'parroquia', microfono: 'celular' },
  deParroquia: { servidor: true, clave: true, calidad: true },
  claveNueva: false,
};
const CUENTA: DatosCuenta = {
  cuenta: { usuarioId: 'u', correo: 'carlos@ejemplo.org', nombre: 'Carlos Ruiz', esAdmin: false },
  parroquia: { id: 'p', slug: 'inmaculada', nombre: 'Inmaculada Concepción' },
  puedeCambiar: true,
  textoCopia: 'Sin pantallas guardadas: se usan las de la app.',
  enVivo: false,
  onCambiarParroquia: jest.fn(),
  onCerrarSesion: jest.fn(),
};

const falsa = ajustesParroquia as jest.Mocked<typeof ajustesParroquia>;

async function mostrar(x: AjustesEfectivos | Error = base, cuenta: DatosCuenta = CUENTA, mas: Partial<ComponentProps<typeof Ajustes>> = {}) {
  if (x instanceof Error) falsa.leerEfectivos.mockRejectedValue(x);
  else falsa.leerEfectivos.mockResolvedValue(x);
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<Ajustes slug="inmaculada" onVolver={jest.fn()} cuenta={cuenta} {...mas} />);
  });
  const textos = () => {
    const t: string[] = [];
    const ir = (n: unknown) => {
      if (typeof n === 'string') t.push(n);
      else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
    };
    ir(raiz.container);
    return t.join(' | ');
  };
  const boton = (l: string) => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === l)[0];
  const tocar = (l: string) =>
    act(async () => {
      boton(l).props.onClick({});
    });
  return { raiz, textos, boton, tocar };
}

beforeEach(() => jest.clearAllMocks());

describe('Ajustes: el autocompletado de Android', () => {
  it('no puede llenar la clave ni el servidor', async () => {
    const { raiz } = await mostrar();
    for (const l of ['Clave de transmisión de la página', 'Servidor']) {
      const campo = raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === l)[0];
      expect(campo.props.importantForAutofill).toBe('no');
      expect(campo.props.autoComplete).toBe('off');
    }
  });
});

describe('Ajustes', () => {
  it('muestra las secciones y no dice YouTube', async () => {
    const { textos } = await mostrar();
    for (const x of ['CUENTA', 'DESTINO', 'PROBAR CONEXIÓN', 'VIDEO Y AUDIO', 'APARIENCIA', 'Carlos Ruiz', 'CR', 'Inmaculada Concepción']) {
      expect(textos()).toContain(x);
    }
    expect(textos()).toContain('Listo');
    expect(textos()).not.toContain('YouTube');
  });

  it('la clave de la parroquia nunca entra en la pantalla', async () => {
    const { raiz, boton } = await mostrar();
    const campo = boton('Clave de transmisión de la página');
    expect(campo.props.value).toBe('');
    expect(campo.props.secureTextEntry).toBe(true);
    expect(campo.props.placeholder).toBe('Guardada por la parroquia');
    const conClave = raiz.container.queryAll((i: TestInstance) => Object.values(i.props).some((v) => typeof v === 'string' && v.includes(CLAVE)));
    expect(conClave).toHaveLength(0);
  });

  it('un ajuste cambiado en el celular se puede volver al de la parroquia', async () => {
    const { tocar, boton } = await mostrar();
    expect(boton('Volver a la de la parroquia: Servidor')).toBeUndefined();
    falsa.volver.mockResolvedValue(base);
    await tocar('Volver a la de la parroquia: Calidad');
    expect(falsa.volver).toHaveBeenCalledWith('inmaculada', 'calidad');
  });

  it('calidad y micrófono son grupos con el elegido marcado', async () => {
    const { tocar, boton } = await mostrar();
    expect(boton('720p').props.accessibilityState).toMatchObject({ checked: true });
    falsa.cambiarEnCelular.mockResolvedValue(base);
    falsa.cambiarMicrofono.mockResolvedValue(base);
    await tocar('1080p');
    expect(falsa.cambiarEnCelular).toHaveBeenCalledWith('inmaculada', 'calidad', '1080p');
    await tocar('Externo USB-C');
    expect(falsa.cambiarMicrofono).toHaveBeenCalledWith('inmaculada', 'externo');
    expect(boton('Sistema').props.accessibilityState).toMatchObject({ checked: true });
  });

  it('la transición: sin elegir es la de la parroquia; elegir otra la guarda y la aplica', async () => {
    const onTransicion = jest.fn();
    const { boton, tocar, textos } = await mostrar(base, CUENTA, { onTransicion });
    expect(boton('La de la parroquia').props.accessibilityState).toMatchObject({ checked: true });
    expect(boton('2 s')).toBeUndefined();
    falsa.cambiarTransicion.mockResolvedValue({ ...base, transicion: { tipo: 'fundido', duracion: 2 } });
    await tocar('Fundido');
    expect(falsa.cambiarTransicion).toHaveBeenCalledWith('inmaculada', { tipo: 'fundido', duracion: 2 });
    expect(onTransicion).toHaveBeenLastCalledWith({ tipo: 'fundido', duracion: 2 });
    expect(textos()).toContain('Solo en este celular');
    falsa.cambiarTransicion.mockResolvedValue({ ...base, transicion: { tipo: 'fundido', duracion: 5 } });
    await tocar('5 s');
    expect(falsa.cambiarTransicion).toHaveBeenLastCalledWith('inmaculada', { tipo: 'fundido', duracion: 5 });
    falsa.cambiarTransicion.mockResolvedValue(base);
    await tocar('La de la parroquia');
    expect(falsa.cambiarTransicion).toHaveBeenLastCalledWith('inmaculada', null);
    expect(onTransicion).toHaveBeenLastCalledWith(null);
  });

  it('el corte no tiene duración y el patrono se apaga si la parroquia no tiene imagen', async () => {
    const { boton, textos } = await mostrar({ ...base, transicion: { tipo: 'corte', duracion: 2 } }, CUENTA, { conPatrono: false });
    expect(boton('2 s')).toBeUndefined();
    expect(boton('Patrono').props.accessibilityState).toMatchObject({ disabled: true });
    expect(textos()).toContain('La parroquia no tiene imagen del patrono.');
  });

  it('«Ver cómo se ve» solo con la cámara lista', async () => {
    const sin = await mostrar();
    expect(sin.boton('Ver cómo se ve').props.accessibilityState).toEqual({ disabled: true });
    const onVerTransicion = jest.fn();
    const con = await mostrar(base, CUENTA, { onVerTransicion });
    await con.tocar('Ver cómo se ve');
    expect(onVerTransicion).toHaveBeenCalledTimes(1);
  });

  it('si no se pudieron leer, avisa, deja reintentar y no deja editar', async () => {
    const { textos, boton } = await mostrar(new Error('x'));
    expect(textos()).toContain('No se pudieron leer los ajustes guardados.');
    expect(boton('Reintentar')).toBeDefined();
    expect(boton('Servidor').props.editable).toBe(false);
    expect(boton('Pegar la clave').props.accessibilityState).toEqual({ disabled: true });
    expect(boton('1080p').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('si no se pudo guardar lo dice de tú', async () => {
    const { tocar, textos } = await mostrar();
    falsa.cambiarEnCelular.mockRejectedValue(new Error('x'));
    await tocar('1080p');
    expect(textos()).toContain('No se pudo guardar. Intenta de nuevo.');
  });

  it('la clave nueva de la parroquia ofrece las dos salidas', async () => {
    const { textos, tocar } = await mostrar({ ...base, claveNueva: true, origen: { ...base.origen, clave: 'celular' } });
    expect(textos()).toContain('La parroquia cambió su clave.');
    falsa.seguirConLaDelCelular.mockResolvedValue(base);
    await tocar('Seguir con la de este celular');
    expect(falsa.seguirConLaDelCelular).toHaveBeenCalledWith('inmaculada');
  });

  it('probar conexión dice el tipo de red, sin Mbps', async () => {
    const { tocar, textos } = await mostrar();
    await tocar('Probar conexión');
    expect(textos()).toContain('Wi-Fi');
    expect(textos()).not.toContain('Mbps');
  });

  it('sin registro lo avisa', async () => {
    const { tocar, textos } = await mostrar();
    await tocar('Compartir registro técnico');
    expect(textos()).toContain('Todavía no hay registros. Se crea uno en cada transmisión.');
  });

  it('en vivo no se cierra la sesión ni se cambia la parroquia', async () => {
    const { boton } = await mostrar(base, { ...CUENTA, enVivo: true });
    expect(boton('Cerrar sesión').props.accessibilityState).toEqual({ disabled: true });
    expect(boton('Cambiar la parroquia')).toBeUndefined();
  });
});

test('iniciales', () => {
  expect(iniciales('Carlos Ruiz')).toBe('CR');
  expect(iniciales('  ana  maría lópez ')).toBe('AL');
  expect(iniciales('Óscar')).toBe('Ó');
  expect(iniciales('')).toBe('');
});

test('estadoDestino', () => {
  const con = (a: Partial<AjustesEfectivos['ajustes']>) => estadoDestino({ ...base, ajustes: { ...base.ajustes, ...a } });
  expect(con({})).toEqual({ texto: 'Listo', listo: true });
  expect(con({ clave: ' ' })).toEqual({ texto: 'Falta la clave', listo: false });
  expect(con({ clave: 'a b' })).toEqual({ texto: 'Revisa la clave', listo: false });
  expect(con({ servidor: 'http://x' })).toEqual({ texto: 'Revisa el servidor', listo: false });
});
