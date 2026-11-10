import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmsManualMovement, releasesManualMovement } from '../src/manualMovementResponse.ts';

test('a retry rejected before reaching the receipt keeps the original submission', () => {
  for (const status of [401, 403, 404, 429, 500, 503]) {
    assert.equal(releasesManualMovement(status), false);
  }
  assert.equal(releasesManualMovement(400), true);
  assert.equal(releasesManualMovement(409), true);
});

test('only a valid creation or replay receipt confirms the movement', () => {
  assert.equal(confirmsManualMovement(201, { id: 10, created: true }), true);
  assert.equal(confirmsManualMovement(200, { id: 10, created: false }), true);
  assert.equal(confirmsManualMovement(200, { id: 10, created: true }), false);
  assert.equal(confirmsManualMovement(200, {}), false);
  assert.equal(confirmsManualMovement(201, { id: '10', created: true }), false);
});
