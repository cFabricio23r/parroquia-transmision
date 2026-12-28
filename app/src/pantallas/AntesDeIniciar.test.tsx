import { act, type ComponentProps } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import AntesDeIniciar from './AntesDeIniciar';

const ZONA = { left: 0, top: 0, width: 456, height: 256 };
type Props = ComponentProps<typeof AntesDeIniciar>;

async function mostrar(extra: Partial<Props> = {}) {
  const f = {
    onActivarNoMolestar: jest.fn(),
    onIniciar: jest.fn(),
    onAjustes: jest.fn(),
    onPrepararOtraVez: jest.fn(),
    onVolverAPreparar: jest.fn(),
    onVerSemana: jest.fn(),
    onDatos: jest.fn(),
    onCancelar: jest.fn(),
  };
  const raiz = createRoot();
  const pintar = async (mas: Partial<Props> = {}) => act(async () => {
    raiz.render(
      <AntesDeIniciar
        vista="lista"
        claveLista
        mensaje={null}
        terminada={false}
        avisos={[]}
        hayRed
        tipoRed="WIFI"
        bateria={0.92}
        cargando={false}
        noMolestar
        transmision={{ nombre: 'Misa dominical · 9:00 a. m.', detalle: 'Transmisión elegida · falta 1 dato' }}
        datos="Falta 1 dato"
        faltanDatos
        datosALaVista={false}
        zonaVista={ZONA}
        zonaAbajo={ZONA}
        zonaPanel={ZONA}
        {...f}
        {...extra}
        {...mas}
      />,
    );
  });
  await pintar();
  const t: string[] = [];
  const ir = (n: unknown) => {
    if (typeof n === 'string') t.push(n);
    else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
  };
  ir(raiz.container);
  const boton = (re: RegExp): TestInstance | undefined =>
    raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && re.test(String(i.props.accessibilityLabel)))[0];
  const tocar = (re: RegExp) => act(() => boton(re)!.props.onClick({}));
  return { ...f, raiz, texto: t.join(' | '), boton, tocar, pintar };
}

const tira = (x: Partial<NonNullable<Props['tira']>> = {}) => ({ principal: 'Parroquia Ciudad Arce', extras: null, paginas: 1, onCambiar: jest.fn(), ...x });

describe('AntesDeIniciar: la fila de Facebook', () => {
  it('con principal dice dónde sale, con las extras unidas, en vez de «Clave guardada»', async () => {
    const t = tira({ extras: 'Vicaría y Sector 3', paginas: 3 });
    const { texto, tocar } = await mostrar({ tira: t });
    expect(texto).toContain('Facebook · 3 páginas');
    expect(texto).toContain('Parroquia Ciudad Arce · y en Vicaría y Sector 3');
    expect(texto).not.toContain('Clave guardada');
    tocar(/^Cambiar dónde sale en Facebook$/);
    expect(t.onCambiar).toHaveBeenCalledTimes(1);
  });

  it('muestra el título del vivo', async () => {
    expect((await mostrar({ tira: tira({ titulo: 'Alborada Sector 8' }) })).texto).toContain('Alborada Sector 8');
  });

  it('sin extras elegidas no dice «y en»', async () => {
    const { texto } = await mostrar({ tira: tira() });
    expect(texto).toContain('Parroquia Ciudad Arce');
    expect(texto).toContain('1 página');
    expect(texto).not.toContain('y en');
  });

  it('sin Facebook directo queda la clave guardada', async () => {
    const { texto, boton } = await mostrar();
    expect(texto).toContain('Clave guardada');
    expect(boton(/Cambiar dónde sale/)).toBeUndefined();
  });

  it('sin clave, aunque haya Facebook directo: la fila lleva a Ajustes y no se puede iniciar', async () => {
    const { texto, boton, tocar, onAjustes } = await mostrar({ claveLista: false, tira: tira() });
    expect(texto).toContain('Falta la clave de Facebook');
    expect(texto).toContain('primero completa Ajustes');
    expect(boton(/^Iniciar transmisión$/)?.props.accessibilityState).toEqual({ disabled: true });
    tocar(/^Abrir Ajustes$/);
    expect(onAjustes).toHaveBeenCalledTimes(1);
  });

  it('con clave y un servidor mal escrito pide revisar el servidor, no la clave', async () => {
    const { texto, tocar, onAjustes } = await mostrar({ claveLista: false, faltaServidor: true });
    expect(texto).toContain('Revisa el servidor de Facebook');
    expect(texto).not.toContain('Falta la clave de Facebook');
    tocar(/^Abrir Ajustes$/);
    expect(onAjustes).toHaveBeenCalledTimes(1);
  });

  it('la parroquia cambió su clave: avisa y lleva a Ajustes', async () => {
    const { texto, boton } = await mostrar({ claveNueva: true });
    expect(texto).toContain('La parroquia cambió su clave');
    expect(boton(/^Abrir Ajustes$/)).toBeDefined();
  });
});

