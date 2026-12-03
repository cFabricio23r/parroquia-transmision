// Pruebas de render de la hoja para elegir la transición de OBS y su duración.
import type { ComponentProps } from 'react';
import type { TestInstance } from 'test-renderer';

import { dibujar } from './ayudaPruebas';
import HojaTransicion from './HojaTransicion';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

const TRANSICIONES = [
  { nombre: 'Corte', fija: true },
  { nombre: 'Fundido', fija: false },
  { nombre: 'Deslizar', fija: false },
];

function mostrar(mas: Partial<ComponentProps<typeof HojaTransicion>> = {}) {
  const f = { onElegir: jest.fn(), onDuracion: jest.fn(), onCerrar: jest.fn() };
  return dibujar(<HojaTransicion visible transiciones={TRANSICIONES} actual={{ nombre: 'Fundido', fija: false, duracionMs: 700 }} {...f} {...mas} />).then((d) => ({ ...d, ...f }));
}

describe('HojaTransicion', () => {
  it('lista las de OBS con su nombre y marca la elegida', async () => {
    const d = await mostrar();
    expect(d.textos()).toContain('Transición de OBS');
    expect(d.textos()).toContain('3 en esta PC');
    expect(d.textos()).toContain('Son las que están creadas en OBS, con su nombre. Se usa en el próximo cambio de escena.');
    expect(d.boton('Fundido')!.props.accessibilityState).toMatchObject({ checked: true });
    expect(d.boton('Corte, duración fija')!.props.accessibilityState).toMatchObject({ checked: false });
    await d.tocar('Deslizar');
    expect(d.onElegir).toHaveBeenCalledWith('Deslizar');
  });
  it('con una que no es fija, − y + cambian la duración', async () => {
    const d = await mostrar();
    expect(d.textos()).toContain('Duración');
    expect(d.textos()).toContain('0.7 s');
    await d.tocar('Menos duración');
    await d.tocar('Más duración');
    expect(d.onDuracion.mock.calls).toEqual([[-1], [1]]);
  });
  it('con una fija elegida, − y + quedan deshabilitados', async () => {
    const d = await mostrar({ actual: { nombre: 'Corte', fija: true, duracionMs: null } });
    expect(d.boton('Menos duración')!.props.accessibilityState).toMatchObject({ disabled: true });
    expect(d.boton('Más duración')!.props.accessibilityState).toMatchObject({ disabled: true });
    expect(d.textos()).toContain('duración fija');
    await d.tocar('Más duración');
    expect(d.onDuracion).not.toHaveBeenCalled();
  });
  it('en los topes, el botón de ese lado queda deshabilitado', async () => {
    const minimo = await mostrar({ actual: { nombre: 'Fundido', fija: false, duracionMs: 100 } });
    expect(minimo.boton('Menos duración')!.props.accessibilityState).toMatchObject({ disabled: true });
    expect(minimo.boton('Más duración')!.props.accessibilityState).toMatchObject({ disabled: false });
    const maximo = await mostrar({ actual: { nombre: 'Fundido', fija: false, duracionMs: 5000 } });
    expect(maximo.boton('Más duración')!.props.accessibilityState).toMatchObject({ disabled: true });
  });
  it('«Listo» cierra', async () => {
    const d = await mostrar();
    await d.tocar('Listo');
    expect(d.onCerrar).toHaveBeenCalledTimes(1);
  });
  it('no tiene ningún campo de texto', async () => {
    const d = await mostrar();
    expect(d.todos((i: TestInstance) => i.type === 'TextInput' || 'onChangeText' in i.props)).toHaveLength(0);
  });
});
