// La pantalla del control de OBS que monta App sobre «Preparar»: «Conectar» si este celular no tiene
// guardados los datos del OBS de esta parroquia, y el control si los tiene.
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { useTema } from '../../componentes/temaApp';
import { almacenObs, type AlmacenObs } from '../../obs/almacenObs';
import type { ClienteObs } from '../../obs/cliente';
import type { Conexion } from '../../obs/protocolo';
import { usarControlObs } from '../../obs/usarControlObs';
import ConectarObs from './ConectarObs';
import ControlObs from './ControlObs';

const ETIQUETA_DESPIERTA = 'control-obs';

interface Props {
  slug: string;
  /** Vuelve a Preparar. */
  onVolver: () => void;
  /** Para las pruebas. */
  almacen?: AlmacenObs;
  crearCliente?: () => ClienteObs;
}

export default function PantallaControlObs({ slug, onVolver, almacen = almacenObs, crearCliente }: Props) {
  const t = useTema();
  /** undefined: todavía leyendo lo guardado. */
  const [conexion, setConexion] = useState<Conexion | null | undefined>(undefined);
  /** null: el control. Si no, «Conectar», empezando ahí. */
  const [conectando, setConectando] = useState<'pasos' | 'escaner' | 'manual' | null>(null);

  useEffect(() => {
    let vigente = true;
    almacen.leer(slug).then(
      (c) => {
        if (vigente) setConexion(c);
      },
      () => {
        if (vigente) setConexion(null);
      },
    );
    return () => {
      vigente = false;
    };
  }, [almacen, slug]);

  // La pantalla no se apaga mientras el control está abierto.
  useEffect(() => {
    activateKeepAwakeAsync(ETIQUETA_DESPIERTA).catch(() => undefined);
    return () => {
      Promise.resolve(deactivateKeepAwake(ETIQUETA_DESPIERTA)).catch(() => undefined);
    };
  }, []);

  const enControl = conexion != null && conectando === null;
  // Acostado y con ancho para dos columnas (un celular acostado pasa de 560 dp).
  const ventana = useWindowDimensions();
  const horizontal = ventana.width > ventana.height && ventana.width >= 560;
  const obs = usarControlObs(enControl ? conexion : null, slug, crearCliente);

  // OBS muestra la contraseña codificada como en una URL («a b» es «a%20b»). Si se copió así a mano y no
  // coincide, se prueba una sola vez decodificada.
  const otraClave = useRef<Conexion | null>(null);
  const conectar = useCallback(
    (c: Conexion, origen: 'qr' | 'manual' = 'qr') => {
      otraClave.current = null;
      if (origen === 'manual' && c.clave !== null) {
        try {
          const decodificada = decodeURIComponent(c.clave);
          if (decodificada !== c.clave && decodificada !== '') otraClave.current = { ...c, clave: decodificada };
        } catch {
          // No era una contraseña codificada.
        }
      }
      setConexion(c);
      setConectando(null);
      // Si no se puede guardar, el control funciona igual esta vez; la próxima pide conectar de nuevo.
      almacen.guardar(slug, c).catch(() => undefined);
    },
    [almacen, slug],
  );
  const fallo = obs.cliente?.fase === 'sin_conexion' ? obs.cliente.fallo : null;
  useEffect(() => {
    const otra = otraClave.current;
    if (fallo !== 'clave' || !otra) return;
    otraClave.current = null;
    setConexion(otra);
    almacen.guardar(slug, otra).catch(() => undefined);
  }, [fallo, almacen, slug]);

  const desconectar = useCallback(() => {
    almacen.borrar(slug).catch(() => undefined);
    onVolver();
  }, [almacen, slug, onVolver]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.fondo }]}>
      {conexion === undefined ? null : enControl && obs.cliente ? (
        <ControlObs
          cliente={obs.cliente}
          control={obs.control}
          onEscena={obs.pasarEscena}
          onTransicion={obs.elegirTransicion}
          onDuracion={obs.cambiarDuracion}
          horizontal={horizontal}
          rotulos={obs.rotulos}
          onRotulo={obs.mostrarRotulo}
          onSiguienteRotulo={obs.siguienteRotulo}
          onOcultarRotulo={obs.ocultarRotulo}
          onVolver={onVolver}
          onDesconectar={desconectar}
          onEscanear={() => setConectando('escaner')}
          onCorregir={() => setConectando('manual')}
        />
      ) : enControl ? null : (
        <ConectarObs
          key={conectando ?? 'pasos'}
          inicio={conectando ?? 'pasos'}
          anterior={conexion}
          onConectar={conectar}
          // Con datos guardados, «Conectar» se abrió desde el control: se vuelve ahí.
          onVolver={conexion ? () => setConectando(null) : onVolver}
        />
      )}
    </View>
  );
}
