import Constants from 'expo-constants';
import { Children, Fragment, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NAV_BAR_HEIGHT } from '@/components/icons/nav-icons';

import { useSettings } from './settings-provider';

const ACCENT = '#1B63D6';

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, update } = useSettings();

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + NAV_BAR_HEIGHT + 64 },
        ]}>
        <Text style={styles.title}>Ajustes</Text>

        <Section title="Mapa">
          <SwitchRow
            label="Mostrar recorrido"
            value={settings.showRoute}
            onChange={(showRoute) => update({ showRoute })}
          />
          <SwitchRow
            label="Mostrar paradas"
            value={settings.showStops}
            onChange={(showStops) => update({ showStops })}
          />
        </Section>

        <Section title="Acerca de">
          <InfoRow label="Aplicación" value={Constants.expoConfig?.name ?? 'Tacna Móvil'} />
          <InfoRow label="Versión" value={Constants.expoConfig?.version ?? '-'} />
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {Children.toArray(children).map((child, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={styles.divider} />}
            {child}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

function SwitchRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: ACCENT }}
        accessibilityLabel={label}
      />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#F3F0EA',
  },
  content: {
    paddingHorizontal: 22,
    gap: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#010101',
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: 'rgba(0, 0, 0, 0.45)',
  },
  card: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flex: 1,
    fontSize: 16,
    color: '#010101',
  },
  value: {
    fontSize: 16,
    color: 'rgba(0, 0, 0, 0.5)',
  },
});
