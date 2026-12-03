import assert from 'node:assert/strict';
import test from 'node:test';
import {
  escapeNetscapeValue,
  formatMap,
  jsonToNetscapeMapper,
} from '../src/modules/cookie_format.mjs';

/** @param {Record<string, unknown>} [overrides] */
const cookie = (overrides = {}) => ({
  domain: '127.0.0.1',
  path: '/',
  secure: false,
  httpOnly: false,
  name: 'tabby',
  value: 'left\tright',
  expirationDate: 1893456000,
  ...overrides,
});

test('Netscape export escapes tab, CR and LF in cookie values', () => {
  const text = formatMap.netscape.serializer([
    cookie(),
    cookie({ name: 'crlf', value: 'a\rb\nc' }),
  ]);
  const rows = text.split('\n').filter((line) => line && !line.startsWith('#'));

  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(row.split('\t').length, 7);
  }
  assert.ok(rows[0].endsWith('\tleft%09right'));
  assert.ok(rows[1].endsWith('\ta%0Db%0Ac'));
  assert.doesNotMatch(text, /\tleft\tright/);
});

test('Netscape export leaves existing percent escapes and other fields alone', () => {
  const text = formatMap.netscape.serializer([
    cookie({ value: 'left%09right' }),
    cookie({ domain: '.example.com', path: '/a b', name: 'plain' }),
  ]);
  const rows = text.split('\n').filter((line) => line && !line.startsWith('#'));

  assert.ok(rows[0].endsWith('\tleft%09right'));
  assert.match(rows[1], /^\.example\.com\tTRUE\t\/a b\t/);
});

test('escapeNetscapeValue only rewrites control characters', () => {
  assert.equal(escapeNetscapeValue('plain'), 'plain');
  assert.equal(escapeNetscapeValue('a\tb'), 'a%09b');
  assert.equal(escapeNetscapeValue('a\rb'), 'a%0Db');
  assert.equal(escapeNetscapeValue('a\nb'), 'a%0Ab');
  assert.equal(escapeNetscapeValue('a%09b'), 'a%09b');
});

test('table mapper keeps the raw value for display', () => {
  const rows = jsonToNetscapeMapper([cookie()]);
  assert.equal(rows[0][6], 'left\tright');
});

test('Header and JSON exports keep the raw value', () => {
  assert.equal(formatMap.header.serializer([cookie()]), 'tabby=left\tright;');
  assert.deepEqual(
    JSON.parse(formatMap.json.serializer([cookie()]))[0].value,
    'left\tright',
  );
});
