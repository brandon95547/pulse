// Who is signed in and which plan they have. On your Mac there is no account and
// everything is included.
import { useCallback, useEffect, useState } from 'react';
import { HOSTED } from '../../shared/env.js';
import { call } from './api.js';

export function useAccount() {
  const [state, setState] = useState({ loading: HOSTED, error: '', user: null, plan: null });

  const refresh = useCallback(async () => {
    try {
      const [{ user }, plan] = await Promise.all([call('/api/auth/me'), call('/api/pulse/membership')]);
      setState({ loading: false, error: '', user, plan });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: error.message }));
    }
  }, []);

  useEffect(() => {
    if (HOSTED) refresh();
  }, [refresh]);

  return { ...state, paid: !HOSTED || Boolean(state.plan?.paid), refresh };
}
