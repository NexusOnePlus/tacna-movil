const RELEASE_API = 'https://api.github.com/repos/NexusOnePlus/tacna-movil/releases/latest';
const APK_NAME = 'tacna-movil.apk';

export type UpdateInfo = {
  readonly current: string;
  readonly latest: string | null;
  readonly available: boolean;
  readonly url: string | null;
};

/** Consulta el último release de GitHub y compara con la versión instalada. */
export async function checkForUpdate(current: string): Promise<UpdateInfo> {
  const response = await fetch(RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (!response.ok) {
    throw new Error(`GitHub respondió ${response.status}.`);
  }

  const release = (await response.json()) as {
    tag_name?: string;
    html_url?: string;
    assets?: { name: string; browser_download_url: string }[];
  };

  const latest = (release.tag_name ?? '').replace(/^v/i, '') || null;
  const url =
    release.assets?.find((asset) => asset.name === APK_NAME)?.browser_download_url ??
    release.html_url ??
    null;

  return {
    current,
    latest,
    available: latest ? isNewer(latest, current) : false,
    url,
  };
}

export function isNewer(latest: string, current: string): boolean {
  const next = parse(latest);
  const installed = parse(current);
  const length = Math.max(next.length, installed.length);

  for (let index = 0; index < length; index += 1) {
    const a = next[index] ?? 0;
    const b = installed[index] ?? 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

function parse(version: string): number[] {
  return version
    .replace(/^v/i, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}
