// The Skylanex account calls. They live at the site's root, not under /pulse/.

export const LOGIN_URL = '/login/?next=/pulse/';

/** The reply's body; a failed call throws with the server's sentence. */
export async function call(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (res.status === 401) window.location.assign(LOGIN_URL);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Something went wrong. Try again in a moment.'), {
      code: data.code,
    });
  }
  return data;
}
