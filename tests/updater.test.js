const test = require('node:test');
const assert = require('node:assert/strict');
const { compareVersions, parseVersion, validateDigest, installerAssetNames } = require('../src/updater');

test('версии сравниваются численно, а не как строки', () => {
  assert.equal(compareVersions('1.0.10', '1.0.9'), 1);
  assert.equal(compareVersions('1.1.0', '1.0.99'), 1);
  assert.equal(compareVersions('1.0.2', '1.0.3'), -1);
  assert.equal(compareVersions('v1.0.3', '1.0.3'), 0);
});

test('некорректные версии отклоняются', () => {
  for (const version of ['', '1.0', '1.x.3', '1.0.3-beta', '../1.0.3']) {
    assert.throws(() => parseVersion(version));
  }
});

test('SHA-256 digest проверяется по формату', () => {
  const digest = 'a'.repeat(64);
  assert.equal(validateDigest('sha256:' + digest), digest);
  assert.equal(validateDigest(undefined), null);
  assert.throws(() => validateDigest('sha1:' + digest));
  assert.throws(() => validateDigest('sha256:abc'));
});

test('updater accepts current and legacy installer asset names', () => {
  assert.deepEqual(installerAssetNames('1.0.5'), [
    'live-wallpapers-setup-1.0.5.exe',
    'mystic-eye-setup-1.0.5.exe'
  ]);
});
