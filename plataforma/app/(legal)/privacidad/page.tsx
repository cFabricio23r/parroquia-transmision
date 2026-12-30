import { MarcoLegal } from '../MarcoLegal';
import { RESPONSABLE } from '../../../lib/legal';

export const metadata = { title: 'Política de privacidad · Parroquia en Vivo' };

export default function Privacidad() {
  return (
    <MarcoLegal ruta="/privacidad" titulo="Política de privacidad">
      <p>
        «Parroquia en Vivo» es la plataforma y la app con la que las parroquias de la vicaría preparan sus
        pantallas y transmiten sus misas y actividades. La administra {RESPONSABLE}. Esta página explica qué
        datos guardamos, para qué y cómo puedes pedir que los borremos.
      </p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li>
          <strong>Personas que usan la plataforma</strong> (coordinadores y voluntarios invitados): correo
          electrónico, el nombre que cada uno escribe y un registro de los cambios que hace.
        </li>
        <li>
          <strong>Conexión con Facebook</strong>, solo si una parroquia la activa: el nombre de la cuenta de
          Facebook que se conecta, la lista de páginas que esa cuenta administra (nombre, identificador y
          número de seguidores) y los permisos de acceso (tokens) que entrega Facebook. Los tokens se guardan
          cifrados y nunca salen de nuestro servidor.
        </li>
        <li>
          <strong>Claves de transmisión</strong> de Facebook y de YouTube, si la parroquia las guarda: solo las pueden
          usar las personas de esa parroquia y los administradores.
        </li>
        <li>
          <strong>Transmisiones</strong>: el horario, el título y la descripción de cada transmisión, y el
          identificador de los vivos que se crean en Facebook.
        </li>
        <li>
          <strong>Reportes de transmisión</strong>: quién transmitió, cuándo empezó y terminó, las escenas,
          rótulos y títulos que se usaron, los cortes de señal, si se silenció el micrófono, la velocidad del
          internet, y la batería y la temperatura del teléfono. No guardan el video, el sonido ni los comentarios.
        </li>
      </ul>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Para que cada parroquia entre a su espacio y edite su información.</li>
        <li>
          Con Facebook, solo para mostrar las páginas que administras, crear las transmisiones en vivo en esas
          páginas y compartirlas en otras páginas de la vicaría que tú elijas.
        </li>
      </ul>
      <p>No leemos tus mensajes ni tu perfil personal, y no publicamos nada que no pidas.</p>

      <h2>La app del celular</h2>
      <ul>
        <li>
          <strong>Cámara y micrófono</strong>: la cámara se usa para la vista previa, para transmitir y para leer
          el código de conexión de OBS; el micrófono, para el sonido de la transmisión. El video y el sonido salen
          del teléfono solo desde que tocas «Iniciar transmisión», y van a la página de Facebook y, si la parroquia
          lo activó, al canal de YouTube de tu parroquia. No los guardamos en nuestros servidores. El código
          de OBS se lee en el propio teléfono con un componente de Google (ML Kit), que puede enviar a Google datos
          técnicos del teléfono y de su funcionamiento, sin la imagen.
        </li>
        <li>
          <strong>En segundo plano</strong>: si sales de la app o se apaga la pantalla durante una transmisión, la
          cámara y el micrófono siguen al aire hasta que la termines. Mientras tanto hay una notificación fija
          que lo avisa.
        </li>
        <li>
          <strong>Datos en el celular</strong>: tu sesión, la clave de transmisión y la conexión con OBS se guardan
          en el almacenamiento protegido del teléfono. Al cerrar sesión se borran.
        </li>
      </ul>
      <p>
        El registro técnico detallado se guarda en el propio celular y solo sale de él si tú decides compartirlo. Al
        terminar, la app sube a la plataforma un reporte de la transmisión.
      </p>

      <h2>Con quién se comparten</h2>
      <p>
        No vendemos ni compartimos tus datos con nadie para publicidad. Para funcionar usamos estos servicios,
        que guardan o procesan los datos por nosotros: Supabase (base de datos), Vercel (alojamiento de la
        plataforma), Resend (correos de invitación), Meta (Facebook, para
        crear y recibir los vivos) y Google (YouTube, para recibir los vivos si la parroquia lo activa).
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras la parroquia use la plataforma. Al desconectar Facebook, los tokens se borran en el momento.
        Los reportes de transmisión se borran a los 12 meses; la parroquia puede borrarlos antes. Si pides que borremos tus datos, lo hacemos en un plazo de 30 días.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedir ver, corregir o borrar tus datos. Los pasos están en{' '}
        <a href="/eliminar-datos">Cómo eliminar tus datos</a>.
      </p>
    </MarcoLegal>
  );
}
