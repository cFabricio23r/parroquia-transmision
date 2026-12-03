// Pruebas de render de la pantalla del control de OBS. Los nombres de escenas son de ejemplo.
import type { ComponentProps } from 'react';
import type { TestInstance } from 'test-renderer';

import type { EstadoControl } from '../../obs/estadoControl';
import { dibujar } from './ayudaPruebas';
import ControlObs from './ControlObs';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

const NOMBRES = ['Inicio', 'Altar', 'Ambón', 'Coro', 'Comunión', 'Avisos', 'Final'];
const CONTROL: EstadoControl = {
  cargado: true,
  escenas: NOMBRES.map((nombre, i) => ({ nombre, numero: i + 1 })),
  alAire: 'Altar',
  pasandoA: null,
  transiciones: [
    { nombre: 'Corte', fija: true },
    { nombre: 'Fundido', fija: false },
  ],
  transicion: { nombre: 'Fundido', fija: false, duracionMs: 700 },
  transmision: { activa: true, tiempo: '00:42:15' },
};

function mostrar(control: Partial<EstadoControl> = {}, mas: Partial<ComponentProps<typeof ControlObs>> = {}) {
  const f = { onEscena: jest.fn(), onTransicion: jest.fn(), onDuracion: jest.fn(), onVolver: jest.fn(), onDesconectar: jest.fn(), onEscanear: jest.fn(), onCorregir: jest.fn() };
  return dibujar(<ControlObs cliente={{ fase: 'conectado' }} control={{ ...CONTROL, ...control }} {...f} {...mas} />).then((d) => ({ ...d, ...f }));
}

describe('ControlObs: escenas', () => {
  it('7 escenas: 7 botones con su número y su nombre', async () => {
    const d = await mostrar();
    const b = d.botones('Escena ');
    expect(b).toHaveLength(7);
    expect(b.map((x) => x.props.accessibilityLabel)).toEqual([
      'Escena 1: Inicio',
      'Escena 2: Altar, al aire',
      'Escena 3: Ambón',
      'Escena 4: Coro',
      'Escena 5: Comunión',
      'Escena 6: Avisos',
      'Escena 7: Final',
    ]);
    for (const n of NOMBRES) expect(d.textos()).toContain(n);
    expect(d.textos()).toContain('Escenas de OBS · 7 · un toque la pasa al aire');
  });
  it('la que está al aire lo dice con palabras y queda marcada', async () => {
    const d = await mostrar();
    const alAire = d.boton('Escena 2: Altar, al aire')!;
    expect(alAire.props.accessibilityState).toMatchObject({ selected: true });
    expect(d.textos().match(/AL AIRE/g)).toHaveLength(1);
    expect(d.boton('Escena 3: Ambón')!.props.accessibilityState).toMatchObject({ selected: false });
  });
  it('un toque pide la escena', async () => {
    const d = await mostrar();
    await d.tocar('Escena 4: Coro');
    expect(d.onEscena).toHaveBeenCalledWith('Coro');
  });
  it('cada botón de escena mide 60 dp o más', async () => {
    const d = await mostrar();
    for (const b of d.botones('Escena ')) {
      const estilo = [b.props.style].flat(5).filter(Boolean);
      const alto = Math.max(...estilo.map((s: { minHeight?: number }) => s.minHeight ?? 0));
      expect(alto).toBeGreaterThanOrEqual(60);
    }
  });
  it('mientras cambia: la pedida dice «PASANDO…» y tocar otra no pide nada', async () => {
    const d = await mostrar({ pasandoA: 'Coro' });
    expect(d.boton('Escena 4: Coro, pasando')).toBeDefined();
    expect(d.textos()).toContain('PASANDO…');
    expect(d.textos()).toContain('en pausa mientras cambia');
    expect(d.textos()).toContain('Pasando con Fundido');
    expect(d.textos()).toContain('A «Coro»… espera un momento');
    await d.tocar('Escena 3: Ambón');
    await d.tocar('Escena 4: Coro, pasando');
    expect(d.onEscena).not.toHaveBeenCalled();
    expect(d.boton('Escena 3: Ambón')!.props.accessibilityState).toMatchObject({ disabled: true });
    expect(d.boton('Cambiar la transición')!.props.accessibilityState).toMatchObject({ disabled: true });
  });
  it('un nombre de 60 caracteres va en dos líneas, sin romper', async () => {
    const largo = 'Procesión de entrada con el coro y los monaguillos del domingo';
    const d = await mostrar({ escenas: [{ nombre: largo, numero: 1 }], alAire: null });
    const texto = d.todos((i: TestInstance) => i.props.numberOfLines === 2 && i.children.includes(largo));
    expect(texto).toHaveLength(1);
  });
  it('sin escenas lo dice', async () => {
    const d = await mostrar({ escenas: [], alAire: null });
    expect(d.textos()).toContain('OBS no tiene escenas todavía.');
    expect(d.botones('Escena ')).toHaveLength(0);
  });
});

