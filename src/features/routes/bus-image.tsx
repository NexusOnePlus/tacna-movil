import { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { BusIcon } from '@/components/icons/bus-icon';
import { useDark } from '@/features/settings/settings-provider';
import { readableInk } from '@/lib/color';

import { sheets } from './bus-sheets';

const pages: Record<string, number> = {
  '2B': 23,
  '202': 23,
  '14': 24,
  '11': 24,
  '101': 25,
  '1': 26,
  '15': 26,
  '13': 27,
  '203': 27,
  '90': 28,
  '102': 28,
  '6': 29,
  '10B': 29,
};
const source =
  'https://repositorio.upt.edu.pe/bitstream/handle/20.500.12969/3086/Bedregal-Fernandez-Milagros.pdf?isAllowed=y&sequence=2';

export function LineImage({
  line,
  color,
  size = 48,
  expand = false,
}: {
  line: string;
  color: string;
  size?: number;
  expand?: boolean;
}) {
  const dark = useDark();
  const [open, setOpen] = useState(false);
  const code = line
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^R(?=\d)/, '');
  const page = pages[code];
  const sheet = sheets[code];
  const photo = code === '2B' ? require('@/assets/linea2B.png') : undefined;
  const ink = dark ? '#FFFFFF' : '#19191B';
  const link = dark ? '#64ACFF' : '#0063CC';
  const preview = photo ? (
    <Image source={photo} resizeMode="contain" style={{ width: size, height: size * 0.8 }} />
  ) : (
    <BusIcon size={Math.round(size * 0.68)} color={readableInk(color)} detailColor={color} />
  );
  if (!expand || !page) return preview;
  return (
    <>
      <Pressable
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={'Ver ficha histórica de la línea ' + line}
        onPress={() => setOpen(true)}
      >
        {preview}
        <Text
          style={{
            position: 'absolute',
            right: -3,
            bottom: -3,
            fontSize: 13,
            color: ink,
            backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
            borderRadius: 9,
            width: 18,
            height: 18,
            textAlign: 'center',
          }}
        >
          ↗
        </Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#000A', padding: 16 }}>
          <ScrollView
            style={{
              flexGrow: 0,
              maxHeight: '85%',
              backgroundColor: dark ? '#1C1C1E' : 'white',
              borderRadius: 24,
            }}
            contentContainerStyle={{ padding: 18, gap: 16 }}
          >
            <Text style={{ color: ink, fontWeight: '700', fontSize: 20 }}>
              Línea {line} · Archivo histórico
            </Text>
            {photo && (
              <Image
                source={photo}
                resizeMode="contain"
                style={{ width: '100%', aspectRatio: 1.4 }}
              />
            )}
            {sheet && (
              <Image
                source={sheet}
                resizeMode="contain"
                style={{ width: '100%', aspectRatio: 1.31 }}
              />
            )}
            <Text style={{ color: dark ? '#C7C7CC' : '#505054' }}>
              Ficha de Milagros Michell Bedregal Fernández · UPT. La unidad actual puede variar.
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(source + '#page=' + page)}
            >
              <Text style={{ color: link }}>Ver fotos en la tesis · pág. {page}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              onPress={() =>
                void Linking.openURL('https://creativecommons.org/licenses/by-nc-nd/4.0/')
              }
            >
              <Text style={{ color: link }}>Licencia de la ficha · CC BY-NC-ND 4.0</Text>
            </Pressable>
            <Pressable
              onPress={() => setOpen(false)}
              style={{ padding: 14, backgroundColor: '#1265D6', borderRadius: 22 }}
            >
              <Text style={{ textAlign: 'center', fontWeight: '600', color: 'white' }}>Cerrar</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
