import { useCallback, useEffect, useState } from 'react';

// Loads data now and every 30 seconds while the tab is visible (approved refresh rule).
export function usePolling(load, intervalMs = 30000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const refresh = useCallback(() => load().then(result => { setData(result); setError(''); }).catch(err => setError(err.message)), [load]);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, intervalMs);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [refresh, intervalMs]);

  return { data, error, refresh };
}
