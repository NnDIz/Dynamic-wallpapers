// Обнаружение и проверка встроенных модулей (папки wallpapers/*/manifest.json)
const fs = require('fs'), path = require('path');
const API = 1, TYPES = ['range', 'color', 'checkbox', 'select'];
function validate(m, dir) {
  const e = [];
  if (!/^[a-z0-9-]+$/.test(m.id || '')) e.push('id: допустимы a-z, 0-9, "-"');
  for (const k of ['name', 'description', 'category']) if (!m[k]) e.push(`нет поля ${k}`);
  if (m.apiVersion !== API) e.push(`apiVersion ${m.apiVersion} несовместим с движком (API ${API})`);
  if (!Array.isArray(m.scripts) || !m.scripts.length) e.push('scripts: нужен непустой список');
  else for (const s of m.scripts) if (!fs.existsSync(path.join(dir, s))) e.push(`нет файла ${s}`);
  for (const s of m.settings || [])
    if (!s.key || !TYPES.includes(s.type) || s.default === undefined) e.push(`настройка "${s.key}": неверное описание`);
  return e;
}
function scan(root) {
  const seen = new Set();
  return fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_')).map(d => {
    const dir = path.join(root, d.name);
    try {
      const m = { capabilities: [], settings: [], accent: ['#444', '#222'], ...JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), dir };
      m.errors = validate(m, dir);
      if (seen.has(m.id)) m.errors.push('повторяющийся id');
      seen.add(m.id);
      return m;
    } catch (e) {
      return { id: d.name, name: d.name, description: '', category: '?', dir, capabilities: [], settings: [], accent: ['#444', '#222'], errors: ['manifest.json: ' + e.message] };
    }
  }).sort((a, b) => a.name.localeCompare(b.name));
}
module.exports = { scan, validate, API };
