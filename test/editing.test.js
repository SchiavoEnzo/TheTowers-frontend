import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeEdits } from '../ui/components/editing.js';
import { api, ApiError } from '../ui/api.js';

test('reaplicar combina campos independentes e preserva remoções, zero e mudanças salvas', () => {
  const base = { identity: { name: 'Clara', history: 'Antiga', optional: 'Remover' }, pv: 30, current: 8 };
  const local = { identity: { name: 'Clara', history: 'Minha história' }, pv: 30, current: 0 };
  const remote = { identity: { name: 'Clara atualizada', history: 'Antiga', optional: 'Remover' }, pv: 40, current: 8 };
  const result = mergeEdits(base, local, remote);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.data, { identity: { name: 'Clara atualizada', history: 'Minha história' }, pv: 40, current: 0 });
  assert.equal(base.identity.optional, 'Remover');
});

test('o mesmo campo e listas exigem uma escolha explícita; repetir a mesma alteração não conflita', () => {
  const base = { pv: 20, inventory: [{ name: 'Faca' }], class: 'Especialista' };
  const local = { pv: 15, inventory: [], class: 'Ocultista' };
  const remote = { pv: 18, inventory: [{ name: 'Faca' }, { name: 'Arco' }], class: 'Ocultista' };
  const result = mergeEdits(base, local, remote);
  assert.deepEqual(result.conflicts.map(({ path }) => path), [['pv'], ['inventory']]);
  const choices = Object.fromEntries(result.conflicts.map(({ key, path }) => [key, path[0] === 'pv' ? 'local' : 'remote']));
  const resolved = mergeEdits(base, local, remote, choices);
  assert.deepEqual(resolved.conflicts, []);
  assert.deepEqual(resolved.data, { pv: 15, inventory: remote.inventory, class: 'Ocultista' });
});

test('exclusão e edição concorrentes de um campo não são resolvidas silenciosamente', () => {
  const result = mergeEdits({ note: 'Original' }, {}, { note: 'Mudou' });
  assert.equal(result.conflicts.length, 1);
  const resolved = mergeEdits({ note: 'Original' }, {}, { note: 'Mudou' }, { '["note"]': 'local' });
  assert.deepEqual(resolved.data, {});
});

test('cliente envia a versão explicitamente e expõe conflito sem buscar ou reenviar automaticamente', async () => {
  const previousFetch = globalThis.fetch, previousStorage = globalThis.sessionStorage;
  const requests = [];
  const values = new Map([['torres.session', 'token-de-teste']]);
  globalThis.sessionStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return new Response(JSON.stringify({ error: 'Registro alterado', code: 'REVISION_CONFLICT' }), { status: 412 });
  };
  try {
    await assert.rejects(api('agents/abc', 'PUT', { data: 'rascunho' }, { revision: 7 }),
      (error) => error instanceof ApiError && error.status === 412 && error.code === 'REVISION_CONFLICT');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].options.headers['If-Match'], '"7"');
  } finally { globalThis.fetch = previousFetch; globalThis.sessionStorage = previousStorage; }
});
