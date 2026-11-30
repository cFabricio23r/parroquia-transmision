import type { ReactNode } from 'react';
import { GUION_TEMA } from '../lib/sitio/tema';

export const metadata = { title: 'Plataforma de parroquias' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: el guion de abajo le pone data-st-tema a <html> antes de que React hidrate.
    <html lang="es" suppressHydrationWarning>
      <body>
        {/* Lo primero del <body>, en todas las rutas (inicio, legales y editor): pone el modo guardado
            (claro u oscuro) antes de pintar, para que la página no parpadee con el otro modo. */}
        <script dangerouslySetInnerHTML={{ __html: GUION_TEMA }} />
        {children}
      </body>
    </html>
  );
}
