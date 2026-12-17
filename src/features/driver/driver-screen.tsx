import { useDark } from '@/features/settings/settings-provider';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowLeftIcon } from '@/components/icons/arrow-left-icon';
import { estimateEtaMinutes, type TrackedBus } from '@/domain/bus-tracker';
import {
  BUS_TYPE_LABEL,
  DIRECTION_LABEL,
  FLEET_STATUS_LABEL,
  type Direction,
  type FleetBus,
} from '@/domain/fleet';
import { distanceAlongRoute } from '@/domain/route-geometry';
import type { BusRoute, RouteStop } from '@/domain/transit';
import { useLiveBuses } from '@/features/transit/use-live-buses';
import { useRoute } from '@/features/transit/use-route';
import { useRoutes } from '@/features/transit/use-routes';
import { readableInk } from '@/lib/color';
import { useServices } from '@/services/services-provider';
import { buildDemoFleet } from '@/services/static/fleet-repository';

const ACCENT = '#1B63D6';
const ARRIVING_METERS = 40;

/**
 * Flujo del conductor: bus asignado, sus paraderos y la flota en vivo de su
 * sentido. El bus se elige en el dispositivo porque la app aún no tiene login;
 * cuando exista, este es el punto donde se resuelve `buses.driver_id`.
 */
