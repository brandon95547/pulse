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

// TikTok's answer for a name nobody has. The connector tries several sources, and
// keeps what each one said in the config of the error it throws.
function isUnknownUser(error) {
  return Boolean(error?.config?.requestErrs?.some((e) => e?.message?.includes('user_not_found')));
}

export function explain(error, username) {
  if (isUnknownUser(error)) {
    return `No TikTok account is named @${username}. Check the spelling, then press Start again.`;
  }
  const match = SENTENCES.find(([type]) => error instanceof type);
  return match ? match[1](username) : `Couldn’t connect to @${username}’s LIVE. Try again in a moment.`;
}
