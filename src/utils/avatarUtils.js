const AVATAR_GRADIENTS = [
  ['#4f46e5', '#7c3aed'],
  ['#0f766e', '#0ea5e9'],
  ['#b45309', '#d97706'],
  ['#be123c', '#e11d48'],
  ['#1d4ed8', '#3b82f6'],
  ['#334155', '#64748b']
];

const getInitials = (fullName = '', username = '') => {
  const source = String(fullName || username || 'K').trim();
  if (!source) return 'K';

  const parts = source
    .replace(/^@+/, '')
    .split(/[\s._-]+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('tr-TR');
  }
  return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
};

const pickGradient = (seedText = '') => {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
};

/**
 * Generates a deterministic, personal SVG initials avatar data URI.
 * Never assigns another person's stock photo to a user account.
 */
export const generateInitialsAvatar = (fullName = '', username = '') => {
  const initials = getInitials(fullName, username);
  const seed = `${String(fullName || '').trim().toLowerCase()}|${String(username || '').trim().toLowerCase()}`;
  const [startColor, endColor] = pickGradient(seed || initials);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${initials.replace(/[<>&"']/g, '')}"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${startColor}"/><stop offset="100%" stop-color="${endColor}"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${initials.length > 1 ? 46 : 54}" font-weight="700" letter-spacing="1">${initials.replace(/[<>&"']/g, '')}</text></svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/**
 * Returns the user's own valid avatar URL or a deterministic initials avatar.
 */
export const getUserAvatar = (user) => {
  const raw = typeof user?.avatar === 'string' ? user.avatar.trim() : '';
  if (
    raw &&
    (raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('data:image/') ||
      raw.startsWith('./'))
  ) {
    return raw;
  }
  return generateInitialsAvatar(user?.fullName || user?.firstName || '', user?.username || '');
};
