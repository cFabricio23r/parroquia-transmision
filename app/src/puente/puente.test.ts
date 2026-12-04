import {
  SCRIPT_AGREGADA,
  SCRIPT_AVISAR_DESLIZADO,
  SCRIPT_IR_A_EN_VIVO,
  SCRIPT_ESCENA,
  SCRIPT_INICIAR_TRANSMISION,
  SCRIPT_IR_A_PREPARAR,
  SCRIPT_TEMA,
  claveEstado,
  esMensajeDelPanel,
  leerMensaje,
  scriptPanel,
  urlPanel,
  urlPanelSiLista,
} from './puente';

describe('leerMensaje', () => {
  it('lee un mensaje de estado bien formado', () => {
    expect(leerMensaje('{"tipo":"estado","json":"{}"}')).toEqual({ tipo: 'estado', json: '{}' });
  });

  it('da null ante texto que no es JSON', () => {
    expect(leerMensaje('hola')).toBeNull();
  });

  it('lee «Agregar a la semana» solo con un día, una hora y un estado', () => {
    const m = { tipo: 'agregar-semana', fecha: '2026-12-01', hora: '18:30', json: '{}' };
    expect(leerMensaje(JSON.stringify(m))).toEqual(m);
    for (const mal of [{ fecha: '2026-13-01' }, { fecha: 5 }, { hora: '24:00' }, { hora: '6:00' }, { json: {} }]) {
      expect(leerMensaje(JSON.stringify({ ...m, ...mal }))).toBeNull();
    }
    expect(leerMensaje('{"tipo":"guardadas","lista":[],"pendientes":[]}')).toBeNull();
  });

  it('SCRIPT_AGREGADA contesta true o false', () => {
    expect(SCRIPT_AGREGADA(true)).toContain('semanaAgregadaApp(true)');
    expect(SCRIPT_AGREGADA(false)).toContain('semanaAgregadaApp(false)');
    expect(SCRIPT_AGREGADA(false, 'tipo')).toContain("semanaAgregadaApp(false, 'tipo')");
  });

  it('da null ante otro tipo de mensaje', () => {
    expect(leerMensaje('{"tipo":"otro"}')).toBeNull();
  });

  it('da null si json no es un texto', () => {
    expect(leerMensaje('{"tipo":"estado","json":5}')).toBeNull();
  });

  it('da null ante JSON que no es un objeto', () => {
    expect(leerMensaje('null')).toBeNull();
    expect(leerMensaje('"estado"')).toBeNull();
    expect(leerMensaje('[1,2]')).toBeNull();
    expect(leerMensaje('')).toBeNull();
  });

  it('no deja pasar campos de más', () => {
    expect(leerMensaje('{"tipo":"estado","json":"{}","extra":1}')).toEqual({ tipo: 'estado', json: '{}' });
  });
});

describe('leerMensaje · Ir a Cámara', () => {
  it('acepta solo la escena Cámara', () => {
    expect(leerMensaje('{"tipo":"escena","escena":"camara","extra":1}')).toEqual({ tipo: 'escena', escena: 'camara' });
    for (const e of ['"inicio"', '"Camara"', '""', '["camara"]', 'null', '1']) {
      expect(leerMensaje(`{"tipo":"escena","escena":${e}}`)).toBeNull();
    }
    expect(leerMensaje('{"tipo":"escena"}')).toBeNull();
  });
});

describe('el modo y el inicio de la transmisión', () => {
  const correr = (script: string, ventana: object, documento: object = {}) =>
    new Function('window', 'document', script)(ventana, documento);

  it('SCRIPT_TEMA llama a fijarTemaApp y no falla con un panel viejo', () => {
    const fijarTemaApp = jest.fn();
    correr(SCRIPT_TEMA('claro'), { fijarTemaApp });
    expect(fijarTemaApp).toHaveBeenCalledWith('claro');
    expect(() => correr(SCRIPT_TEMA('oscuro'), {})).not.toThrow();
    expect(SCRIPT_TEMA("x'); alert(1); ('" as never)).toBe('true;');
  });

  it('SCRIPT_INICIAR_TRANSMISION usa la función del panel nuevo, sin tocar la pestaña', () => {
    const iniciarTransmisionApp = jest.fn();
    const getElementById = jest.fn();
    correr(SCRIPT_INICIAR_TRANSMISION, { iniciarTransmisionApp }, { getElementById });
    expect(iniciarTransmisionApp).toHaveBeenCalledTimes(1);
    expect(getElementById).not.toHaveBeenCalled();
  });

  it('con un panel viejo, SCRIPT_INICIAR_TRANSMISION toca tab-vivo; sin la pestaña no falla', () => {
    const click = jest.fn();
    correr(SCRIPT_INICIAR_TRANSMISION, {}, { getElementById: (id: string) => (id === 'tab-vivo' ? { click } : null) });
    expect(click).toHaveBeenCalledTimes(1);
    expect(() => correr(SCRIPT_INICIAR_TRANSMISION, {}, { getElementById: () => null })).not.toThrow();
  });

  it('SCRIPT_IR_A_PREPARAR usa la función del panel nuevo si está', () => {
    const irAPrepararApp = jest.fn();
    const getElementById = jest.fn();
    correr(SCRIPT_IR_A_PREPARAR, { irAPrepararApp }, { getElementById });
    expect(irAPrepararApp).toHaveBeenCalledTimes(1);
    expect(getElementById).not.toHaveBeenCalled();
  });
});

