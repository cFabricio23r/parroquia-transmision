// El editor web, como ilustración: los rótulos de la misa y lo único que falta.
const MENU = ['Identidad', 'Patrono', 'Horarios', 'Avisos', 'Pantallas', 'Rótulos'] as const;

export function TarjetaEditor() {
  return (
    <div
      className="browser"
      role="img"
      aria-label="Dibujo ilustrativo del editor web: los rótulos de la misa dominical, con un aviso de que falta la respuesta del salmo, y el botón Publicar"
    >
      <div aria-hidden="true">
        <div className="bar">
          <i />
          <i />
          <i />
          <span>Editor web</span>
        </div>
        <div className="st-ed-cuerpo">
          <div className="col st-ed-menu">
            {MENU.map((m) => (
              <div key={m} className={`ed-nav${m === 'Rótulos' ? ' on' : ''}`}>
                {m}
                {m === 'Rótulos' && <span className="st st-warn" />}
              </div>
            ))}
          </div>
          <div className="col st-ed-panel">
            <span className="st-ed-parroquia">Inmaculada Concepción de María</span>
            <b className="serif st-ed-titulo">Rótulos · Misa dominical</b>
            <div className="ed-row">
              <b>Celebrante</b>
              <span>Pbro. Edgardo Reyes</span>
            </div>
            <div className="ed-row">
              <b>1.ª lectura</b>
              <span>Isaías 63, 16-17; 64, 1-8</span>
            </div>
            <div className="ed-row" style={{ alignItems: 'center' }}>
              <b>Salmo</b>
              <span className="chip chip-warn st-ed-falta">Falta la respuesta</span>
            </div>
            <div className="row st-ed-pie">
              <span>+ 3 más · 5 de 6 listos</span>
              <span className="btn btn-primary st-ed-publicar">Publicar</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
