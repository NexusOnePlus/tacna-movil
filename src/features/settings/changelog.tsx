import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDark } from './settings-provider';

const releases = [
  {
    version: '1.1.1',
    title: 'Explora Tacna sin conexión',
    groups: {
      New: [
        'Descarga el mapa y los lugares desde Ajustes. Tras la primera descarga podrás consultarlos sin conexión.',
        'Elige el aspecto claro, oscuro o del sistema. El mapa sigue tu elección.',
        'Vuelve a los lugares y líneas recientes o borra el historial en tu teléfono.',
        'Elige el origen o el destino tocando la mira junto a cada campo y luego toca el punto en el mapa.',
        'Al elegir un destino por voz aparece «Calculando ruta» antes de abrir los buses sugeridos.',
      ],
      Changes: [
        'Aparecen más lugares al acercarte, cada uno con su icono por categoría. Filtra u oculta todos los puntos.',
        'Di tu destino una vez. Cuando termines, elige una coincidencia y toca Ver rutas.',
        'La pantalla de inicio muestra el logo de Tacna Móvil. En Rutas puedes identificar la 2B por su imagen.',
        'Las rutas y los tramos del viaje llevan flechas de dirección que se espacian según el zoom.',
        'Si giras el mapa aparece una brújula a la izquierda; tócala para volver al norte.',
      ],
      Fixes: [
        'El micrófono se alinea con la barra inferior, incluso en pantallas estrechas.',
        'La voz prioriza nombres completos y evita sugerir lugares que solo coinciden en una palabra común.',
        'Lugares, voz y planificación usan el mismo catálogo actualizado.',
        'El mapa sin conexión ya no rellena los ríos como áreas: ahora se dibujan como líneas.',
      ],
    },
  },
  {
    version: '1.0.0',
    title: 'Tus viajes en Tacna',
    groups: {
      New: [
        'Consulta líneas, paraderos y buses en vivo.',
        'Busca por voz y planifica un viaje desde tu ubicación.',
        'Comprueba las actualizaciones en Ajustes.',
      ],
      Changes: [
        'El mapa muestra cada tramo del viaje en un panel flotante.',
        'La app recuerda la última línea que elegiste.',
      ],
      Fixes: [
        'Los viajes respetan el sentido del recorrido y el orden de las paradas.',
        'Puedes quitar la ruta guardada sin que vuelva a seleccionarse sola.',
      ],
    },
  },
] as const;

export function Changelog({ visible, close }: { visible: boolean; close: () => void }) {
  const dark = useDark();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const release = releases[index];
  const ink = dark ? '#F5F5F7' : '#131316',
    accent = dark ? '#65B5FF' : '#005FCC';
  const panel = dark ? '#1C1C1E' : '#FFFFFF';
  const tones = {
    New: dark ? '#5BD797' : '#007A49',
    Changes: accent,
    Fixes: dark ? '#FFBB72' : '#9F4C00',
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, paddingTop: insets.top + 12, backgroundColor: '#0006' }}>
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            backgroundColor: dark ? '#09090B' : '#F2F2F7',
          }}
        >
          <View
            style={{
              marginTop: 9,
              alignSelf: 'center',
              width: 38,
              borderRadius: 3,
              height: 5,
              backgroundColor: '#88888E66',
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 20,
            }}
          >
            <Text
              accessibilityRole="header"
              style={{ color: ink, fontWeight: '700', fontSize: 22, flex: 1 }}
            >
              Historial de cambios
            </Text>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={12}>
              <Text style={{ color: accent, fontSize: 17, fontWeight: '600' }}>Listo</Text>
            </Pressable>
          </View>
          <View
            style={{
              marginHorizontal: 20,
              flexDirection: 'row',
              padding: 3,
              backgroundColor: '#85858929',
              borderRadius: 13,
            }}
          >
            {releases.map((item, i) => (
              <Pressable
                key={item.version}
                accessibilityRole="tab"
                accessibilityState={{ selected: index === i }}
                onPress={() => setIndex(i)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor: index === i ? panel : 'transparent',
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: ink }}>{item.version}</Text>
              </Pressable>
            ))}
          </View>
          <ScrollView
            key={release.version}
            contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 26 }}
          >
            <Animated.View entering={FadeIn.duration(180)} style={{ gap: 18 }}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 8 }}
              >
                <Image
                  source={require('@/assets/logo.png')}
                  style={{ width: 68, height: 68, borderRadius: 16 }}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 25,
                    color: ink,
                    fontWeight: '700',
                    letterSpacing: -0.6,
                  }}
                >
                  {release.title}
                </Text>
              </View>
              {(['New', 'Changes', 'Fixes'] as const).map((group) => (
                <View
                  key={group}
                  style={{ borderRadius: 22, backgroundColor: panel, padding: 18, gap: 12 }}
                >
                  <Text
                    accessibilityRole="header"
                    style={{ fontWeight: '700', fontSize: 19, color: tones[group] }}
                  >
                    {group}
                  </Text>
                  {release.groups[group].map((line) => (
                    <View key={line} style={{ flexDirection: 'row', gap: 10 }}>
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: tones[group],
                          marginTop: 9,
                        }}
                      />
                      <Text style={{ color: ink, flex: 1, fontSize: 16, lineHeight: 23 }}>
                        {line}
                      </Text>
                    </View>
                  ))}
                  {index === 0 && group === 'Changes' && (
                    <Image
                      accessibilityLabel="Bus de la línea 2B"
                      source={require('@/assets/linea2B.png')}
                      resizeMode="contain"
                      style={{ height: 148, width: '100%' }}
                    />
                  )}
                </View>
              ))}
            </Animated.View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
