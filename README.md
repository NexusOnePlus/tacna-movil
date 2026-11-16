# Tacna Móvil

App móvil (Expo + React Native + MapLibre) para seguir buses en tiempo real en Tacna.

## Comandos

El proyecto usa **bun**.

```bash
bun install
bunx expo start            # servidor de desarrollo
bunx expo run:android      # build de desarrollo (MapLibre necesita código nativo, no corre en Expo Go)
bunx tsc --noEmit          # typecheck
bunx expo lint             # lint
```

### EAS

```bash
bunx eas-cli login
bunx eas-cli init                                # vincula el proyecto a tu cuenta de Expo
bunx eas-cli build --profile development --platform android
bunx eas-cli build --profile preview --platform android   # APK para probar
```

Las claves de Supabase irán como variables de entorno de EAS (`EXPO_PUBLIC_SUPABASE_URL`,
`EXPO_PUBLIC_SUPABASE_KEY`) con `bunx eas-cli env:create`.

## Arquitectura

```
src/
  app/        Rutas de Expo Router. Solo montan pantallas; sin lógica.
  features/   Pantallas y hooks por funcionalidad (map, routes, stops, settings, transit).
  domain/     Modelo del negocio (rutas, paradas, buses) y su geometría. Código puro.
  services/   Acceso a datos: puertos (types.ts) y adaptadores (static, simulated).
  components/ UI compartida (barra flotante, buscador, iconos, tema).
  lib/        Utilidades geográficas genéricas.
```

Las dependencias van en un solo sentido: `app → features → services → domain → lib`.
`domain` no importa React ni ningún backend.

### Datos: puertos y adaptadores

La app solo conoce dos interfaces (`src/services/types.ts`):

- `RouteRepository`: rutas, paradas y trazos.
- `BusPositionSource`: posiciones de los buses en vivo.

Hoy se cumplen con datos en memoria y una simulación (`src/services/create-services.ts`).
Para conectar un backend real se escriben dos adaptadores nuevos (por ejemplo
`src/services/supabase/`) y se devuelven desde `createServices()`. Ninguna pantalla cambia.

### Del GPS a la pantalla

```
BusPositionSource ──▶ trackBus() ──▶ useLiveBuses() ──▶ mapa
 (posición cruda)    (ajuste a la     (estado y         (marcadores,
                      calle, próxima   descarte de       popup)
                      parada)          buses sin señal)
```

La simulación y el GPS real emiten el mismo `VehiclePosition`, así que pasan por el mismo camino.
El modelo sigue la forma de GTFS (`routes`, `stops`, `shapes`, `VehiclePosition`).
