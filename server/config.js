// Everything the server reads from the environment (or .env), in one place.

const hosted = process.env.PULSE_HOSTED === '1';

const int = (value, fallback) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

export const config = Object.freeze({
  dev: process.env.NODE_ENV !== 'production',
  /** Online for many people, behind skylanex.com's sign-in, not on one person's Mac. */
  hosted,
  /** How many LIVEs can be listened to at once: the signing service's free limit is 25. */
  maxLives: hosted ? int(process.env.MAX_LIVES, 25) : 1,
  /** Online, how long a LIVE stays connected after its page is closed. */
  idleMs: hosted ? int(process.env.IDLE_MS, 120000) : null,
  host: process.env.HOST || '127.0.0.1',
  port: int(process.env.PORT, 5176),
  /** Optional Euler Stream key: raises the signing service's free rate limit. */
  eulerApiKey: process.env.EULER_API_KEY || undefined,
  /** How long TikTok gets to answer each request while connecting. */
  connectTimeoutMs: int(process.env.CONNECT_TIMEOUT_MS, 15000),
});
