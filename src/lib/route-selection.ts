import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'route-selection';

/** Valor guardado cuando el usuario quita la ruta y no quiere que se elija otra. */
export const NO_ROUTE = 'none';

/** `null` = sin preferencia guardada; hay que elegir la primera ruta. */
export async function readRouteSelection(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function writeRouteSelection(routeId: string | null): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, routeId ?? NO_ROUTE);
  } catch {
    // Sin almacenamiento la elección dura la sesión.
  }
}
