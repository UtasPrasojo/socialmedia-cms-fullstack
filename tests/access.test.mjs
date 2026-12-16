import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { verifyCredentials } from '../src/lib/auth/credentials.ts';
import { createSessionToken, verifySessionToken } from '../src/lib/auth/session.ts';

test('roles are bound to the configured account and survive signed sessions', async () => {
  process.env.SESSION_SECRET = 'test-only-session-key';
  process.env.ADMIN_USERNAME = 'editor-test';
  process.env.VIEWER_USERNAME = 'reader-test';
  process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash('editor-password', 4);
  process.env.VIEWER_PASSWORD_HASH = await bcrypt.hash('reader-password', 4);
  for (const [username, password, role] of [
    ['editor-test', 'editor-password', 'admin'],
    ['reader-test', 'reader-password', 'viewer'],
  ]) {
    const account = await verifyCredentials(username, password);
    assert.deepEqual(account, { username, role });
    assert.deepEqual(await verifySessionToken(await createSessionToken(account)), account);
  }
  assert.equal(await verifyCredentials('editor-test', 'reader-password'), null);
  for (const role of ['admin', undefined, 'invalid']) {
    const token = await createSessionToken({ username: 'reader-test', role });
    assert.equal(await verifySessionToken(token), null);
  }
});
