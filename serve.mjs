import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8'
};

const MAX_CAPTION_BYTES = 512 * 1024;
const CAPTIONS_PATH = path.join(__dirname, 'assets', 'personal', 'scrapbook_captions.json');

function sanitizeCaptionsPayload(raw) {
  const clean = { photos: {}, pages: {} };
  if (!raw || typeof raw !== 'object') return clean;
  if (raw.photos && typeof raw.photos === 'object') {
    for (const [k, v] of Object.entries(raw.photos)) {
      const key = String(k || '').split('?')[0].trim();
      if (!key || !v || typeof v !== 'object') continue;
      const item = {};
      if (typeof v.stamp === 'string') item.stamp = v.stamp;
      if (typeof v.label === 'string') item.label = v.label;
      if (typeof v.caption === 'string') item.caption = v.caption;
      if (Object.keys(item).length > 0) clean.photos[key] = item;
    }
  }
  if (raw.pages && typeof raw.pages === 'object') {
    for (const [k, v] of Object.entries(raw.pages)) {
      const key = String(k || '').trim();
      if (!key || !v || typeof v !== 'object') continue;
      const item = {};
      if (typeof v.headerLabel === 'string') item.headerLabel = v.headerLabel;
      if (Array.isArray(v.lines)) {
        item.lines = v.lines.filter((l) => typeof l === 'string');
      }
      if (Object.keys(item).length > 0) clean.pages[key] = item;
    }
  }
  return clean;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/scrapbook-captions' && req.method === 'POST') {
    let body = '';
    let size = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_CAPTION_BYTES) {
        aborted = true;
        res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Payload too large' }));
        req.destroy();
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const parsed = JSON.parse(body || '{}');
        const clean = sanitizeCaptionsPayload(parsed);
        fs.mkdirSync(path.dirname(CAPTIONS_PATH), { recursive: true });
        fs.writeFileSync(CAPTIONS_PATH, JSON.stringify(clean, null, 2) + '\n', 'utf8');
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(
          JSON.stringify({
            ok: true,
            photos: Object.keys(clean.photos).length,
            pages: Object.keys(clean.pages).length
          })
        );
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  let relPath = decodeURIComponent(urlPath);
  if (relPath === '/') relPath = '/index.html';

  const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(__dirname, safePath);

  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const total = stats.size;
    const range = req.headers.range;

    if (range && total > 0) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (m) {
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Cache-Control': 'no-store, no-cache, must-revalidate'
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fs.createReadStream(fullPath, { start, end });
        stream.on('error', () => {
          if (!res.headersSent) res.writeHead(500);
          res.end();
        });
        stream.pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': total,
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(fullPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Birthday Time Capsule server running at http://${HOST}:${PORT}`);
});
