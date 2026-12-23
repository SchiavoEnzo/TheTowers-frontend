const tokenKey = 'torres.session';
const activityKey = 'torres.session.lastActivity';
const expiredKey = 'torres.session.expired';
export const idleTimeoutMs = 10 * 60 * 1000;
export const sessionExpiredEvent = 'torres:session-expired';

export function currentToken() {
  return sessionStorage.getItem(tokenKey);
}

export function beginSession(token) {
  sessionStorage.setItem(tokenKey, token);
  recordActivity();
  sessionStorage.removeItem(expiredKey);
}

export function endSession(token = currentToken(), expired = false) {
  if (!token || token !== currentToken()) return;
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(activityKey);
  if (expired) {
    sessionStorage.setItem(expiredKey, '1');
    window.dispatchEvent(new Event(sessionExpiredEvent));
  }
}

export function recordActivity(now = Date.now()) {
  sessionStorage.setItem(activityKey, String(now));
}

export function idleTimeLeft(now = Date.now()) {
  const activity = sessionStorage.getItem(activityKey);
  if (activity === null || !Number.isFinite(Number(activity))) {
    recordActivity(now);
    return idleTimeoutMs;
  }
  return idleTimeoutMs - (now - Number(activity));
}

export function readSession() {
  const token = currentToken();
  if (token && idleTimeLeft() <= 0) {
    endSession(token, true);
    return null;
  }
  return token;
}

export function sessionExpired() {
  return sessionStorage.getItem(expiredKey) === '1';
}
