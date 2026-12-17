import type { Place } from '@/domain/place';
import { normalizeText } from '@/lib/text';

const STOPWORDS = new Set([
  'para',
  'llevame',
  'llevar',
  'quiero',
  'ir',
  'voy',
  'hacia',
  'hasta',
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'de',
  'del',
  'en',
  'al',
  'por',
  'favor',
  'donde',
  'queda',
  'esta',
  'cerca',
  'mi',
  'me',
  'puedes',
  'puede',
  'como',
  'llegar',
]);

/** Coincidencia simple entre lo dictado y los lugares de Tacna. */
export function matchPlaces(
  transcript: string,
  places: readonly Place[],
  limit = 3
): readonly Place[] {
  const needle = normalizeText(transcript);
  if (needle.length < 2) return [];

  const tokens = [
    ...new Set(
      needle.split(/[^a-z0-9]+/).filter((token) => token.length > 2 && !STOPWORDS.has(token))
    ),
  ];
  if (!tokens.length) return [];
  const target = tokens.join(' ');
  const scored = places
    .map((place) => {
      const words = normalizeText(place.name)
        .split(/[^a-z0-9]+/)
        .filter((word) => word && !STOPWORDS.has(word));
      const title = words.join(' ');
      const hits = tokens.filter((token) => words.includes(token)).length;
      if (hits < Math.ceil(tokens.length * 0.75)) return { place, score: 0 };
      const score =
        hits * 10 +
        (title === target
          ? 100
          : title.startsWith(target + ' ')
            ? 40
            : title.includes(target)
              ? 20
              : 0) +
        hits / words.length -
        (place.minZoom ?? 17) * 0.01;
      return { place, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  return scored.filter(({ place }) => {
    const key = normalizeText(place.name)
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/ (de )?tacna$/, '')
      .trim();
    // Repeticiones de OSM y Overture. Se conservan sucursales con distinta dirección.
    const id = key + '|' + normalizeText(place.address);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, limit).map(({ place }) => place);
}
