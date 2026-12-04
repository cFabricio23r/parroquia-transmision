// Une el cliente de OBS, el estado del control y la vida de la app: conecta, carga todo al quedar
// conectado, lleva el reloj, la pausa de un cambio de escena y el segundo plano.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Crypto from 'expo-crypto';

import { ClienteObs, crearClienteObs, EstadoCliente, SocketObs } from './cliente';
import { cambiarDuracion as pasoDeDuracion, Accion, EstadoControl, INICIAL, PAUSA_MAXIMA_MS, reducir } from './estadoControl';
import type { Conexion } from './protocolo';
import { EstadoRotulos, HOLA_MS, leerEstadoPanel, mensajeHola, mensajeOrden, OrdenRotulo, PANEL_AUSENTE_MS, ROTULOS_INICIAL } from './rotulosPanel';

/** Cada cuánto se pide el reloj de la transmisión (y se reintenta la carga si falló). */
export const RELOJ_MS = 1000;

/** El cliente de verdad: WebSocket de React Native, SHA-256 nativo y setTimeout. */
export function crearClienteReal(): ClienteObs {
  return crearClienteObs({
    crearSocket: (url) => new WebSocket(url) as unknown as SocketObs,
    sha: (texto) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, texto, { encoding: Crypto.CryptoEncoding.BASE64 }),
    esperar: (ms, f) => {
      const t = setTimeout(f, ms);
      return () => clearTimeout(t);
    },
  });
}

export interface ControlObs {
  /** null: sin conexión guardada. */
  cliente: EstadoCliente | null;
  control: EstadoControl;
  pasarEscena(nombre: string): void;
  elegirTransicion(nombre: string): void;
  cambiarDuracion(sentido: 1 | -1): void;
  /** Los rótulos del panel de la PC. El celular no decide nada: muestra lo que diga el panel. */
  rotulos: EstadoRotulos;
  mostrarRotulo(id: string): void;
  siguienteRotulo(): void;
  ocultarRotulo(): void;
}

