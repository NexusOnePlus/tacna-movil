import { useMapPack } from '@/features/map/map-pack';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Children, Fragment, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NAV_BAR_HEIGHT } from '@/components/icons/nav-icons';
import { checkForUpdate, type UpdateInfo } from '@/features/updates/check-update';
import { useServices } from '@/services/services-provider';

import { useSettings, useDark } from './settings-provider';

const ACCENT = '#1B63D6';

export function SettingsScreen() {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const pack = useMapPack();
  const [history, setHistory] = useState(false);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, update } = useSettings();
  const { dataSource } = useServices();

  const currentVersion = Constants.expoConfig?.version ?? '-';
  const [checking, setChecking] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateInfo | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  async function checkUpdate() {
    setChecking(true);
    setAvailableUpdate(null);
    setUpdateError(null);

    try {
      setAvailableUpdate(await checkForUpdate(currentVersion));
    } catch {
      setUpdateError('No se pudo comprobar. Revisa tu conexión.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + NAV_BAR_HEIGHT + 64 },
        ]}
      >
        <Text style={styles.title}>Ajustes</Text>

        <Section title="Apariencia">
          {(['system', 'light', 'dark'] as const).map((theme, index) => (
            <ActionRow
              key={theme}
              label={['Sistema', 'Claro', 'Oscuro'][index]}
              action={settings.theme === theme ? '✓' : ''}
              onPress={() => update({ theme })}
            />
          ))}
        </Section>
        <Section title="Mapa">
          <SwitchRow
            label="Mostrar lugares"
            value={settings.showPlaces}
            onChange={(showPlaces) => update({ showPlaces })}
          />
          <InfoRow label="Lugares" value={String(pack.places.length)} />
          <InfoRow label="Mapa local" value={pack.version ?? 'Sin instalar'} />
          <ActionRow
            label={pack.status}
            action={pack.busy ? '' : 'Actualizar'}
            onPress={pack.refresh}
            disabled={pack.busy}
          />
          <LinkRow
            label="Fuentes del mapa"
            detail="© OpenStreetMap · Protomaps · OpenFreeMap"
            onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')}
          />
          <LinkRow
            label="Lugares"
            detail="Overture Maps · CDLA Permissive 2.0 · OSM (ODbL)"
            onPress={() => void Linking.openURL('https://docs.overturemaps.org/attribution/')}
          />
          <SwitchRow
            label="Mostrar recorrido"
            value={settings.showRoute}
            onChange={(showRoute) => update({ showRoute })}
          />
        </Section>

        <Section title="Conductor">
          <LinkRow
            label="Mi bus y paraderos"
            detail="Card del bus, recorrido y flota en vivo"
            onPress={() => router.push('/conductor')}
          />
        </Section>

        <Section title="Actualización">
          <InfoRow label="Versión instalada" value={currentVersion} />
          <ActionRow
            label={checking ? 'Comprobando…' : 'Buscar actualización'}
            action="Comprobar"
            onPress={() => void checkUpdate()}
            disabled={checking}
          />
          {availableUpdate?.available && (
            <ActionRow
              label={`Versión ${availableUpdate.latest} disponible`}
              action="Descargar"
              onPress={() => availableUpdate.url && void Linking.openURL(availableUpdate.url)}
            />
          )}
          {availableUpdate && !availableUpdate.available && (
            <InfoRow label="Estado" value="Estás al día" />
          )}
          {updateError && <InfoRow label="Error" value={updateError} />}
        </Section>

        <Section title="Historial de cambios">
          <ActionRow
            label={'Versión ' + currentVersion}
            action={history ? 'Ocultar' : 'Ver cambios'}
            onPress={() => setHistory(!history)}
          />
          {history && (
            <Text style={[styles.label, { padding: 18, lineHeight: 24 }]}>
              {
                '• Mapa de Tacna y lugares sin conexión.\n• Filtros y detalle según el zoom.\n• Tema claro, oscuro o del sistema.\n• Una frase por búsqueda de voz y opciones de destino.\n• Recientes de rutas y lugares.\n• Nueva pantalla de inicio.\n\n1.0.0\n• Recorridos, paraderos y planificación de viajes.'
              }
            </Text>
          )}
        </Section>
        <Section title="Acerca de">
          <InfoRow label="Aplicación" value={Constants.expoConfig?.name ?? 'Tacna Móvil'} />
          <InfoRow label="Versión" value={Constants.expoConfig?.version ?? '-'} />
          <InfoRow label="Buses" value={dataSource === 'live' ? 'En vivo (panel)' : 'Simulados'} />
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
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
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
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

function LinkRow({
  label,
  detail,
  onPress,
}: {
  label: string;
  detail: string;
  onPress: () => void;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.linkText}>
        <Text style={styles.linkLabel}>{label}</Text>
        <Text style={styles.linkDetail}>{detail}</Text>
      </View>
      <Text style={styles.linkAction}>Abrir</Text>
    </Pressable>
  );
}

function ActionRow({
  label,
  action,
  onPress,
  disabled = false,
}: {
  label: string;
  action: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Text style={styles.linkLabel}>{label}</Text>
      <Text style={[styles.linkAction, disabled && styles.actionDisabled]}>{action}</Text>
    </Pressable>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    screen: {
      ...StyleSheet.absoluteFill,
      backgroundColor: dark ? '#000000' : '#F3F0EA',
    },
    content: {
      paddingHorizontal: 22,
      gap: 24,
    },
    title: {
      fontSize: 34,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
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
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    card: {
      borderRadius: 22,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
      paddingHorizontal: 16,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(0, 0, 0, 0.12)',
    },
    row: {
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    rowPressed: {
      opacity: 0.6,
    },
    linkText: {
      flex: 1,
      gap: 2,
    },
    linkLabel: {
      fontSize: 16,
      color: dark ? '#F5F5F7' : '#010101',
    },
    linkDetail: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    actionDisabled: {
      opacity: 0.4,
    },
    linkAction: {
      fontSize: 14,
      fontWeight: '600',
      color: dark ? '#64ACFF' : ACCENT,
    },
    label: {
      flex: 1,
      fontSize: 16,
      color: dark ? '#F5F5F7' : '#010101',
    },
    value: {
      fontSize: 16,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