describe('AntesDeIniciar: la lista', () => {
  it('con todo bien dice «4 de 4 listos», sin Mbps', async () => {
    const { texto } = await mostrar();
    for (const t of ['ANTES DE SALIR AL AIRE', '4 de 4 listos', 'Wi-Fi', '92 % · sin cargador', 'Activado']) expect(texto).toContain(t);
    expect(texto).not.toContain('Mbps');
  });

  it('No molestar apagado: «3 de 4 listos» y «Activar»', async () => {
    const { texto, tocar, onActivarNoMolestar } = await mostrar({ noMolestar: false });
    expect(texto).toContain('3 de 4 listos');
    expect(texto).toContain('Una llamada corta la transmisión');
    tocar(/^Activar No molestar/);
    expect(onActivarNoMolestar).toHaveBeenCalledTimes(1);
  });

  it('batería baja sin cargador y No molestar apagado: «Faltan 2 de 4»', async () => {
    const { texto } = await mostrar({ bateria: 0.18, noMolestar: false });
    expect(texto).toContain('Faltan 2 de 4');
    expect(texto).toContain('18 % · conecta el cargador antes de empezar');
  });

  it('cargando con poca batería no pide el cargador; con el aviso de 15 % sigue marcada', async () => {
    expect((await mostrar({ bateria: 0.18, cargando: true })).texto).toContain('4 de 4 listos');
    const conAviso = await mostrar({ bateria: 0.1, cargando: true, avisos: [{ id: 'bateria', nivel: 'ambar', titulo: 'Batería 10 %', detalle: 'x' }] });
    expect(conAviso.texto).toContain('Falta 1 de 4');
  });

  it('sin internet lo dice la fila', async () => {
    const { texto } = await mostrar({ hayRed: false, avisos: [{ id: 'sin_red', nivel: 'rojo', titulo: 'Sin internet', detalle: 'x' }] });
    expect(texto).toContain('Sin internet · revisa el wifi o los datos');
    expect(texto).toContain('Falta 1 de 4');
  });

  it('lo que no se sabe no cuenta como listo ni como faltante', async () => {
    expect((await mostrar({ bateria: null, noMolestar: null })).texto).toContain('2 de 2 listos');
  });
});

describe('AntesDeIniciar: avisos y mensajes que siguen', () => {
  it('calor, mensaje y «La transmisión terminó.»', async () => {
    const { texto } = await mostrar({
      avisos: [{ id: 'calor', nivel: 'rojo', titulo: 'El celular está muy caliente', detalle: 'A la sombra.' }],
      mensaje: 'Se cortó.',
      terminada: true,
    });
    for (const t of ['El celular está muy caliente', 'A la sombra.', 'Se cortó.', 'La transmisión terminó.']) expect(texto).toContain(t);
  });

  it.each([
    ['sin_permiso', 'Hace falta permiso de cámara y micrófono'],
    ['error', 'La cámara no está lista'],
  ] as const)('cámara %s: avisa, deja reintentar y no deja iniciar', async (vista, aviso) => {
    const { texto, tocar, boton, onPrepararOtraVez } = await mostrar({ vista });
    expect(texto).toContain(aviso);
    tocar(/preparar la cámara otra vez/);
    expect(onPrepararOtraVez).toHaveBeenCalledTimes(1);
    expect(boton(/^Iniciar transmisión$/)?.props.accessibilityState).toEqual({ disabled: true });
  });

  it('con los datos a la vista, los avisos de red y batería van sobre el video', async () => {
    const { texto, tocar, onDatos, boton } = await mostrar({
      datosALaVista: true,
      avisos: [{ id: 'sin_red', nivel: 'rojo', titulo: 'Sin internet', detalle: 'Mira el wifi.' }],
    });
    expect(texto).not.toContain('ANTES DE SALIR AL AIRE');
    expect(texto).toContain('Mira el wifi.');
    expect(boton(/^Iniciar transmisión$/)).toBeDefined();
    tocar(/^Ver la lista$/);
    expect(onDatos).toHaveBeenCalledWith(false);
  });
});

