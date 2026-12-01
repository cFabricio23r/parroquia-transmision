'use client';
// Los textos de una transmisión de la semana (el lápiz de su fila): los rótulos, el título en Facebook y la hora y el
// tipo de ese día. Editar un día no cambia la fija ni la serie: guarda la copia completa del día.
import { useEffect, useState } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { diaLargo, textoHora, tituloItem } from '../../../../../lib/editor/semana-textos';
import type { OperacionSemana } from '../../../../../lib/semana-editor';
import { SEMANA, type ItemSemana, type TipoCampos } from '../../../../../lib/semana';
import { Cajon } from './Cajon';
import { CamposTransmision, SelectTipo, type Guardar } from './CamposTransmision';

const ORIGEN_LARGO = { fija: 'fija', serie: 'serie', unica: 'una sola vez' } as const;

export function DialogoDia({
  item,
  disponibles,
  ocupado,
  onCerrar,
  onGuardar,
  onSaltar,
  onBorrar,
}: {
  item: ItemSemana | null;
  disponibles: TipoCampos[];
  ocupado: boolean;
  onCerrar: () => void;
  onGuardar: Guardar;
  onSaltar: (it: ItemSemana) => Promise<string | undefined>;
  onBorrar: (it: ItemSemana) => void;
}) {
  const [hora, setHora] = useState('');
  const [tipo, setTipo] = useState('');
  const [datos, setDatos] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!item) return;
    setHora(item.hora);
    setTipo(item.tipo);
    setDatos(SEMANA.limpiarDatos(item.datos));
    setError(null);
  }, [item]);

  const listo = async () => {
    if (!item) return;
    // Sin cambios no se guarda: el día quedaría como editado y dejaría de seguir a su fija.
    const igual = hora === item.hora && tipo === item.tipo && JSON.stringify(datos) === JSON.stringify(SEMANA.limpiarDatos(item.datos));
    if (igual) return onCerrar();
    // El servidor deriva el origen, el id y la fecha de la clave (leerOperacion).
    const op = { op: 'editar-dia', clave: item.clave, hora, tipo, datos } as unknown as OperacionSemana;
    setError((await onGuardar(op)) ?? null);
  };

  const celebrante = item ? SEMANA.leerCampo(item.datos, 'celebrante').trim() : '';
  return (
    <Cajon
      abierto={item !== null}
      titulo={item ? tituloItem(item, SEMANA.tipoDeClave(disponibles, item.tipo)?.nombre ?? item.tipo) : 'Textos'}
      texto={item && `${diaLargo(item.fecha)} · ${textoHora(item.hora)} · ${ORIGEN_LARGO[item.origen]}${celebrante ? ` · preside ${celebrante}` : ''}`}
      error={error}
      onCerrar={onCerrar}
      pie={
        <>
          <span className="sem-cajon-nota">Al tocar Listo se guarda y llega a la app.</span>
          {item?.origen === 'unica' && (
            <Boton variante="fantasma-peligro" onClick={() => onBorrar(item)}>
              Borrar
            </Boton>
          )}
          {item && item.origen !== 'unica' && (
            <Boton variante="fantasma" ocupado={ocupado} onClick={() => void onSaltar(item).then((e) => setError(e ?? null))}>
              Saltar esta semana
            </Boton>
          )}
          <Boton ocupado={ocupado} onClick={() => void listo()}>
            Listo
          </Boton>
        </>
      }
    >
      <CamposTransmision tipo={SEMANA.tipoDeClave(disponibles, tipo)} datos={datos} onCambiar={setDatos} marcarFaltas />
      <fieldset className="sem-grupo">
        <legend>Solo este día</legend>
        <div className="sem-fila">
          <CampoTexto id="sem-dia-hora" etiqueta="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          <SelectTipo id="sem-dia-tipo" valor={tipo} disponibles={disponibles} onCambiar={setTipo} />
        </div>
      </fieldset>
    </Cajon>
  );
}
