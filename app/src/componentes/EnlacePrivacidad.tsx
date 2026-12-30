// «Política de privacidad»: Google Play pide el enlace también dentro de la app. Abre la página de la
// plataforma en el navegador del celular.
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { obtenerConfig } from '../config/compilacion';
import Boton from './Boton';
import { crearEstilos } from './temaApp';
import { F } from './tema';

export const TEXTO_PRIVACIDAD = 'Política de privacidad';

export function urlPrivacidad(): string | null {
  const c = obtenerConfig();
  return c.ok ? c.config.origenPlataforma + '/privacidad' : null;
}

export default function EnlacePrivacidad({ desactivado = false }: { desactivado?: boolean }) {
  const e = usarEstilos();
  const [fallo, setFallo] = useState(false);
  const url = urlPrivacidad();
  if (!url) return null;
  return (
    <View>
      <Boton
        variante="fantasma"
        texto={TEXTO_PRIVACIDAD}
        ayuda="Se abre en el navegador"
        desactivado={desactivado}
        onPress={() => {
          setFallo(false);
          Linking.openURL(url).catch(() => setFallo(true));
        }}
        estilo={e.boton}
      />
      {fallo ? (
        <Text accessibilityLiveRegion="polite" style={e.fallo}>
          {'No se pudo abrir el navegador. Está en ' + url.replace('https://', '')}
        </Text>
      ) : null}
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    boton: { alignSelf: 'center', paddingHorizontal: 12 },
    fallo: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: t.suave, textAlign: 'center' },
  }),
);
