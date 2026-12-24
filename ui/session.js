const tokenKey = 'torres.session';
const expiredKey = 'torres.session.expired';
const legacyKeys = ['torres.session.lastActivity', 'torres.session.idleExpires', 'torres.session.expires'];
export const sessionEndedEvent = 'torres:session-ended';
export const currentToken = () => sessionStorage.getItem(tokenKey);

function clearIdleMetadata() {
  for (const key of legacyKeys) if (sessionStorage.getItem(key) !== null) sessionStorage.removeItem(key);
}
export function beginSession({ token }) {
  clearIdleMetadata();
  sessionStorage.removeItem(expiredKey);
  sessionStorage.setItem(tokenKey, token);
}
export function endSession(token = currentToken(), expired = false) {
  if (!token || token !== currentToken()) return false;
  sessionStorage.removeItem(tokenKey); clearIdleMetadata(); sessionStorage.removeItem(expiredKey);
  if (expired) sessionStorage.setItem(expiredKey, '1');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(sessionEndedEvent));
  return true;
}
export function readSession() {
  clearIdleMetadata();
  return currentToken();
}
export const sessionExpired = () => sessionStorage.getItem(expiredKey) === '1';
