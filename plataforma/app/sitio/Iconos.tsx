// Íconos de línea de la página de inicio. Todos decorativos.
const TRAZOS = {
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  modo: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </>
  ),
  facebook: <path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z" />,
  celular: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  computadora: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8" />
    </>
  ),
  descargar: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  listo: <path d="m5 12 5 5 9-10" />,
  ocultar: <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.3 4M6.3 6.3C3.6 8 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />,
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 18, grosor = 1.75 }: { nombre: NombreIcono; tamano?: number; grosor?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      {TRAZOS[nombre]}
    </svg>
  );
}
