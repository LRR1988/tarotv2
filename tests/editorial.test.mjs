import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeCardMetadata } from '../scripts/editorial-content.mjs';

const local = { id: 'nature-local', name: 'Local', deck_id: 'nature', type: 'nature', image: 'https://oraculoluzrey.com/assets/cards/natture/local.webp' };

test('local cards survive a refreshed remote catalog without modifying the imported records', () => {
  const imported = Object.freeze([{ id: 'nature-imported', name: 'First edition' }]);
  const refreshed = Object.freeze([{ id: 'nature-imported', name: 'Updated remote metadata' }]);
  const additions = Object.freeze([local]);
  assert.deepEqual(mergeCardMetadata(imported, additions), [...imported, local]);
  assert.deepEqual(mergeCardMetadata(refreshed, additions), [...refreshed, local]);
});

test('a remote import of a local card stops the build instead of drawing the same card twice', () => {
  assert.throws(() => mergeCardMetadata([{ ...local, name: 'Imported version' }], [local]), /Local card ID already exists/);
  assert.throws(() => mergeCardMetadata([], [local, local]), /Local card ID already exists/);
});

test('incomplete local metadata cannot produce a broken public card', () => {
  assert.throws(() => mergeCardMetadata([], [{ ...local, image: '' }]), /Missing local metadata image/);
});
