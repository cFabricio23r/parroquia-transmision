import { act } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import ConfirmarTerminar from './ConfirmarTerminar';

jest.mock('../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

async function mostrar(cuentaFinal: number | null) {
  const f = { onGracias: jest.fn(), onSeguir: jest.fn(), onAhora: jest.fn(), onCerrar: jest.fn() };
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<ConfirmarTerminar visible segundos={4735} cuentaFinal={cuentaFinal} {...f} />);
  });
  const t: string[] = [];
  const ir = (n: unknown) => {
    if (typeof n === 'string') t.push(n);
    else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
  };
  ir(raiz.container);
  const tocar = (etiqueta: string) => {
    const b = raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && i.props.accessibilityLabel === etiqueta)[0];
    act(() => b.props.onClick({}));
  };
  return { ...f, texto: t.join(''), tocar };
}

test('muestra la duración y los tres caminos', async () => {
  const { texto, tocar, onGracias, onSeguir, onAhora } = await mostrar(null);
  expect(texto).toContain('¿Terminar la transmisión?');
  expect(texto).toContain('1 h 18 min');
  expect(texto).not.toContain('viendo');
  tocar('Mostrar «Gracias» y terminar en 10 s');
  expect(onGracias).toHaveBeenCalledTimes(1);
  tocar('Seguir transmitiendo');
  expect(onSeguir).toHaveBeenCalledTimes(1);
  expect(onAhora).not.toHaveBeenCalled();
  tocar('Terminar ahora');
  expect(onAhora).toHaveBeenCalledTimes(1);
});

test('con la cuenta corriendo dice cuánto falta y deja seguir o cortar', async () => {
  const { texto } = await mostrar(7);
  expect(texto).toContain('Termina en 7 s');
  expect(texto).not.toContain('Mostrar «Gracias»');
  expect(texto).toContain('Seguir transmitiendo');
  expect(texto).toContain('Terminar ahora');
});