describe('scripts del panel', () => {
  it('el sondeo lee el estado de la parroquia y lo manda a la app', () => {
    const script = scriptPanel('ciudad-arce');
    expect(script).toContain("localStorage.getItem('pev_ciudad-arce_estado_v1')");
    expect(script).toContain('window.ReactNativeWebView.postMessage');
    expect(script).not.toContain('parroquia_obs_estado_v1');
    expect(script).toContain('1000');
    expect(script.trim().endsWith('true;')).toBe(true);
  });

  it('scriptPanel lanza con un slug inválido', () => {
    expect(() => scriptPanel("x');y")).toThrow();
  });

  it('el sondeo manda un mensaje que leerMensaje acepta, y solo cuando cambia', () => {
    const enviados: string[] = [];
    const almacen: Record<string, string> = { 'pev_ciudad-arce_estado_v1': '{"tipo":"horasanta"}' };
    const intervalos: Array<() => void> = [];
    const ventana = {
      ReactNativeWebView: { postMessage: (m: string) => enviados.push(m) },
      localStorage: { getItem: (k: string) => (k in almacen ? almacen[k] : null) },
      setInterval: (cb: () => void) => {
        intervalos.push(cb);
        return 1;
      },
    };
    // Se corre el script con una ventana falsa.
    new Function('window', 'localStorage', 'setInterval', scriptPanel('ciudad-arce'))(
      ventana,
      ventana.localStorage,
      ventana.setInterval,
    );
    expect(enviados).toHaveLength(1);
    expect(leerMensaje(enviados[0])).toEqual({ tipo: 'estado', json: '{"tipo":"horasanta"}' });
    intervalos[0]();
    expect(enviados).toHaveLength(1);
    almacen['pev_ciudad-arce_estado_v1'] = '{"tipo":"dominical"}';
    intervalos[0]();
    expect(enviados).toHaveLength(2);
    expect(leerMensaje(enviados[1])).toEqual({ tipo: 'estado', json: '{"tipo":"dominical"}' });
  });

  it('el sondeo no manda nada si todavía no hay estado guardado', () => {
    const enviados: string[] = [];
    const ventana = {
      ReactNativeWebView: { postMessage: (m: string) => enviados.push(m) },
      localStorage: { getItem: () => null },
      setInterval: () => 1,
    };
    new Function('window', 'localStorage', 'setInterval', scriptPanel('ciudad-arce'))(
      ventana,
      ventana.localStorage,
      ventana.setInterval,
    );
    expect(enviados).toHaveLength(0);
  });

  it('ir a En vivo toca la pestaña tab-vivo', () => {
    expect(SCRIPT_IR_A_EN_VIVO).toContain('tab-vivo');
    expect(SCRIPT_IR_A_EN_VIVO).toContain('click()');
    expect(SCRIPT_IR_A_EN_VIVO.trim().endsWith('true;')).toBe(true);
  });

  it('la escena avisa al panel con fijarEscenaApp', () => {
    const correr = (script: string, nuevo: boolean): string[] => {
      const llamadas: string[] = [];
      const window = {
        fijarEscenaApp: (e: string) => llamadas.push('escena ' + e),
        ...(nuevo ? { fijarModoApp: (m: string) => llamadas.push('modo ' + m) } : {}),
      };
      new Function('window', script)(window);
      return llamadas;
    };
    // El momento va antes que la escena.
    expect(correr(SCRIPT_ESCENA('gracias', 'aire'), true)).toEqual(['modo aire', 'escena gracias']);
    expect(correr(SCRIPT_ESCENA('camara', 'ensayo'), true)).toEqual(['modo ensayo', 'escena camara']);
    expect(correr(SCRIPT_ESCENA('inicio', 'antes'), true)).toEqual(['modo antes', 'escena inicio']);
    // Un panel viejo no sabe ensayar: fuera del aire los rótulos siguen bloqueados.
    expect(correr(SCRIPT_ESCENA('camara', 'aire'), false)).toEqual(['escena camara']);
    expect(correr(SCRIPT_ESCENA('camara', 'ensayo'), false)).toEqual(['escena inicio']);
    new Function('window', SCRIPT_ESCENA('camara', 'ensayo'))({});
    expect(SCRIPT_ESCENA('inicio', 'antes').trim().endsWith('true;')).toBe(true);
  });

  it('una escena desconocida no inyecta nada', () => {
    expect(SCRIPT_ESCENA("x'); alert(1); ('" as never, 'aire')).not.toContain('fijarEscenaApp');
    expect(SCRIPT_ESCENA('camara', "x'); alert(1); ('" as never)).not.toContain('fijarEscenaApp');
  });
});