describe('AntesDeIniciar: caminos', () => {
  it('iniciar, volver, elegir transmisión y ver los datos', async () => {
    const { tocar, onIniciar, onVolverAPreparar, onVerSemana, onDatos, boton } = await mostrar();
    tocar(/^Iniciar transmisión$/);
    tocar(/^Volver a preparar$/);
    tocar(/^Transmisiones de la semana/);
    tocar(/^Ver los datos/);
    expect([onIniciar, onVolverAPreparar, onVerSemana].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
    expect(onDatos).toHaveBeenCalledWith(true);
    expect(boton(/^Transmisiones de la semana/)?.props.accessibilityLabel).toContain('Misa dominical');
  });

  it('empezando: velo sin número, todo apagado y «Cancelar» en el lugar de iniciar', async () => {
    const { texto, boton, tocar, onCancelar } = await mostrar({ empezando: true, noMolestar: false, tira: tira() });
    expect(texto).toContain('Empezando…');
    expect(texto).not.toMatch(/\b[321]\b \|/);
    for (const re of [/^Volver a preparar$/, /^Transmisiones/, /^Activar No molestar/, /^Cambiar dónde/, /^Ver los datos/]) {
      expect(boton(re)?.props.accessibilityState).toMatchObject({ disabled: true });
    }
    expect(boton(/^Iniciar transmisión$/)).toBeUndefined();
    tocar(/^Cancelar el inicio$/);
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });
});

describe('AntesDeIniciar: «Cancelar» está donde estaba «Iniciar transmisión»', () => {
  afterEach(() => jest.restoreAllMocks());
  it('un doble toque en Iniciar no cancela, y uno en Cancelar no inicia otra vez', async () => {
    let ahora = 1000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
    const a = await mostrar();
    await a.tocar(/^Iniciar transmisión$/);
    expect(a.onIniciar).toHaveBeenCalledTimes(1);
    await a.pintar({ empezando: true });
    ahora += 300;
    await a.tocar(/^Cancelar el inicio$/);
    expect(a.onCancelar).not.toHaveBeenCalled();
    ahora += 900;
    await a.tocar(/^Cancelar el inicio$/);
    expect(a.onCancelar).toHaveBeenCalledTimes(1);
    await a.pintar();
    ahora += 300;
    await a.tocar(/^Iniciar transmisión$/);
    expect(a.onIniciar).toHaveBeenCalledTimes(1);
    ahora += 900;
    await a.tocar(/^Iniciar transmisión$/);
    expect(a.onIniciar).toHaveBeenCalledTimes(2);
  });
});

describe('AntesDeIniciar: el interruptor de YouTube', () => {
  it('sin la prop youtube no aparece la fila', async () => {
    expect((await mostrar()).texto).not.toContain('También en YouTube');
  });

  it('encendido: muestra el título y el detalle, y el interruptor marcado', async () => {
    const { texto, interruptor: sw } = await mostrarConSwitch({ youtube: { encendido: true, onCambiar: jest.fn() } });
    expect(texto).toContain('También en YouTube');
    expect(texto).toContain('Sale también en el canal de la parroquia');
    expect(sw!.props.accessibilityState.checked).toBe(true);
  });

  it('apagado: dice «Solo Facebook» y el interruptor sin marcar', async () => {
    const { texto, interruptor: sw } = await mostrarConSwitch({ youtube: { encendido: false, onCambiar: jest.fn() } });
    expect(texto).toContain('Solo Facebook');
    expect(sw!.props.accessibilityState.checked).toBe(false);
  });

  it('al tocar el interruptor llama a onCambiar con el valor nuevo', async () => {
    const onCambiar = jest.fn();
    const { interruptor: sw } = await mostrarConSwitch({ youtube: { encendido: true, onCambiar } });
    act(() => sw!.props.onChange({ nativeEvent: { value: false } }));
    expect(onCambiar).toHaveBeenCalledWith(false);
  });

  it('mientras empieza, el interruptor queda desactivado', async () => {
    const { interruptor: sw } = await mostrarConSwitch({ youtube: { encendido: true, onCambiar: jest.fn() }, empezando: true });
    expect(sw!.props.disabled).toBe(true);
  });
});

async function mostrarConSwitch(extra: Partial<Props>) {
  const r = await mostrar(extra);
  const sw = r.raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'switch')[0];
  return { ...r, interruptor: sw as TestInstance | undefined };
}
