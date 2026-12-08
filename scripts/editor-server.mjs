/**
 * 本地内容编辑服务。
 *
 * 只做三件事：把 dist/ 当静态站发出去、收编辑页送来的整份 content.json、
 * 收上传的图片。绑定 127.0.0.1，公网访问不到；没有登录态，因为它的作用域
 * 就是这台机器。
 *
 *   npm run edit   →  http://localhost:4180/?edit=1   （编辑器）
 *                      http://localhost:4180/          （只读页，1.5s 自动跟随）
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const CONTENT = path.join(PUBLIC, 'content.json');
const BACKUPS = path.join(PUBLIC, '.backups');

const PORT = Number(process.env.EDITOR_PORT ?? 4180);
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
};

const IMAGE_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const stamp = () =>
  new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

const log = (...args) => console.log('[edit]', ...args);

const sendJson = (res, code, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
};

const readBody = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error(`请求体超过 ${Math.round(limit / 1024 / 1024)}MB`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const writeAtomic = async (target, data) => {
  const tmp = `${target}.tmp-${process.pid}`;
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, target);
};

const ensureDirs = async () => {
  await fsp.mkdir(PUBLIC, { recursive: true });
  await fsp.mkdir(BACKUPS, { recursive: true });
  await fsp.mkdir(path.join(PUBLIC, 'img'), { recursive: true });
  await fsp.mkdir(path.join(PUBLIC, 'shots'), { recursive: true });
};

/** 写入 public/ 与 dist/ 两份，只读页刷新即见 */
const writeBoth = async (relPath, data) => {
  const pubTarget = path.join(PUBLIC, relPath);
  await fsp.mkdir(path.dirname(pubTarget), { recursive: true });
  await writeAtomic(pubTarget, data);

  const distTarget = path.join(DIST, relPath);
  if (fs.existsSync(path.dirname(distTarget))) {
    await writeAtomic(distTarget, data);
  }
};

const handleContent = async (req, res) => {
  let parsed;
  try {
    const raw = await readBody(req, 4 * 1024 * 1024);
    parsed = JSON.parse(raw.toString('utf8'));
  } catch (error) {
    sendJson(res, 400, { ok: false, error: `内容不是合法 JSON：${error.message}` });
    return;
  }

  if (!parsed?.profile || !Array.isArray(parsed?.deepCases) || !Array.isArray(parsed?.briefCases)) {
    sendJson(res, 422, { ok: false, error: '结构不对：缺 profile / deepCases / briefCases' });
    return;
  }

  // 覆盖前留一份，最多留 20 份
  try {
    if (fs.existsSync(CONTENT)) {
      const keep = path.join(BACKUPS, `content-${stamp()}.json`);
      await fsp.copyFile(CONTENT, keep);
      const old = (await fsp.readdir(BACKUPS))
        .filter((name) => name.startsWith('content-') && name.endsWith('.json'))
        .sort();
      for (const name of old.slice(0, Math.max(0, old.length - 20))) {
        await fsp.rm(path.join(BACKUPS, name), { force: true });
      }
    }
  } catch (error) {
    log('备份失败（继续保存）：', error.message);
  }

  parsed.updatedAt = new Date().toISOString().slice(0, 19);
  const body = `${JSON.stringify(parsed, null, 2)}\n`;

  try {
    await writeBoth('content.json', body);
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `写盘失败：${error.message}` });
    return;
  }

  sendJson(res, 200, { ok: true, updatedAt: parsed.updatedAt, bytes: Buffer.byteLength(body) });
};

const handleUpload = async (req, res, url) => {
  const kind = url.searchParams.get('kind') === 'avatar' ? 'avatar' : 'shot';
  const filename = (req.headers['x-filename'] ?? 'image').toString();
  const ext = IMAGE_EXT[req.headers['content-type']] ?? path.extname(filename).toLowerCase();

  if (!Object.values(IMAGE_EXT).includes(ext)) {
    sendJson(res, 415, { ok: false, error: '只收 png / jpg / webp / gif' });
    return;
  }

  let buffer;
  try {
    buffer = await readBody(req, 12 * 1024 * 1024);
  } catch (error) {
    sendJson(res, 413, { ok: false, error: error.message });
    return;
  }

  const base = path
    .basename(filename, path.extname(filename))
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .slice(0, 40) || 'image';

  const name = kind === 'avatar' ? `avatar-${stamp()}.webp` : `${stamp()}-${base}${ext}`;
  const rel = kind === 'avatar' ? path.join('img', name) : path.join('shots', name);

  try {
    await writeBoth(rel, buffer);
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `存图失败：${error.message}` });
    return;
  }

  log(`uploaded ${rel} (${Math.round(buffer.length / 1024)}KB)`);
  sendJson(res, 200, { ok: true, src: `./${rel.split(path.sep).join('/')}`, bytes: buffer.length });
};

const serveStatic = async (req, res, url) => {
  if (url.pathname === '/content.json') {
    try {
      const body = await fsp.readFile(CONTENT);
      res.writeHead(200, {
        'content-type': MIME['.json'],
        'cache-control': 'no-store',
        'content-length': body.length,
      });
      res.end(body);
    } catch {
      sendJson(res, 404, { ok: false, error: 'content.json 不存在' });
    }
    return;
  }

  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const target = path.join(DIST, rel);

  if (!target.startsWith(DIST)) {
    sendJson(res, 403, { ok: false, error: '越界路径' });
    return;
  }

  try {
    const stat = await fsp.stat(target);
    if (stat.isDirectory()) throw new Error('dir');

    const ext = path.extname(target).toLowerCase();
    const noStore = ext === '.html' || ext === '.json';

    res.writeHead(200, {
      'content-type': MIME[ext] ?? 'application/octet-stream',
      'cache-control': noStore ? 'no-store' : 'public, max-age=3600',
      'content-length': stat.size,
    });
    fs.createReadStream(target).pipe(res);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 — 先跑一次 npm run build');
  }
};

const server = http.createServer(async (req, res) => {
  const host = (req.headers.host ?? '').split(':')[0];
  if (host !== 'localhost' && host !== HOST) {
    res.writeHead(403).end('forbidden host');
    return;
  }

  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);

  try {
    if (url.pathname === '/api/ping') {
      sendJson(res, 200, { ok: true, editor: true });
      return;
    }

    if (url.pathname === '/api/content' && req.method === 'POST') {
      if (!(req.headers['content-type'] ?? '').includes('application/json')) {
        sendJson(res, 415, { ok: false, error: '要 application/json' });
        return;
      }
      await handleContent(req, res);
      return;
    }

    if (url.pathname === '/api/upload' && req.method === 'POST') {
      await handleUpload(req, res, url);
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      await serveStatic(req, res, url);
      return;
    }

    sendJson(res, 405, { ok: false, error: '不支持的方法' });
  } catch (error) {
    log('请求出错：', error.message);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: error.message });
  }
});

const start = async () => {
  await ensureDirs();

  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist/ 还没构建，先跑 npm run build');
    process.exit(1);
  }

  server.listen(PORT, HOST, () => {
    log('编辑服务已启动');
    log(`  编辑器   http://localhost:${PORT}/edit.html`);
    log(`  只读页   http://localhost:${PORT}/`);
    log('  Ctrl+C 结束；编辑内容会写回 public/content.json');
  });
};

void start();