describe('volver a Preparar (review M9 de la Tarea 8)', () => {
  it('toca la pestaña tab-preparar', () => {
    expect(SCRIPT_IR_A_PREPARAR).toContain('tab-preparar');
    expect(SCRIPT_IR_A_PREPARAR).toContain('click()');
    expect(SCRIPT_IR_A_PREPARAR.trim().endsWith('true;')).toBe(true);
  });
  it('hace click en el botón con ese id, y no falla si no existe', () => {
    const click = jest.fn();
    const documento = { getElementById: (id: string) => (id === 'tab-preparar' ? { click } : null) };
    new Function('document', SCRIPT_IR_A_PREPARAR)(documento);
    expect(click).toHaveBeenCalledTimes(1);
    expect(() => new Function('document', SCRIPT_IR_A_PREPARAR)({ getElementById: () => null })).not.toThrow();
  });
});

describe('claveEstado', () => {
  it('es la clave del estado de esa parroquia', () => {
    expect(claveEstado('ciudad-arce')).toBe('pev_ciudad-arce_estado_v1');
  });
  it('lanza con un slug inválido', () => {
    expect(() => claveEstado("x');y")).toThrow();
    expect(() => claveEstado('')).toThrow();
  });
});

describe('urlPanel', () => {
  it('es el panel de la parroquia en modo app, con el diseño nuevo y el modo', () => {
    expect(urlPanel('https://p.app', 'ciudad-arce', 'oscuro')).toBe('https://p.app/ciudad-arce/panel.html?modo=app&diseno=2&tema=oscuro');
    expect(urlPanel('https://p.app', 'ciudad-arce', 'claro')).toBe('https://p.app/ciudad-arce/panel.html?modo=app&diseno=2&tema=claro');
    expect(urlPanel('https://p.app', 'ciudad-arce', 'x&y' as never)).toBe('https://p.app/ciudad-arce/panel.html?modo=app&diseno=2&tema=oscuro');
  });
});

describe('urlPanelSiLista', () => {
  // El panel no se carga hasta que lo nativo sabe la parroquia (Copias.fijar): antes, Interceptor.kt
  // responde 403 vacío y el WebView muestra «Página web no disponible» sin volver a intentar.
  it('no da dirección mientras la parroquia no quedó fijada en lo nativo', () => {
    expect(urlPanelSiLista('https://p.app', 'ciudad-arce', false, 'claro')).toBeNull();
  });
  it('da la dirección del panel cuando ya quedó fijada', () => {
    expect(urlPanelSiLista('https://p.app', 'ciudad-arce', true, 'claro')).toBe(
      'https://p.app/ciudad-arce/panel.html?modo=app&diseno=2&tema=claro',
    );
  });
});

