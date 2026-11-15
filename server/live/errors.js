// Turns the connector's errors into one plain sentence for the page.
// The full error goes to the server log.
import {
  ConnectTimeoutError,
  InvalidUniqueIdError,
  PremiumFeatureError,
  SignatureRateLimitError,
  UserOfflineError,
} from 'tiktok-live-connector';

const SENTENCES = [
  [UserOfflineError, (u) => `@${u} isn’t LIVE right now. Start your LIVE, then press Start again.`],
  [InvalidUniqueIdError, () => 'That doesn’t look like a TikTok username.'],
  [
    SignatureRateLimitError,
    () => 'The connection service is busy (its free limit was reached). Wait a minute and try again.',
  ],
  [ConnectTimeoutError, () => 'TikTok took too long to answer. Try again.'],
  [PremiumFeatureError, () => 'The connection service refused this request. Try again later.'],
];

export function explain(error, username) {
  const match = SENTENCES.find(([type]) => error instanceof type);
  return match ? match[1](username) : `Couldn’t connect to @${username}’s LIVE. Try again in a moment.`;
}
