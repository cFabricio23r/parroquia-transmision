import type { ReactNode } from 'react';
// Las páginas legales usan el aspecto del sitio público (el de la página de inicio).
import '../estilos/sitio.css';

export default function LegalLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
