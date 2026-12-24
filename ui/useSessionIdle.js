import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { sessionFetch } from './api.js';
import { acknowledgeSession, currentToken, idleTimeLeft, readSession, recordActivity, sessionEndedEvent } from './session.js';

const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'input', 'wheel', 'touchstart', 'touchmove'];
const renewalIntervalMs = 30 * 1000;
export function useSessionIdle() {
  useLocation(); // Login/navigation causes a render when the stored token changes.
  const navigate = useNavigate(), token = currentToken();
  useEffect(() => {
    if (!token) return;
    let idleTimer, renewalTimer, lastRenewal = 0, lastRecorded = 0, dirty = false, stopped = false;
    function returnToLogin() { navigate('/', { replace: true }); }
    function checkIdle() {
      clearTimeout(idleTimer);
      if (readSession() === token) idleTimer = setTimeout(checkIdle, Math.max(1, idleTimeLeft()));
    }
    async function renew() {
      renewalTimer = undefined;
      if (stopped || !dirty || readSession() !== token) return;
      dirty = false; lastRenewal = Date.now();
      try {
        const response = await sessionFetch('/api/auth/activity', { method: 'POST' });
        const deadlines = await response.json();
        if (!stopped) { acknowledgeSession(token, deadlines); checkIdle(); }
      } catch { /* Offline activity cannot extend the server deadline. Retry on a later interaction. */ }
    }
    function activity(event) {
      if (!event.isTrusted || document.visibilityState === 'hidden' || readSession() !== token) return;
      const now = Date.now();
      if (now - lastRecorded < 1000) return;
      lastRecorded = now; recordActivity(now); dirty = true; checkIdle();
      renewalTimer ??= setTimeout(renew, Math.max(0, lastRenewal + renewalIntervalMs - now));
    }
    window.addEventListener(sessionEndedEvent, returnToLogin);
    window.addEventListener('pageshow', checkIdle);
    window.addEventListener('focus', checkIdle);
    document.addEventListener('visibilitychange', checkIdle);
    for (const type of activityEvents) window.addEventListener(type, activity, { passive: true });
    checkIdle();
    return () => {
      stopped = true; clearTimeout(idleTimer); clearTimeout(renewalTimer);
      window.removeEventListener(sessionEndedEvent, returnToLogin);
      window.removeEventListener('pageshow', checkIdle);
      window.removeEventListener('focus', checkIdle);
      document.removeEventListener('visibilitychange', checkIdle);
      for (const type of activityEvents) window.removeEventListener(type, activity);
    };
  }, [navigate, token]);
}
