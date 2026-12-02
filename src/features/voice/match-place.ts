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

  const tokens = needle
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));

  const scored = places
    .map((place) => {
      const name = normalizeText(place.name);
      const haystack = normalizeText(`${place.name} ${place.address}`);
      let score = 0;

      if (needle.includes(name) || name.includes(needle)) score += 3;
      for (const token of tokens) {
        if (name.includes(token)) score += 2;
        else if (haystack.includes(token)) score += 1;
      }
      return { place, score };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.place);
}
