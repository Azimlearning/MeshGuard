const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSosPayload } = require('../src/validation');

test('accepts a valid payload and keeps the type', () => {
  assert.deepEqual(validateSosPayload({ lat: 3.1, lng: 101.7, type: 'FIRE' }), {
    ok: true,
    value: { lat: 3.1, lng: 101.7, type: 'FIRE' },
  });
});

test('defaults type to SOS', () => {
  assert.equal(validateSosPayload({ lat: 0, lng: 0 }).value.type, 'SOS');
  assert.equal(validateSosPayload({ lat: 0, lng: 0, type: '   ' }).value.type, 'SOS');
});

for (const [name, payload] of [
  ['undefined', undefined],
  ['null', null],
  ['a string', 'help'],
  ['missing lat', { lng: 101 }],
  ['string lat', { lat: '3.1', lng: 101 }],
  ['NaN lng', { lat: 3, lng: NaN }],
  ['Infinity lat', { lat: Infinity, lng: 101 }],
  ['lat out of range', { lat: 91, lng: 101 }],
  ['lng out of range', { lat: 3, lng: -181 }],
  ['non-string type', { lat: 3, lng: 101, type: 42 }],
  ['overlong type', { lat: 3, lng: 101, type: 'x'.repeat(33) }],
]) {
  test(`rejects ${name}`, () => {
    const result = validateSosPayload(payload);
    assert.equal(result.ok, false);
    assert.equal(typeof result.error, 'string');
  });
}