export function usarControlObs(conexion: Conexion | null, slug: string, crear: () => ClienteObs = crearClienteReal): ControlObs {
  const [estadoCliente, setEstadoCliente] = useState<EstadoCliente | null>(conexion ? { fase: 'conectando' } : null);
  const [control, setControl] = useState<EstadoControl>(INICIAL);
  const [rotulos, setRotulos] = useState<EstadoRotulos>(ROTULOS_INICIAL);
  const controlRef = useRef<EstadoControl>(INICIAL);
  const clienteRef = useRef<ClienteObs | null>(null);
  const conectadoRef = useRef(false);
  const tope = useRef<ReturnType<typeof setTimeout> | null>(null);
  // La fábrica no es dependencia del efecto: una función nueva en cada dibujado no debe reconectar.
  const crearRef = useRef(crear);
  crearRef.current = crear;

  // El estado va en un ref además del de React: dos toques en el mismo instante ven el mismo estado.
  const despachar = useCallback((a: Accion) => {
    const sig = reducir(controlRef.current, a);
    if (sig === controlRef.current) return;
    controlRef.current = sig;
    setControl(sig);
  }, []);
  const soltarTope = useCallback(() => {
    if (tope.current) clearTimeout(tope.current);
    tope.current = null;
  }, []);

  const ip = conexion?.ip ?? null;
  const puerto = conexion?.puerto ?? null;
  const clave = conexion?.clave ?? null;

  useEffect(() => {
    if (ip === null || puerto === null) {
      setEstadoCliente(null);
      despachar({ tipo: 'desconectado' });
      return;
    }
    const c: Conexion = { ip, puerto, clave };
    const cliente = crearRef.current();
    clienteRef.current = cliente;
    let vivo = true;
    let conectado = false;
    let cargando = false;
    let reloj: ReturnType<typeof setInterval> | null = null;
    let saludo: ReturnType<typeof setInterval> | null = null;
    let ausente: ReturnType<typeof setTimeout> | null = null;

    // Los rótulos: el celular saluda y el panel de la PC contesta con su estado.
    function saludar() {
      cliente.pedir('BroadcastCustomEvent', { eventData: mensajeHola(slug) }).catch(() => undefined);
    }
    function soltarRotulos() {
      if (saludo) clearInterval(saludo);
      saludo = null;
      if (ausente) clearTimeout(ausente);
      ausente = null;
      setRotulos(ROTULOS_INICIAL);
    }

    async function cargar() {
      if (cargando) return;
      cargando = true;
      try {
        const [escenas, transiciones, transicion, transmision] = await Promise.all([
          cliente.pedir('GetSceneList'),
          cliente.pedir('GetSceneTransitionList'),
          cliente.pedir('GetCurrentSceneTransition'),
          cliente.pedir('GetStreamStatus'),
        ]);
        if (vivo && conectado) despachar({ tipo: 'cargado', escenas, transiciones, transicion, transmision });
      } catch {
        // Se intenta de nuevo en el próximo paso del reloj.
      } finally {
        cargando = false;
      }
    }
    function alReloj() {
      if (!controlRef.current.cargado) {
        void cargar();
        return;
      }
      cliente.pedir('GetStreamStatus').then(
        (transmision) => {
          if (vivo && conectado) despachar({ tipo: 'transmision', transmision });
        },
        () => undefined,
      );
    }
    function pararReloj() {
      if (reloj) clearInterval(reloj);
      reloj = null;
    }
    function desconectado() {
      conectado = false;
      conectadoRef.current = false;
      pararReloj();
      soltarTope();
      soltarRotulos();
      despachar({ tipo: 'desconectado' });
    }

    const dejarEstado = cliente.alEstado((e) => {
      if (!vivo) return;
      setEstadoCliente(e);
      if (e.fase === 'conectado') {
        conectado = true;
        conectadoRef.current = true;
        void cargar();
        pararReloj();
        reloj = setInterval(alReloj, RELOJ_MS);
        if (saludo) clearInterval(saludo);
        saludo = setInterval(saludar, HOLA_MS);
        saludar();
      } else {
        desconectado();
      }
    });
    const dejarEvento = cliente.alEvento((tipo, datos) => {
      if (!vivo) return;
      if (tipo === 'CustomEvent') {
        const estado = conectado ? leerEstadoPanel(datos, slug) : null;
        if (!estado) return;
        setRotulos(estado);
        if (ausente) clearTimeout(ausente);
        ausente = setTimeout(() => {
          ausente = null;
          if (vivo) setRotulos(ROTULOS_INICIAL);
        }, PANEL_AUSENTE_MS);
        return;
      }
      despachar({ tipo: 'evento', nombre: tipo, datos });
      if (tipo === 'CurrentSceneTransitionChanged') {
        // El aviso no trae la duración ni si es fija: se vuelve a leer.
        cliente.pedir('GetCurrentSceneTransition').then(
          (transicion) => {
            if (vivo && conectado) despachar({ tipo: 'transicion_actual', transicion });
          },
          () => undefined,
        );
      }
    });
    // Con el celular bloqueado o la app atrás no se sostiene el socket: al volver se conecta y se pide todo.
    const dejarApp = AppState.addEventListener('change', (s) => {
      if (!vivo) return;
      if (s === 'active') {
        if (!conectado) cliente.conectar(c);
      } else if (s === 'background') {
        cliente.cerrar();
        desconectado();
        setEstadoCliente({ fase: 'conectando' });
      }
    });

    setEstadoCliente({ fase: 'conectando' });
    cliente.conectar(c);

    return () => {
      vivo = false;
      conectadoRef.current = false;
      pararReloj();
      soltarTope();
      soltarRotulos();
      dejarEstado();
      dejarEvento();
      dejarApp.remove();
      cliente.cerrar();
      if (clienteRef.current === cliente) clienteRef.current = null;
      despachar({ tipo: 'desconectado' });
    };
  }, [ip, puerto, clave, slug, despachar, soltarTope]);

  const pasarEscena = useCallback(
    (nombre: string) => {
      const cliente = clienteRef.current;
      if (!cliente) return;
      const antes = controlRef.current;
      despachar({ tipo: 'pedir_escena', nombre });
      if (controlRef.current === antes) return; // en pausa, ya al aire o no existe
      soltarTope();
      const vencer = () => {
        if (controlRef.current.pasandoA !== nombre) return;
        soltarTope();
        despachar({ tipo: 'pausa_vencida' });
      };
      tope.current = setTimeout(vencer, PAUSA_MAXIMA_MS);
      cliente.pedir('SetCurrentProgramScene', { sceneName: nombre }).catch(vencer);
    },
    [despachar, soltarTope],
  );

  const elegirTransicion = useCallback((nombre: string) => {
    clienteRef.current?.pedir('SetCurrentSceneTransition', { transitionName: nombre }).catch(() => undefined);
  }, []);

  const cambiarDuracion = useCallback(
    (sentido: 1 | -1) => {
      const cliente = clienteRef.current;
      const t = controlRef.current.transicion;
      if (!cliente || !t || t.fija || t.duracionMs === null) return;
      const nueva = pasoDeDuracion(t.duracionMs, sentido);
      if (nueva === t.duracionMs) return;
      // Se ve enseguida; OBS lo confirma con su aviso.
      despachar({ tipo: 'evento', nombre: 'CurrentSceneTransitionDurationChanged', datos: { transitionDuration: nueva } });
      cliente.pedir('SetCurrentSceneTransitionDuration', { transitionDuration: nueva }).catch(() => undefined);
    },
    [despachar],
  );

  // Las órdenes no cambian nada acá: el panel las ejecuta y manda su estado nuevo.
  const ordenar = useCallback(
    (orden: OrdenRotulo) => {
      if (!conectadoRef.current) return;
      clienteRef.current?.pedir('BroadcastCustomEvent', { eventData: mensajeOrden(slug, orden) }).catch(() => undefined);
    },
    [slug],
  );
  const mostrarRotulo = useCallback((id: string) => ordenar({ orden: 'mostrar', id }), [ordenar]);
  const siguienteRotulo = useCallback(() => ordenar({ orden: 'siguiente' }), [ordenar]);
  const ocultarRotulo = useCallback(() => ordenar({ orden: 'ocultar' }), [ordenar]);

  return useMemo(
    () => ({ cliente: estadoCliente, control, pasarEscena, elegirTransicion, cambiarDuracion, rotulos, mostrarRotulo, siguienteRotulo, ocultarRotulo }),
    [estadoCliente, control, pasarEscena, elegirTransicion, cambiarDuracion, rotulos, mostrarRotulo, siguienteRotulo, ocultarRotulo],
  );
}