export function DriverScreen() {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fleet: repository, dataSource } = useServices();
  const { routes } = useRoutes();

  const [fleet, setFleet] = useState<readonly FleetBus[]>([]);
  const [loading, setLoading] = useState(true);
  const [fleetError, setFleetError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;

    repository
      .listFleet()
      .then((buses) => {
        if (cancelled) return;
        setFleet(buses);
        setFleetError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setFleet([]);
        setFleetError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repository]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  const isDemo = !loading && fleet.length === 0;
  const buses = useMemo(() => (fleet.length > 0 ? fleet : buildDemoFleet(routes)), [fleet, routes]);

  const selected = useMemo(
    () => buses.find((bus) => bus.id === selectedId) ?? buses[0] ?? null,
    [buses, selectedId]
  );

  const busRoute = useMemo(() => {
    if (!selected?.routeId) return null;
    return (
      routes.find(
        (route) => route.externalId === selected.routeId || route.id === selected.routeId
      ) ?? null
    );
  }, [routes, selected]);

  const { route, geometry } = useRoute(busRoute?.id ?? null);
  const live = useLiveBuses(route, geometry);

  const assigned = useMemo(
    () => resolveAssignedPosition(selected, live, isDemo),
    [selected, live, isDemo]
  );

  const direction: Direction = selected?.direction ?? 'ida';
  const liveFleet = useMemo(() => {
    const matching = live.filter((bus) => !bus.direction || bus.direction === direction);
    return [...matching].sort(
      (a, b) => Number(b === assigned) - Number(a === assigned) || a.busId.localeCompare(b.busId)
    );
  }, [live, direction, assigned]);

  const stops = route?.stops ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 },
        ]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={8}
            onPress={() => router.back()}
            style={styles.back}
          >
            <ArrowLeftIcon />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>Modo conductor</Text>
            <Text style={styles.title}>Mi bus</Text>
          </View>
        </View>

        {fleetError && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              No se pudo leer la flota ({fleetError}). Se muestra la flota de demostración.
            </Text>
          </View>
        )}

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={ACCENT} />
            <Text style={styles.loadingText}>Cargando flota.</Text>
          </View>
        ) : buses.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No hay buses en la flota.</Text>
            <Text style={styles.emptyText}>Registra uno en el panel para verlo aquí.</Text>
          </View>
        ) : (
          <>
            {buses.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chips}
              >
                {buses.map((bus) => (
                  <Pressable
                    key={bus.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: bus.id === selected?.id }}
                    onPress={() => setSelectedId(bus.id)}
                    style={[styles.chip, bus.id === selected?.id && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, bus.id === selected?.id && styles.chipTextActive]}
                    >
                      {bus.plate}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {selected && (
              <BusCard bus={selected} route={route} position={assigned} now={now} demo={isDemo} />
            )}

            <Section
              title="Paraderos"
              detail={route ? `${stops.length} en el recorrido` : 'Sin ruta asignada'}
            >
              <View style={styles.card}>
                {stops.length === 0 ? (
                  <Text style={styles.cardEmpty}>
                    {route
                      ? 'La ruta no tiene paraderos cargados.'
                      : 'Asigna una ruta al bus desde el panel.'}
                  </Text>
                ) : (
                  stops.map((stop, index) => (
                    <StopRow
                      key={stop.id}
                      stop={stop}
                      first={index === 0}
                      last={index === stops.length - 1}
                      color={route?.color ?? ACCENT}
                      distance={
                        geometry && assigned
                          ? distanceAlongRoute(geometry, assigned.routeDistance, stop.shapeDistance)
                          : null
                      }
                    />
                  ))
                )}
              </View>
            </Section>

            <Section
              title="Flota en vivo"
              detail={`${liveFleet.length} ${liveFleet.length === 1 ? 'bus' : 'buses'} · ${DIRECTION_LABEL[direction].toLowerCase()}`}
            >
              <View style={styles.card}>
                {liveFleet.length === 0 ? (
                  <Text style={styles.cardEmpty}>
                    Ningún bus de esta ruta está reportando. La señal aparece cuando el conductor
                    inicia el rastreo.
                  </Text>
                ) : (
                  liveFleet.map((bus) => (
                    <FleetRow key={bus.busId} bus={bus} mine={bus === assigned} now={now} />
                  ))
                )}
              </View>
            </Section>

            <Text style={styles.footnote}>
              {dataSource === 'live'
                ? 'Posiciones por Supabase Realtime; la flota sale de public_buses.'
                : 'Datos simulados: sin credenciales la app usa el bus de demostración.'}
              {isDemo
                ? ' El bus se elige en este dispositivo hasta que exista login de conductor.'
                : ''}
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function resolveAssignedPosition(
  bus: FleetBus | null,
  live: readonly TrackedBus[],
  demo: boolean
): TrackedBus | undefined {
  if (!bus) return undefined;

  const plate = normalizePlate(bus.plate);
  const byPlate = live.find(
    (position) => position.plate && normalizePlate(position.plate) === plate
  );
  if (byPlate) return byPlate;

  const byId = live.find((position) => position.busId === bus.id);
  if (byId) return byId;

  // En demostración el bus simulado no trae placa: se asume el primero de la ruta.
  return demo ? live[0] : undefined;
}

function normalizePlate(value: string): string {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

type BusCardProps = {
  bus: FleetBus;
  route: BusRoute | null;
  position: TrackedBus | undefined;
  now: number;
  demo: boolean;
};

function BusCard({ bus, route, position, now, demo }: BusCardProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const color = route?.color ?? ACCENT;
  const nextStop = position?.nextStop;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={[styles.badgeText, { color: readableInk(color) }]}>
            {route?.shortName ?? '--'}
          </Text>
        </View>
        <View style={styles.cardHeading}>
          <Text style={styles.plate}>{bus.plate}</Text>
          <Text style={styles.routeName} numberOfLines={1}>
            {route ? route.longName : 'Sin ruta asignada'}
          </Text>
        </View>
      </View>

      <View style={styles.tags}>
        <Tag label={bus.busType ? BUS_TYPE_LABEL[bus.busType] : 'Tipo sin definir'} />
        <Tag label={`Sentido ${DIRECTION_LABEL[bus.direction].toLowerCase()}`} />
        {demo && <Tag label="Demostración" tone="warn" />}
        {position ? <Tag label="En vivo" tone="live" /> : <Tag label="Sin señal" />}
      </View>

      <View style={styles.metrics}>
        <Metric label="Capacidad" value={`${bus.capacity}`} />
        <Metric label="Estado" value={FLEET_STATUS_LABEL[bus.status]} />
        <Metric
          label="Señal"
          value={position ? `hace ${formatAge(now - position.receivedAt)}` : '-'}
        />
      </View>

      <View style={styles.divider} />

      <View style={styles.metrics}>
        <Metric
          label="Velocidad"
          value={position ? `${Math.round(position.speedKmh)} km/h` : '-'}
        />
        <Metric
          label="Próxima parada"
          value={
            nextStop
              ? nextStop.distance <= ARRIVING_METERS
                ? 'Llegando'
                : `${estimateEtaMinutes(nextStop.distance)} min`
              : '-'
          }
        />
        <Metric
          label="Recorrido"
          value={position ? `${Math.round(position.routeDistance / 1000)} km` : '-'}
        />
      </View>
    </View>
  );
}

function Tag({ label, tone = 'default' }: { label: string; tone?: 'default' | 'live' | 'warn' }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View
      style={[styles.tag, tone === 'live' && styles.tagLive, tone === 'warn' && styles.tagWarn]}
    >
      <Text
        style={[
          styles.tagText,
          tone === 'live' && styles.tagTextLive,
          tone === 'warn' && styles.tagTextWarn,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function Section({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionDetail}>{detail}</Text>
      </View>
      {children}
    </View>
  );
}

type StopRowProps = {
  stop: RouteStop;
  first: boolean;
  last: boolean;
  color: string;
  distance: number | null;
};

function StopRow({ stop, first, last, color, distance }: StopRowProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.row}>
      <View style={styles.timeline}>
        {!first && <View style={[styles.line, styles.lineTop]} />}
        {!last && <View style={[styles.line, styles.lineBottom]} />}
        <View style={[styles.dot, { borderColor: color }]} />
      </View>
      <Text style={styles.rowName} numberOfLines={1}>
        {stop.name}
      </Text>
      <Text style={styles.rowMeta}>
        {distance === null
          ? '-'
          : distance <= ARRIVING_METERS
            ? 'Llegando'
            : `${estimateEtaMinutes(distance)} min`}
      </Text>
    </View>
  );
}

type FleetRowProps = {
  bus: TrackedBus;
  mine: boolean;
  now: number;
};

function FleetRow({ bus, mine, now }: FleetRowProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.row}>
      <View style={[styles.fleetDot, mine && styles.fleetDotMine]} />
      <View style={styles.fleetText}>
        <Text style={styles.fleetPlate}>
          {bus.plate ?? bus.busId}
          {mine ? '  · tu bus' : ''}
        </Text>
        <Text style={styles.fleetMeta} numberOfLines={1}>
          {[
            bus.busType ? BUS_TYPE_LABEL[bus.busType] : null,
            bus.direction ? DIRECTION_LABEL[bus.direction] : null,
            `${Math.round(bus.speedKmh)} km/h`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <Text style={styles.rowMeta}>hace {formatAge(now - bus.receivedAt)}</Text>
    </View>
  );
}

function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: dark ? '#000000' : '#F3F0EA',
    },
    content: {
      paddingHorizontal: 20,
      gap: 18,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 4,
    },
    back: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    headerText: {
      flex: 1,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    title: {
      fontSize: 32,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    notice: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: 'rgba(214, 128, 30, 0.12)',
    },
    noticeText: {
      fontSize: 13,
      lineHeight: 18,
      color: dark ? '#FFC46B' : '#8A4B00',
    },
    loading: {
      paddingVertical: 40,
      alignItems: 'center',
      gap: 10,
    },
    loadingText: {
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    empty: {
      paddingVertical: 40,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    emptyText: {
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    chips: {
      gap: 8,
      paddingVertical: 2,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 14,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    chipActive: {
      backgroundColor: dark ? '#1265D6' : '#010101',
    },
    chipText: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    chipTextActive: {
      color: '#FFFFFF',
    },
    card: {
      borderRadius: 22,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
      paddingHorizontal: 16,
      paddingVertical: 4,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 14,
      paddingBottom: 8,
    },
    badge: {
      minWidth: 44,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      alignItems: 'center',
    },
    badgeText: {
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    cardHeading: {
      flex: 1,
      gap: 2,
    },
    plate: {
      fontSize: 24,
      fontWeight: '700',
      letterSpacing: 0.4,
      color: dark ? '#F5F5F7' : '#010101',
    },
    routeName: {
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.55)',
    },
    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      paddingBottom: 12,
    },
    tag: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)',
    },
    tagText: {
      fontSize: 12,
      fontWeight: '600',
      color: dark ? 'rgba(255, 255, 255, 0.87)' : 'rgba(0, 0, 0, 0.6)',
    },
    tagLive: {
      backgroundColor: 'rgba(34, 160, 107, 0.14)',
    },
    tagTextLive: {
      color: '#1B7A51',
    },
    tagWarn: {
      backgroundColor: 'rgba(214, 128, 30, 0.14)',
    },
    tagTextWarn: {
      color: dark ? '#FFC46B' : '#8A4B00',
    },
    metrics: {
      flexDirection: 'row',
      gap: 8,
      paddingBottom: 12,
    },
    metric: {
      flex: 1,
      gap: 2,
    },
    metricLabel: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    metricValue: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(0, 0, 0, 0.12)',
      marginBottom: 12,
    },
    section: {
      gap: 8,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    sectionDetail: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    cardEmpty: {
      paddingVertical: 18,
      fontSize: 14,
      lineHeight: 20,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    row: {
      minHeight: 50,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    timeline: {
      width: 20,
      height: 50,
      alignItems: 'center',
      justifyContent: 'center',
    },
    line: {
      position: 'absolute',
      width: 3,
      borderRadius: 2,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.14)',
    },
    lineTop: {
      top: 0,
      height: 25,
    },
    lineBottom: {
      bottom: 0,
      height: 25,
    },
    dot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 3,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    rowName: {
      flex: 1,
      fontSize: 15,
      color: dark ? '#F5F5F7' : '#010101',
    },
    rowMeta: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    fleetDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.29)' : 'rgba(0, 0, 0, 0.2)',
    },
    fleetDotMine: {
      backgroundColor: '#22A06B',
    },
    fleetText: {
      flex: 1,
      gap: 2,
    },
    fleetPlate: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    fleetMeta: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    footnote: {
      paddingHorizontal: 6,
      fontSize: 11,
      lineHeight: 16,
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
