import test from 'node:test';
import assert from 'node:assert/strict';
import { beginSession, readSession, recordActivity, endSession, idleTimeoutMs, acknowledgeSession, currentToken, sessionExpired } from '../ui/session.js';
import { api, sessionFetch } from '../ui/api.js';

function storage(t) {
  const previous = globalThis.sessionStorage, values = new Map();
  globalThis.sessionStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
  t.after(() => { globalThis.sessionStorage = previous; });
  return values;
}
test('15 minutos exatos encerram a sessão e exigem novo login', (t) => {
  storage(t); beginSession({ token: 'first' }, 1000);
  assert.equal(idleTimeoutMs, 900000);
  assert.equal(readSession(1000 + idleTimeoutMs - 1), 'first');
  assert.equal(readSession(1000 + idleTimeoutMs), null);
  assert.equal(currentToken(), null); assert.equal(sessionExpired(), true);
  beginSession({ token: 'new' }, 1000 + idleTimeoutMs);
  assert.equal(sessionExpired(), false);
});
test('atividade humana estende a janela local, mas nunca além da confirmação do servidor', (t) => {
  storage(t); beginSession({ token: 'first' }, 1000);
  recordActivity(1000 + idleTimeoutMs - 1);
  assert.equal(readSession(1000 + idleTimeoutMs), 'first');
  const bound = 1000 + idleTimeoutMs + 100;
  acknowledgeSession('first', { idleExpires: new Date(bound), expires: new Date(bound + idleTimeoutMs) });
  recordActivity(bound - 1);
  assert.equal(readSession(bound), null);
});
test('resposta atrasada não revive sessão nem desconecta um login mais recente', (t) => {
  storage(t); beginSession({ token: 'first' }); beginSession({ token: 'second' });
  assert.equal(endSession('first', true), false);
  acknowledgeSession('first', { idleExpires: new Date(0) });
  assert.equal(readSession(), 'second');
});
test('requisições automáticas não alteram atividade e sessão vencida bloqueia JSON e mídia antes do fetch', async (t) => {
  const values = storage(t), previous = globalThis.fetch, requests = [];
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async (url) => { requests.push(url); return Response.json({ ok: true }); };
  beginSession({ token: 'first' });
  const before = values.get('torres.session.lastActivity');
  await api('profile'); await sessionFetch('/api/aria/media/id/file');
  assert.equal(values.get('torres.session.lastActivity'), before);
  values.set('torres.session.lastActivity', String(Date.now() - idleTimeoutMs));
  await assert.rejects(api('profile'), (e) => e instanceof Response && e.status === 302);
  await assert.rejects(sessionFetch('/api/aria/media/id/file'), (e) => e instanceof Response && e.status === 302);
  assert.equal(requests.length, 2);
});
test('401 revoga o login correspondente e uma resposta antiga não apaga o login novo', async (t) => {
  storage(t); const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  beginSession({ token: 'first' }); globalThis.fetch = async () => new Response(null, { status: 401 });
  await assert.rejects(sessionFetch('/api/profile'), (e) => e.status === 302);
  assert.equal(currentToken(), null);
  beginSession({ token: 'old' });
  globalThis.fetch = async () => { beginSession({ token: 'new' }); return new Response(null, { status: 401 }); };
  assert.equal((await sessionFetch('/api/profile')).status, 401);
  assert.equal(currentToken(), 'new');
});
