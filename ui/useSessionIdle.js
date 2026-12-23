import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from './api.js';
import { currentToken, idleTimeLeft, readSession, recordActivity, sessionExpiredEvent } from './session.js';

const activityEvents = ['pointerdown', 'keydown', 'input', 'wheel'];
const renewalIntervalMs = 30 * 1000;

export function useSessionIdle() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const token = currentToken();

  useEffect(() => {
    if (!token) return;
    let idleTimer, renewalTimer;
    let lastRenewal = 0;

    function returnToLogin() {
      if (pathname !== '/') navigate('/', { replace: true });
    }
    function checkIdle() {
      clearTimeout(idleTimer);
      if (readSession() === token) idleTimer = setTimeout(checkIdle, idleTimeLeft());
    }
    async function renew() {
      renewalTimer = undefined;
      if (readSession() !== token) return;
      lastRenewal = Date.now();
      try { await api('auth/activity', 'POST'); }
      catch { /* A 401 clears the session in api. A network error can be retried on the next activity. */ }
    }
    function activity(event) {
      if (!event.isTrusted || readSession() !== token) return;
      recordActivity();
      renewalTimer ??= setTimeout(renew, Math.max(0, lastRenewal + renewalIntervalMs - Date.now()));
    }

    window.addEventListener(sessionExpiredEvent, returnToLogin);
    window.addEventListener('pageshow', checkIdle);
    document.addEventListener('visibilitychange', checkIdle);
    for (const type of activityEvents) window.addEventListener(type, activity, { passive: true });
    checkIdle();
    return () => {
      clearTimeout(idleTimer);
      clearTimeout(renewalTimer);
      window.removeEventListener(sessionExpiredEvent, returnToLogin);
      window.removeEventListener('pageshow', checkIdle);
      document.removeEventListener('visibilitychange', checkIdle);
      for (const type of activityEvents) window.removeEventListener(type, activity);
    };
  }, [navigate, pathname, token]);
}
