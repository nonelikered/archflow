import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth';

test('hashPassword and verifyPassword validate matching and non-matching passwords', () => {
  const hash = hashPassword('MySecretPass123!');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('MySecretPass123!', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
  assert.equal(verifyPassword('MySecretPass123!', 'invalid-hash'), false);
});

test('signSessionToken and verifySessionToken round-trip user session and reject tampering', () => {
  const token = signSessionToken({
    userId: 'user-1',
    username: 'maria_arch',
    firstName: 'Maria',
    lastName: 'Santos',
  });

  const payload = verifySessionToken(token);
  assert.ok(payload);
  assert.equal(payload.userId, 'user-1');
  assert.equal(payload.username, 'maria_arch');

  const tampered = token.slice(0, -4) + 'AAAA';
  assert.equal(verifySessionToken(tampered), null);
});
