export const storefrontSocialPlatforms = [
  { id: 'instagram', label: 'Instagram', profileBase: 'https://www.instagram.com/' },
  { id: 'facebook', label: 'Facebook', profileBase: 'https://www.facebook.com/' },
  { id: 'tiktok', label: 'TikTok', profileBase: 'https://www.tiktok.com/@' },
  { id: 'youtube', label: 'YouTube', profileBase: 'https://www.youtube.com/@' },
  { id: 'x', label: 'X', profileBase: 'https://x.com/' },
] as const;

export type StorefrontSocialPlatform = typeof storefrontSocialPlatforms[number]['id'];
export type StorefrontSocialLinks = Record<StorefrontSocialPlatform, string>;

export const defaultStorefrontSocialLinks: StorefrontSocialLinks = {
  instagram: '',
  facebook: '',
  tiktok: '',
  youtube: '',
  x: '',
};

export function normalizeStorefrontSocialLink(platform: StorefrontSocialPlatform, value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500) return null;
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (/^https?:/i.test(trimmed)) {
    if (!/^https:\/\//i.test(trimmed)) return null;
    try {
      const url = new URL(trimmed);
      return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password ? trimmed : null;
    } catch {
      return null;
    }
  }

  const username = trimmed.replace(/^@/, '');
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(username)) return null;
  const profile = storefrontSocialPlatforms.find(({ id }) => id === platform);
  if (!profile) return null;
  return `${profile.profileBase}${encodeURIComponent(username)}`;
}

export function mergeStorefrontSocialLinks(value: unknown): StorefrontSocialLinks {
  const input = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return Object.fromEntries(storefrontSocialPlatforms.map(({ id }) => [
    id,
    normalizeStorefrontSocialLink(id, input[id]) || '',
  ])) as StorefrontSocialLinks;
}
