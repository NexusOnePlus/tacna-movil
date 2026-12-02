import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';

/**
 * Cliente de Supabase de la app móvil.
 *
 * Comparte proyecto con el dashboard web (`../tacna-movil-web`), así que las
 * mismas credenciales públicas sirven aquí. Las variables llevan el prefijo
 * `EXPO_PUBLIC_` porque Expo solo inyecta al bundle las que empiezan así.
 *
 * `persistSession` está en `false` porque esta pantalla solo lee datos públicos
 * (`routes`, `buses` y el canal `buses-live`). Cuando se agregue el login de
 * pasajero habrá que instalar un almacenamiento (`@react-native-async-storage/async-storage`)
 * y activarlo; guardar la sesión en memoria se perdería al cerrar la app.
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[supabase] Faltan EXPO_PUBLIC_SUPABASE_URL y/o EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'La app sigue funcionando con el bus simulado.'
  );
}

export const supabase = createClient(
  supabaseUrl ?? 'http://127.0.0.1:54321',
  supabaseAnonKey ?? 'anon-key-placeholder',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    realtime: {
      // El dashboard publica cada 3 s; 5 eventos/s da margen de sobra.
      params: { eventsPerSecond: 5 },
    },
  }
);
