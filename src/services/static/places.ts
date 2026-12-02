import type { Place } from '@/domain/place';

/**
 * Lugares de referencia de Tacna para el buscador origen → destino.
 *
 * Son coordenadas de referencia (centro de cada lugar), no direcciones exactas:
 * el dataset definitivo vivirá en una tabla `places` del panel. Mientras tanto
 * esta lista permite planificar sin backend.
 */
export const TACNA_PLACES: readonly Place[] = [
  {
    id: 'plaza-armas',
    name: 'Plaza de Armas de Tacna',
    category: 'plaza',
    address: 'Centro histórico',
    location: [-70.2505, -18.0142],
  },
  {
    id: 'paseo-civico',
    name: 'Paseo Cívico',
    category: 'plaza',
    address: 'Centro histórico',
    location: [-70.251, -18.0136],
  },
  {
    id: 'catedral',
    name: 'Catedral de Tacna',
    category: 'servicio',
    address: 'Frente a la Plaza de Armas',
    location: [-70.2509, -18.0139],
  },
  {
    id: 'estacion-ferrocarril',
    name: 'Estación de Ferrocarril Tacna–Arica',
    category: 'servicio',
    address: 'Av. 2 de Mayo',
    location: [-70.2528, -18.0124],
  },
  {
    id: 'mercado-central',
    name: 'Mercado Central de Tacna',
    category: 'mercado',
    address: 'Centro histórico',
    location: [-70.2487, -18.0129],
  },
  {
    id: 'mercado-grau',
    name: 'Mercado Grau',
    category: 'mercado',
    address: 'Cercado de Tacna',
    location: [-70.2459, -18.014],
  },
  {
    id: 'terminal-terrestre',
    name: 'Terminal Terrestre de Tacna',
    category: 'terminal',
    address: 'Av. Gregorio Albarracín',
    location: [-70.2569, -18.0232],
  },
  {
    id: 'hospital-unanue',
    name: 'Hospital Hipólito Unanue',
    category: 'salud',
    address: 'Av. Bolognesi',
    location: [-70.2451, -18.0158],
  },
  {
    id: 'hospital-rebagliati',
    name: 'Hospital Edgardo Rebagliati',
    category: 'salud',
    address: 'Av. Bolognesi',
    location: [-70.2477, -18.0068],
  },
  {
    id: 'unjbg',
    name: 'Universidad Nacional Jorge Basadre',
    category: 'educacion',
    address: 'Av. Miraflores',
    location: [-70.2434, -18.0064],
  },
  {
    id: 'upt',
    name: 'Universidad Privada de Tacna',
    category: 'educacion',
    address: 'Av. Bolognesi',
    location: [-70.2412, -18.0107],
  },
  {
    id: 'aeropuerto',
    name: 'Aeropuerto Carlos Ciriani',
    category: 'terminal',
    address: 'Carretera Tacna–Arica',
    location: [-70.2758, -18.0533],
  },
  {
    id: 'parque-locomotora',
    name: 'Parque de la Locomotora',
    category: 'ocio',
    address: 'Av. 2 de Mayo',
    location: [-70.2466, -18.0165],
  },
  {
    id: 'teatro-municipal',
    name: 'Teatro Municipal de Tacna',
    category: 'ocio',
    address: 'Centro histórico',
    location: [-70.2504, -18.0133],
  },
  {
    id: 'estadio-basadre',
    name: 'Estadio Jorge Basadre',
    category: 'ocio',
    address: 'Av. Miraflores',
    location: [-70.2452, -18.0071],
  },
  {
    id: 'zona-franca',
    name: 'Zona Franca de Tacna',
    category: 'servicio',
    address: 'Carretera a Arica',
    location: [-70.2586, -18.0385],
  },
  {
    id: 'municipalidad',
    name: 'Municipalidad Provincial de Tacna',
    category: 'servicio',
    address: 'Frente a la Plaza de Armas',
    location: [-70.2517, -18.0145],
  },
  {
    id: 'plaza-zela',
    name: 'Plaza Zela',
    category: 'plaza',
    address: 'Cercado de Tacna',
    location: [-70.2483, -18.0162],
  },
  {
    id: 'banco-nacion',
    name: 'Banco de la Nación',
    category: 'banco',
    address: 'Centro histórico',
    location: [-70.2497, -18.0148],
  },
  {
    id: 'terminal-flores',
    name: 'Terminal de Buses Tacna',
    category: 'terminal',
    address: 'Av. Gregorio Albarracín',
    location: [-70.254, -18.0196],
  },
];
