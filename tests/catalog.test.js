const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { scan, validate } = require('../src/catalog');
const root = path.join(__dirname, '../wallpapers');

test('встроенные модули проходят проверку', () => {
  const all = scan(root);
  assert.ok(all.length >= 2);
  for (const m of all) assert.deepStrictEqual(m.errors, [], m.id);
});
test('несовместимый manifest отклоняется с диагнозом', () => {
  const e = validate({ id: 'Bad Id', apiVersion: 99, scripts: ['x.js'] }, os.tmpdir());
  assert.ok(e.some(x => x.includes('apiVersion')) && e.some(x => x.includes('id')) && e.some(x => x.includes('x.js')));
});
test('новый модуль обнаруживается без правки приложения', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-'));
  fs.cpSync(root, tmp, { recursive: true });
  fs.mkdirSync(path.join(tmp, 'brand-new'));
  fs.writeFileSync(path.join(tmp, 'brand-new/module.js'), '');
  fs.writeFileSync(path.join(tmp, 'brand-new/manifest.json'), JSON.stringify({ id: 'brand-new', name: 'N', description: 'd', category: 'c', apiVersion: 1, scripts: ['module.js'] }));
  const m = scan(tmp).find(x => x.id === 'brand-new');
  assert.ok(m && !m.errors.length);
});
test('битый manifest не ломает сканирование', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-'));
  fs.mkdirSync(path.join(tmp, 'x')); fs.writeFileSync(path.join(tmp, 'x/manifest.json'), '{oops');
  assert.ok(scan(tmp)[0].errors.length);
});
