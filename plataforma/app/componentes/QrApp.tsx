// El QR de la descarga de la app: oscuro sobre blanco en los dos modos, para que cualquier cámara lo lea.
import { QR_LADO, QR_TRAZO } from '../../lib/descarga-app';

export function QrApp({ tamano, className }: { tamano: number; className?: string }) {
  return (
    <svg
      className={className}
      width={tamano}
      height={tamano}
      viewBox={`0 0 ${QR_LADO} ${QR_LADO}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Código QR para descargar la app"
    >
      <rect width={QR_LADO} height={QR_LADO} fill="#fff" />
      <path d={QR_TRAZO} fill="#051733" />
    </svg>
  );
}
