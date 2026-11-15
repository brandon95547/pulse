// Everything the server reads from the environment (or .env), in one place.

const int = (value, fallback) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

export const config = Object.freeze({
  dev: process.env.NODE_ENV !== 'production',
  host: process.env.HOST || '127.0.0.1',
  port: int(process.env.PORT, 5175),
  /** Optional Euler Stream key: raises the signing service's free rate limit. */
  eulerApiKey: process.env.EULER_API_KEY || undefined,
  /** How long TikTok gets to answer each request while connecting. */
  connectTimeoutMs: int(process.env.CONNECT_TIMEOUT_MS, 15000),
});
