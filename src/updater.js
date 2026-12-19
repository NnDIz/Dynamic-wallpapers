const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const OWNER = 'NnDIz';
const REPO = 'Dynamic-wallpapers';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`;

function request(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('Слишком много перенаправлений'));
    https.get(url, { headers: { 'User-Agent': 'Live-Wallpaper-Engine', Accept: 'application/vnd.github+json' } }, res => {
      if ([301, 302, 307, 308].includes(res.statusCode)) {
        res.resume();
        return request(res.headers.location, redirects + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`GitHub вернул HTTP ${res.statusCode}`));
      }
      resolve(res);
    }).on('error', reject);
  });
}

function compareVersions(a, b) {
  const x = String(a).replace(/^v/, '').split('.').map(Number);
  const y = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

async function check(currentVersion) {
  const res = await request(API);
  const chunks = [];
  for await (const chunk of res) chunks.push(chunk);
  const release = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const version = String(release.tag_name || '').replace(/^v/, '');
  const expectedAsset = `Mystic-Eye-Setup-${version}.exe`.toLowerCase();
  const asset = (release.assets || []).find(a => String(a.name).toLowerCase() === expectedAsset);
  if (!version || !asset) throw new Error('В последнем GitHub-релизе не найден установщик Mystic Eye.');
  return {
    available: compareVersions(version, currentVersion) > 0,
    currentVersion,
    version,
    name: release.name || `Mystic Eye ${version}`,
    notes: String(release.body || '').slice(0, 4000),
    downloadUrl: asset.browser_download_url,
    size: asset.size,
    publishedAt: release.published_at
  };
}

async function download(info, onProgress) {
  const file = path.join(os.tmpdir(), `Mystic-Eye-Setup-${info.version}.exe`);
  const response = await request(info.downloadUrl);
  const total = Number(response.headers['content-length']) || info.size || 0;
  let received = 0;
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(file);
    response.on('data', chunk => {
      received += chunk.length;
      onProgress(total ? Math.min(100, Math.round(received / total * 100)) : 0);
    });
    response.pipe(output);
    output.on('finish', resolve);
    output.on('error', reject);
    response.on('error', reject);
  });
  return file;
}

function install(file, quit) {
  if (!fs.existsSync(file)) throw new Error('Файл обновления не найден.');
  const child = spawn(file, [], { detached: true, stdio: 'ignore' });
  child.unref();
  setTimeout(quit, 700);
}

module.exports = { check, download, install };
