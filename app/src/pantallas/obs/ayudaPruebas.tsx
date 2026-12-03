// Ayudas de las pruebas de render de las pantallas del control de OBS.
import { act, type ReactElement } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

export async function dibujar(elemento: ReactElement) {
  const raiz = createRoot();
  await act(async () => {
    raiz.render(elemento);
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
  const todos = (f: (i: TestInstance) => boolean) => raiz.container.queryAll(f);
  /** Por su nombre accesible, exacto. */
  const boton = (l: string): TestInstance | undefined => todos((i) => i.props.accessibilityLabel === l)[0];
  /** Cuyo nombre accesible empieza así. */
  const botones = (inicio: string) => todos((i) => typeof i.props.accessibilityLabel === 'string' && i.props.accessibilityLabel.startsWith(inicio));
  const tocar = (l: string) =>
    act(async () => {
      const b = boton(l);
      if (!b) throw new Error('No está: ' + l);
      // Un Pressable deshabilitado no responde: en el celular el toque no llega.
      if (b.props.accessibilityState?.disabled || b.props.disabled) return;
      b.props.onClick?.({});
    });
  const escribir = (l: string, texto: string) =>
    act(async () => {
      boton(l)!.props.onChangeText(texto);
    });
  return { raiz, textos, todos, boton, botones, tocar, escribir, redibujar: (e: ReactElement) => act(async () => raiz.render(e)) };
}
