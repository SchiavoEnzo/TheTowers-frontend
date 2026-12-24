const tokenKey = 'torres.session';
const activityKey = 'torres.session.lastActivity';
const deadlineKey = 'torres.session.idleExpires';
const absoluteKey = 'torres.session.expires';
const expiredKey = 'torres.session.expired';
export const idleTimeoutMs = 15 * 60 * 1000;
export const sessionEndedEvent = 'torres:session-ended';
export const currentToken = () => sessionStorage.getItem(tokenKey);

function saveDeadline(key, value) {
  const time = new Date(value).getTime();
  if (Number.isFinite(time)) sessionStorage.setItem(key, String(time));
}
export function beginSession({ token, expires, idleExpires }, now = Date.now()) {
  for (const key of [activityKey, deadlineKey, absoluteKey, expiredKey]) sessionStorage.removeItem(key);
  sessionStorage.setItem(tokenKey, token);
  recordActivity(now);
  saveDeadline(absoluteKey, expires);
  saveDeadline(deadlineKey, idleExpires);
}
export function endSession(token = currentToken(), expired = false) {
  if (!token || token !== currentToken()) return false;
  for (const key of [tokenKey, activityKey, deadlineKey, absoluteKey, expiredKey]) sessionStorage.removeItem(key);
  if (expired) sessionStorage.setItem(expiredKey, '1');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(sessionEndedEvent));
  return true;
}
export function recordActivity(now = Date.now()) {
  if (currentToken()) sessionStorage.setItem(activityKey, String(now));
}
export function acknowledgeSession(token, { expires, idleExpires }) {
  if (token !== currentToken()) return;
  saveDeadline(absoluteKey, expires);
  const next = new Date(idleExpires).getTime(), previous = Number(sessionStorage.getItem(deadlineKey));
  if (Number.isFinite(next)) sessionStorage.setItem(deadlineKey, String(Math.max(previous || 0, next)));
}
export function idleTimeLeft(now = Date.now()) {
  const value = sessionStorage.getItem(activityKey), activity = Number(value);
  // Existing tabs receive one local grace window. The server still enforces its own deadline.
  if (value === null || !Number.isFinite(activity)) recordActivity(now);
  let deadline = (value === null || !Number.isFinite(activity) ? now : activity) + idleTimeoutMs;
  for (const key of [deadlineKey, absoluteKey]) {
    const raw = sessionStorage.getItem(key), time = Number(raw);
    if (raw !== null && Number.isFinite(time)) deadline = Math.min(deadline, time);
  }
  return deadline - now;
}
export function readSession(now = Date.now()) {
  const token = currentToken();
  if (token && idleTimeLeft(now) <= 0) { endSession(token, true); return null; }
  return token;
}
export const sessionExpired = () => sessionStorage.getItem(expiredKey) === '1';
