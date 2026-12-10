import test from 'node:test';
import assert from 'node:assert/strict';
import { invitationPath, pendingInvitation, rememberInvitation, clearInvitation, campaignTab, addAgentOptions } from '../ui/components/campaign.js';

test('retorno do convite preserva o agente após login e rejeita destinos externos', () => {
  const before = globalThis.sessionStorage, values = new Map();
  globalThis.sessionStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
  try {
    const path = invitationPath('a'.repeat(24), 'b'.repeat(64));
    rememberInvitation(path);
    assert.equal(pendingInvitation(), path);
    clearInvitation(); assert.equal(pendingInvitation(), null);
    rememberInvitation('https://example.invalid'); assert.equal(pendingInvitation(), null);
    rememberInvitation('//example.invalid'); assert.equal(pendingInvitation(), null);
    assert.throws(() => invitationPath('invalido', 'b'.repeat(64)));
  } finally { globalThis.sessionStorage = before; }
});

test('aba de convidados é exclusiva do mestre e listas de agentes excluem vínculos existentes', () => {
  assert.equal(campaignTab('convidados', false), 'informacoes');
  assert.equal(campaignTab('convidados', true), 'convidados');
  assert.equal(campaignTab('agentes', false), 'agentes');
  assert.deepEqual(addAgentOptions([{ _id: '1' }, { _id: '2' }], [{ _id: '2' }, { _id: '3' }], ['1']), [{ _id: '2' }, { _id: '3' }]);
});
