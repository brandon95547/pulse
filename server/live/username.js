// TikTok usernames: 2–24 letters, numbers, periods and underscores.
const USERNAME = /^[A-Za-z0-9._]{2,24}$/;

/**
 * What the person typed → a bare username, or '' if it isn't one.
 * Accepts "name", "@name" and a pasted profile or LIVE link.
 */
export function normalizeUsername(input) {
  if (typeof input !== 'string') return '';
  let value = input.trim();
  const fromLink = /tiktok\.com\/@([^/?#\s]+)/i.exec(value);
  if (fromLink) value = fromLink[1];
  value = value.replace(/^@/, '');
  return USERNAME.test(value) ? value : '';
}
