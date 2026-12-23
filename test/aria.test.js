import test from 'node:test';
import assert from 'node:assert/strict';
import { blockNames, newBlock, moveBlock, toRichDoc, fromRichDoc, blankEntity } from '../ui/components/aria.js';
test('blocos têm IDs estáveis; mover não modifica o conteúdo nem perde referências', () => {
  const original = [newBlock('paragraph', 'a'), newBlock('reference', 'b')]; original[1].entityId = '1'.repeat(24);
  const moved = moveBlock(original, 1, -1);
  assert.equal(moved[0].id, 'b'); assert.equal(moved[0].entityId, '1'.repeat(24)); assert.equal(original[0].id, 'a');
  assert.equal(moveBlock(original, 0, -1), original);
  assert.equal(Object.keys(blockNames).length, 15); assert.throws(() => newBlock('html'));
});
test('texto formatado preserva parágrafos, marcas e referências explícitas sem aceitar HTML', () => {
  const content = [{ text: 'Olá', marks: ['bold'], entityId: null }, { text: '\n', marks: [], entityId: null }, { text: '<script>alert(1)</script>', marks: ['italic'], entityId: 'a'.repeat(24) }];
  assert.deepEqual(fromRichDoc(toRichDoc(content)), content);
  assert.equal(blankEntity().recordRef, null); assert.equal(blankEntity().summary, '');
});
