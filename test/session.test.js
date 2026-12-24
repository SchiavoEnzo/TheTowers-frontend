import test from 'node:test';
import assert from 'node:assert/strict';
import { beginSession, readSession, currentToken, sessionExpired } from '../ui/session.js';
import { api, sessionFetch } from '../ui/api.js';

function storage(t) {
  const previous = globalThis.sessionStorage, values = new Map();
  globalThis.sessionStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
  t.after(() => { globalThis.sessionStorage = previous; });
  return values;
}
test('inatividade e metadados antigos vencidos não encerram a sessão', (t) => {
  const values = storage(t);
  beginSession({ token: 'first' });
  values.set('torres.session.lastActivity', String(Date.now() - 3600000));
  values.set('torres.session.idleExpires', String(Date.now() - 900000));
  values.set('torres.session.expires', String(Date.now() - 900000));
  assert.equal(readSession(), 'first');
  assert.equal(currentToken(), 'first'); assert.equal(sessionExpired(), false);
  assert.equal(values.get('torres.session.idleExpires'), undefined);
});
test('JSON e mídia continuam acessíveis sem renovação nem limite local de inatividade', async (t) => {
  const values = storage(t), previous = globalThis.fetch, requests = [];
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async (url) => { requests.push(url); return Response.json({ ok: true }); };
  beginSession({ token: 'first' });
  values.set('torres.session.lastActivity', String(Date.now() - 3600000));
  values.set('torres.session.idleExpires', String(Date.now() - 900000));
  await api('profile'); await sessionFetch('/api/aria/media/id/file');
  assert.deepEqual(requests, ['/api/profile', '/api/aria/media/id/file']);
  assert.equal(currentToken(), 'first');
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
