const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

const OWNER = 'NnDIz';
const REPO = 'Dynamic-wallpapers';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`;
const REDIRECT_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com'
]);

function request(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    let parsed;
    try { parsed = new URL(url); } catch { return reject(new Error('Некорректная ссылка обновления.')); }
    if (parsed.protocol !== 'https:' || !REDIRECT_HOSTS.has(parsed.hostname)) {
      return reject(new Error('Ссылка обновления ведёт на недоверенный сервер.'));
    }
    if (redirects > 5) return reject(new Error('Слишком много перенаправлений.'));

    const req = https.get(parsed, {
      headers: { 'User-Agent': 'Live-Wallpapers-Updater', Accept: 'application/vnd.github+json' },
      timeout: 30000
    }, response => {
      if ([301, 302, 307, 308].includes(response.statusCode)) {
        const location = response.headers.location;
        response.resume();
        if (!location) return reject(new Error('GitHub вернул пустое перенаправление.'));
        return request(new URL(location, parsed).href, redirects + 1).then(resolve, reject);
      }
      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error(`GitHub вернул HTTP ${response.statusCode}.`));
      }
      resolve(response);
    });
    req.on('timeout', () => req.destroy(new Error('Превышено время ожидания GitHub.')));
    req.on('error', reject);
  });
}

function parseVersion(value) {
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(String(value || ''));
  if (!match) throw new Error(`Некорректная версия: ${value}`);
  return match.slice(1).map(Number);
}

function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  }
  return 0;
}

function installerAssetNames(version) {
  return [
    `live-wallpapers-setup-${version}.exe`,
    `mystic-eye-setup-${version}.exe`
  ];
}

function validateDigest(digest) {
  if (digest == null || digest === '') return null;
  const match = /^sha256:([a-f0-9]{64})$/i.exec(String(digest));
  if (!match) throw new Error('GitHub вернул некорректную SHA-256 контрольную сумму.');
  return match[1].toLowerCase();
}

async function check(currentVersion) {
  const response = await request(API);
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  let release;
  try { release = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('GitHub вернул некорректный ответ о релизе.'); }

  const version = String(release.tag_name || '').replace(/^v/, '');
  parseVersion(version);
  const assetNames = installerAssetNames(version);
  const asset = (release.assets || []).find(item => assetNames.includes(String(item.name).toLowerCase()));
  if (!asset || !asset.browser_download_url || !Number.isSafeInteger(asset.size) || asset.size <= 0) {
    throw new Error('В последнем GitHub-релизе не найден корректный установщик Live Wallpapers.');
  }

  return {
    available: compareVersions(version, currentVersion) > 0,
    currentVersion,
    version,
    name: release.name || `Live Wallpapers ${version}`,
    notes: String(release.body || '').slice(0, 4000),
    downloadUrl: asset.browser_download_url,
    size: asset.size,
    digest: validateDigest(asset.digest),
    publishedAt: release.published_at
  };
}

async function download(info, onProgress = () => {}) {
  const file = path.join(os.tmpdir(), `Live-Wallpapers-Setup-${info.version}.exe`);
  const partial = file + '.part';
  const response = await request(info.downloadUrl);
  const declaredLength = Number(response.headers['content-length']);
  if (declaredLength && declaredLength !== info.size) {
    response.destroy();
    throw new Error('Размер установщика не совпадает с размером релиза.');
  }

  const hash = crypto.createHash('sha256');
  let received = 0;
  try {
    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(partial, { flags: 'w' });
      const fail = error => {
        response.destroy();
        output.destroy();
        reject(error);
      };
      response.on('data', chunk => {
        received += chunk.length;
        hash.update(chunk);
        onProgress(Math.min(99, Math.floor(received / info.size * 100)));
        if (received > info.size) fail(new Error('Установщик больше ожидаемого размера.'));
      });
      response.on('error', fail);
      output.on('error', reject);
      output.on('finish', resolve);
      response.pipe(output);
    });

    if (received !== info.size) throw new Error('Скачивание установщика завершилось не полностью.');
    const actualDigest = hash.digest('hex');
    if (info.digest && actualDigest !== info.digest) {
      throw new Error('SHA-256 установщика не совпадает. Файл отклонён.');
    }
    const fd = fs.openSync(partial, 'r');
    try {
      const signature = Buffer.alloc(2);
      if (fs.readSync(fd, signature, 0, 2, 0) !== 2 || signature.toString('ascii') !== 'MZ') {
        throw new Error('Скачанный файл не является Windows-приложением.');
      }
    } finally { fs.closeSync(fd); }
    fs.renameSync(partial, file);
    onProgress(100);
    return file;
  } catch (error) {
    try { fs.rmSync(partial, { force: true }); } catch {}
    throw error;
  }
}

function install(file, quit) {
  if (!fs.existsSync(file)) return Promise.reject(new Error('Файл обновления не найден.'));
  return new Promise((resolve, reject) => {
    let settled = false;
    const child = spawn(file, [], { detached: true, stdio: 'ignore' });
    child.once('error', error => {
      if (settled) return;
      settled = true;
      reject(new Error(`Не удалось запустить установщик: ${error.message}`));
    });
    child.once('spawn', () => {
      if (settled) return;
      settled = true;
      child.unref();
      setTimeout(quit, 1000);
      resolve(true);
    });
  });
}

module.exports = { check, download, install, compareVersions, parseVersion, validateDigest, installerAssetNames };
