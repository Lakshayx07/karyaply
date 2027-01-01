import { useEffect, useMemo, useState } from 'react';
import { LIVE_JOBS_REFRESH_MS, loadLiveJobs, rankJobsForSkills, type LiveJobsResult } from '../data/jobsCatalog';

export function useLiveJobs(enabled: boolean, skills: string[]) {
  const [result, setResult] = useState<LiveJobsResult>();
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    function refresh(force = false) {
      setRefreshing(true);
      loadLiveJobs(force).then(
        (feed) => {
          if (!active) return;
          setResult(feed);
          setError(false);
          setRefreshing(false);
        },
        () => {
          if (!active) return;
          setResult(undefined);
          setError(true);
          setRefreshing(false);
        },
      );
    }

    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') refresh();
    }

    refresh(request > 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh(true);
    }, LIVE_JOBS_REFRESH_MS);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [enabled, request]);

  const jobs = useMemo(() => result ? rankJobsForSkills(result.jobs, skills) : [], [result, skills]);

  function retry() {
    setError(false);
    setRequest((previous) => previous + 1);
  }

  return {
    jobs,
    error,
    retry,
    loading: enabled && !result && !error,
    refreshing,
    checkedAt: result?.checkedAt,
    unavailableBoards: result?.unavailableBoards ?? 0,
  };
}