describe('esMensajeDelPanel', () => {
  it('acepta solo el origen exacto de la plataforma', () => {
    expect(esMensajeDelPanel('https://p.app/ciudad-arce/panel.html', 'https://p.app')).toBe(true);
    expect(esMensajeDelPanel('https://p.app/ciudad-arce/panel.html?modo=app', 'https://p.app')).toBe(true);
  });
  it('rechaza los assets, otros orígenes parecidos y la falta de url', () => {
    expect(esMensajeDelPanel('file:///android_asset/x', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel('https://p.app.evil.com/ciudad-arce/panel.html', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel('https://p.app@evil.com/', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel('http://p.app/ciudad-arce/panel.html', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel('https://p.app:8443/', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel('', 'https://p.app')).toBe(false);
    expect(esMensajeDelPanel(undefined, 'https://p.app')).toBe(false);
  });
});

describe('el panel avisa cuando se desliza (Preparar plegada)', () => {
  it('leerMensaje acepta el aviso y rechaza el que no dice hacia dónde', () => {
    expect(leerMensaje('{"tipo":"deslizado","abajo":true}')).toEqual({ tipo: 'deslizado', abajo: true });
    expect(leerMensaje('{"tipo":"deslizado","abajo":false}')).toEqual({ tipo: 'deslizado', abajo: false });
    expect(leerMensaje('{"tipo":"deslizado","abajo":"si"}')).toBeNull();
    expect(leerMensaje('{"tipo":"deslizado"}')).toBeNull();
  });

  function armar() {
    const enviados: string[] = [];
    const oyentes: Record<string, (e: unknown) => void> = {};
    const raiz = { scrollTop: 0, scrollHeight: 2000, clientHeight: 400 };
    const documento = { scrollingElement: raiz, addEventListener: (t: string, f: (e: unknown) => void) => (oyentes[t] = f) };
    const ventana = { ReactNativeWebView: { postMessage: (m: string) => enviados.push(m) } };
    new Function('window', 'document', SCRIPT_AVISAR_DESLIZADO)(ventana, documento);
    const leidos = () => enviados.map((m) => leerMensaje(m));
    const tocar = (desde: number, hasta: number) => {
      oyentes.touchstart({ touches: [{ clientY: desde }] });
      oyentes.touchend({ changedTouches: [{ clientY: hasta }] });
    };
    return { documento, raiz, oyentes, leidos, tocar };
  }

  it('al deslizar hacia abajo avisa una sola vez', () => {
    const t = armar();
    t.raiz.scrollTop = 10;
    t.oyentes.scroll({ target: t.documento });
    expect(t.leidos()).toEqual([]);
    t.raiz.scrollTop = 60;
    t.oyentes.scroll({ target: t.documento });
    t.raiz.scrollTop = 200;
    t.oyentes.scroll({ target: t.documento });
    expect(t.leidos()).toEqual([{ tipo: 'deslizado', abajo: true }]);
  });
  it('una lista interna que se desliza también cuenta; una fila que solo va de lado, no', () => {
    const t = armar();
    t.oyentes.scroll({ target: { scrollTop: 0, scrollLeft: 80, scrollHeight: 40, clientHeight: 40 } });
    expect(t.leidos()).toEqual([]);
    t.oyentes.scroll({ target: { scrollTop: 90, scrollHeight: 900, clientHeight: 300 } });
    expect(t.leidos()).toEqual([{ tipo: 'deslizado', abajo: true }]);
  });
  it('volver arriba no despliega solo: hace falta jalar hacia abajo estando arriba', () => {
    const t = armar();
    t.raiz.scrollTop = 60;
    t.oyentes.scroll({ target: t.documento });
    t.raiz.scrollTop = 0;
    t.oyentes.scroll({ target: t.documento });
    expect(t.leidos()).toEqual([{ tipo: 'deslizado', abajo: true }]);
    t.tocar(100, 120);
    expect(t.leidos()).toHaveLength(1);
    t.tocar(100, 180);
    expect(t.leidos()).toEqual([{ tipo: 'deslizado', abajo: true }, { tipo: 'deslizado', abajo: false }]);
  });
  it('jalar hacia abajo a mitad de la lista no despliega', () => {
    const t = armar();
    t.raiz.scrollTop = 300;
    t.oyentes.scroll({ target: t.documento });
    t.tocar(100, 260);
    expect(t.leidos()).toEqual([{ tipo: 'deslizado', abajo: true }]);
  });
  it('sin haber plegado, jalar hacia abajo no manda nada', () => {
    const t = armar();
    t.tocar(100, 260);
    expect(t.leidos()).toEqual([]);
  });
  it('se puede volver a plegar después de desplegar', () => {
    const t = armar();
    t.raiz.scrollTop = 60;
    t.oyentes.scroll({ target: t.documento });
    t.raiz.scrollTop = 0;
    t.oyentes.scroll({ target: t.documento });
    t.tocar(100, 180);
    t.raiz.scrollTop = 60;
    t.oyentes.scroll({ target: t.documento });
    expect(t.leidos().map((m) => (m as { abajo: boolean }).abajo)).toEqual([true, false, true]);
  });
});
