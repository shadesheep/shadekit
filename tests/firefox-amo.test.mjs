import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { AMO_JWT_MAX_TTL_S, createAmoJwt, summarizeValidation } from '../scripts/firefox-amo.mjs';

const credentials = { issuer: 'user:12345678:99', secret: 's3cret' };

test('AMO JWT outlives the multi-second sources upload', () => {
  const now = 1_800_000_000_000;
  const token = createAmoJwt(credentials, undefined, now);
  const [header, payload, signature] = token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());

  assert.equal(JSON.parse(Buffer.from(header, 'base64url').toString()).alg, 'HS256');
  assert.equal(claims.iss, credentials.issuer);
  assert.equal(claims.iat, 1_800_000_000);
  assert.ok(claims.exp - claims.iat > 60, `exp 需覆盖源码包上传，实际 ${claims.exp - claims.iat}s`);
  assert.equal(signature, createHmac('sha256', credentials.secret).update(`${header}.${payload}`).digest('base64url'));
});

test('AMO JWT rejects TTLs the server will not accept', () => {
  assert.throws(() => createAmoJwt(credentials, AMO_JWT_MAX_TTL_S + 1), /不能超过 300s/);
  assert.doesNotThrow(() => createAmoJwt(credentials, AMO_JWT_MAX_TTL_S));
});

test('AMO JWT requires both issuer and secret', () => {
  assert.throws(() => createAmoJwt({ issuer: '', secret: 'x' }), /FIREFOX_JWT_ISSUER/);
});

test('validation summary counts each severity', () => {
  assert.equal(
    summarizeValidation({ errors: [], warnings: [{}, {}], notices: [{}] }),
    '0 errors, 2 warnings, 1 notice',
  );
});
