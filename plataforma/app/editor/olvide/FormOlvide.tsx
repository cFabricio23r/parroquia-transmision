'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Boton } from '../../componentes/Boton';
import { CajaInfo } from '../../componentes/CajaInfo';
import { CampoTexto } from '../../componentes/CampoTexto';
import { Icono } from '../../componentes/Icono';
import { MensajeEstado } from '../../componentes/MensajeEstado';
import { useEnvio } from '../../componentes/useEnvio';
import { pedirRecuperacion } from '../acciones-sesion';

/**
 * A3 · ¿Olvidaste tu contraseña? (AB/VicAccesoOlvide). Después de enviar, la tarjeta se reemplaza
 * por «Revisa tu correo», exista o no la cuenta, y el foco pasa al título.
 */
export function FormOlvide() {
  const [enviado, setEnviado] = useState<string>();
  const [fallos, setFallos] = useState(0); // >0: la acción no llegó al servidor
  const { ocupado, enviar: enviarAccion } = useEnvio();
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (enviado !== undefined) titulo.current?.focus();
  }, [enviado]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const correo = String(new FormData(e.currentTarget).get('correo') ?? '').trim();
    const r = await enviarAccion(() => pedirRecuperacion(correo));
    if (r.tipo === 'ocupado') return;
    if (r.tipo === 'fallo') {
      setFallos((n) => n + 1);
      return;
    }
    setFallos(0);
    setEnviado(correo);
  }

  if (enviado !== undefined) {
    return (
      <>
        <span className="pv-acceso-sobre">
          <Icono nombre="mail" tamano={32} grosor={1.75} />
        </span>
        <div className="pv-acceso-cabeza">
          <h1 ref={titulo} tabIndex={-1} className="pv-titulo-acceso">
            Revisa tu correo
          </h1>
          <p className="pv-texto-acceso">
            Si <b>{enviado}</b> tiene una cuenta, le llegó un enlace. Ábrelo desde este dispositivo para crear la contraseña nueva.
          </p>
        </div>
        <CajaInfo>¿No llega? Busca en la carpeta de spam o de promociones. El enlace dura una hora.</CajaInfo>
        <div className="pv-acceso-dos-botones">
          <Boton variante="secundario" href="/editor/entrar">
            Volver a entrar
          </Boton>
          <Boton variante="fantasma" onClick={() => setEnviado(undefined)}>
            Enviar otro enlace
          </Boton>
        </div>
      </>
    );
  }
  return (
    <form method="post" onSubmit={enviar}>
      <Boton variante="fantasma" compacto href="/editor/entrar" className="pv-acceso-volver">
        <Icono nombre="arrowl" tamano={14} />
        Volver a entrar
      </Boton>
      <div className="pv-acceso-cabeza">
        <h1 className="pv-titulo-acceso">Crea una contraseña nueva</h1>
        <p className="pv-texto-acceso">Escribe tu correo y te enviamos un enlace. El enlace sirve una sola vez y dura una hora.</p>
      </div>
      {fallos > 0 && <MensajeEstado key={fallos} codigo="sin-conexion" incrustado rol="alert" enfocar />}
      <CampoTexto id="correo" etiqueta="Correo" type="email" icono="mail" autoComplete="email" required />
      <Boton type="submit" anchoCompleto grande ocupado={ocupado}>
        Enviar enlace
      </Boton>
    </form>
  );
}
