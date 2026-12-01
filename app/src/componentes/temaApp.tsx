// El modo (oscuro, claro o el del sistema) para toda la app. Cambiarlo solo redibuja: nunca desmonta nada.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { guardarApariencia, leerApariencia, temaDe, type Apariencia } from '../ajustes/apariencia';
import { TEMAS, type Colores, type NombreTema } from './tema';

interface Valor {
  tema: NombreTema;
  colores: Colores;
  apariencia: Apariencia;
  fijarApariencia(a: Apariencia): void;
}

const Contexto = createContext<Valor>({
  tema: 'oscuro',
  colores: TEMAS.oscuro,
  apariencia: 'sistema',
  fijarApariencia: () => undefined,
});

export function TemaProvider({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [apariencia, setApariencia] = useState<Apariencia>('sistema');
  useEffect(() => {
    let vigente = true;
    void leerApariencia().then((a) => {
      if (vigente) setApariencia(a);
    });
    return () => {
      vigente = false;
    };
  }, []);
  const fijarApariencia = useCallback((a: Apariencia) => {
    setApariencia(a);
    guardarApariencia(a).catch(() => undefined);
  }, []);
  const tema = temaDe(apariencia, sistema);
  const valor = useMemo(() => ({ tema, colores: TEMAS[tema], apariencia, fijarApariencia }), [tema, apariencia, fijarApariencia]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Un modo fijo para lo que está adentro: la portada es siempre oscura. */
export function TemaFijo({ tema, children }: { tema: NombreTema; children: ReactNode }) {
  const padre = useContext(Contexto);
  const valor = useMemo(() => ({ ...padre, tema, colores: TEMAS[tema] }), [padre, tema]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useApariencia = (): Valor => useContext(Contexto);
export const useTema = (): Colores => useContext(Contexto).colores;

/** Estilos según el modo: `const usarEstilos = crearEstilos((t) => StyleSheet.create({…}))`. Se arman una vez por modo. */
export function crearEstilos<T>(armar: (t: Colores, tema: NombreTema) => T): () => T {
  const hechos: Partial<Record<NombreTema, T>> = {};
  return function usarEstilos() {
    const { tema } = useContext(Contexto);
    return (hechos[tema] ??= armar(TEMAS[tema], tema));
  };
}