describe('ControlObs: barra, transición y pie', () => {
  it('transmitiendo: EN VIVO con el tiempo', async () => {
    const d = await mostrar();
    expect(d.textos()).toContain('OBS · PC');
    expect(d.textos()).toContain('Control de OBS · mismo wifi');
    expect(d.textos()).toContain('EN VIVO');
    expect(d.textos()).toContain('00:42:15');
    expect(d.textos()).not.toContain('Sin transmitir');
  });
  it('sin transmitir lo dice, y no dice EN VIVO', async () => {
    const d = await mostrar({ transmision: { activa: false, tiempo: null } });
    expect(d.textos()).toContain('Sin transmitir');
    expect(d.textos()).not.toContain('EN VIVO');
  });
  it('la tarjeta de transición muestra el nombre y la duración', async () => {
    const d = await mostrar();
    expect(d.textos()).toContain('Transición de OBS');
    expect(d.textos()).toContain('Fundido');
    expect(d.textos()).toContain('0.7 s');
    const fija = await mostrar({ transicion: { nombre: 'Corte', fija: true, duracionMs: null } });
    expect(fija.textos()).toContain('duración fija');
  });
  it('«Cambiar» abre la hoja, y elegir ahí avisa', async () => {
    const d = await mostrar();
    expect(d.textos()).not.toContain('2 en esta PC');
    await d.tocar('Cambiar la transición');
    expect(d.textos()).toContain('2 en esta PC');
    await d.tocar('Corte, duración fija');
    expect(d.onTransicion).toHaveBeenCalledWith('Corte');
    await d.tocar('Más duración');
    expect(d.onDuracion).toHaveBeenCalledWith(1);
  });
  it('el pie dice dónde se termina, y «Desconectar» pide confirmación', async () => {
    const d = await mostrar();
    expect(d.textos()).toContain('Para terminar la transmisión, usa OBS en la PC.');
    await d.tocar('Desconectar');
    expect(d.onDesconectar).not.toHaveBeenCalled();
    expect(d.textos()).toContain('¿Desconectar este celular de OBS?');
    await d.tocar('Sí, desconectar');
    expect(d.onDesconectar).toHaveBeenCalledTimes(1);
  });
  it('no hay ningún botón para iniciar o terminar la transmisión', async () => {
    const d = await mostrar();
    expect(d.botones('Terminar')).toHaveLength(0);
    expect(d.botones('Iniciar')).toHaveLength(0);
  });
  it('volver avisa', async () => {
    const d = await mostrar();
    const estilo = [d.boton('Volver a Preparar')!.props.style].flat(5).filter(Boolean);
    expect(Math.max(...estilo.map((x: { minHeight?: number }) => x.minHeight ?? 0))).toBeGreaterThanOrEqual(52);
    expect(Math.max(...estilo.map((x: { width?: number }) => (typeof x.width === 'number' ? x.width : 0)))).toBeGreaterThanOrEqual(52);
    await d.tocar('Volver a Preparar');
    expect(d.onVolver).toHaveBeenCalledTimes(1);
  });
  it('no tiene ningún campo de texto', async () => {
    const d = await mostrar();
    await d.tocar('Cambiar la transición');
    expect(d.todos((i: TestInstance) => i.type === 'TextInput' || 'onChangeText' in i.props)).toHaveLength(0);
  });
});

describe('ControlObs: sin conexión', () => {
  it('conectando', async () => {
    const d = await mostrar({}, { cliente: { fase: 'conectando' } });
    expect(d.textos()).toContain('Conectando con OBS…');
    expect(d.botones('Escena ')).toHaveLength(0);
  });
  it('conectado pero todavía sin cargar: sigue «Conectando»', async () => {
    const d = await mostrar({ cargado: false, escenas: [] });
    expect(d.textos()).toContain('Conectando con OBS…');
    expect(d.textos()).not.toContain('OBS no tiene escenas todavía.');
  });
  it('se cortó: lo dice, tranquiliza y cuenta los intentos', async () => {
    const d = await mostrar({}, { cliente: { fase: 'sin_conexion', fallo: 'cortada', intento: 3 } });
    expect(d.textos()).toContain('Se perdió la conexión con OBS');
    expect(d.textos()).toContain('La transmisión sigue saliendo desde la PC.');
    expect(d.textos()).toContain('Lo único que se cortó es este control.');
    expect(d.textos()).toContain('Intentando conectar otra vez… intento 3');
    expect(d.botones('Escena ')).toHaveLength(0);
    await d.tocar('Escanear otra vez');
    expect(d.onEscanear).toHaveBeenCalledTimes(1);
    await d.tocar('Corregir a mano');
    expect(d.onCorregir).toHaveBeenCalledTimes(1);
  });
  it('contraseña equivocada: su texto, y no dice que está intentando', async () => {
    const d = await mostrar({}, { cliente: { fase: 'sin_conexion', fallo: 'clave', intento: 0 } });
    expect(d.textos()).toContain('La contraseña no coincide con la de OBS. Escanea el código otra vez.');
    expect(d.textos()).not.toContain('Intentando conectar otra vez');
    expect(d.textos()).not.toContain('La transmisión sigue saliendo');
  });
  it('no se encuentra el OBS: su texto, y sigue intentando', async () => {
    const d = await mostrar({}, { cliente: { fase: 'sin_conexion', fallo: 'inalcanzable', intento: 2 } });
    expect(d.textos()).toContain('No se encuentra el OBS de la PC. Revisa que OBS esté abierto, con el servidor WebSocket habilitado, y que el celular esté en el mismo wifi.');
    expect(d.textos()).toContain('Intentando conectar otra vez… intento 2');
  });
  it('OBS viejo: su texto, y no dice que está intentando', async () => {
    const d = await mostrar({}, { cliente: { fase: 'sin_conexion', fallo: 'obs_viejo', intento: 0 } });
    expect(d.textos()).toContain('Este OBS es muy viejo para el control. Actualiza OBS en la PC.');
    expect(d.textos()).not.toContain('Intentando conectar otra vez');
  });
  it('sin conexión se puede volver y desconectar', async () => {
    const d = await mostrar({}, { cliente: { fase: 'sin_conexion', fallo: 'cortada', intento: 1 } });
    expect(d.boton('Volver a Preparar')).toBeDefined();
    expect(d.boton('Desconectar')).toBeDefined();
  });
});
