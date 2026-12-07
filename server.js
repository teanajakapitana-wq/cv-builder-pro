'use strict';

/**
 * CV Builder Pro — Zero-Dependency Node.js HTTP Server & Persistence API
 * Developed by Muhammad Ma'mun, S.Sos
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ATSEngine = require('./src/atsEngine');
const CVPresets = require('./src/presets');

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = process.env.CV_DATA_DIR || path.join(ROOT_DIR, 'data');
const STORE_FILE = path.join(DATA_DIR, 'cvs.json');

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB cap (supports optional profile photo Base64)
const MAX_STORED_CVS = 50;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const seedId = 'cv_default_01';
    const initial = [
      {
        id: seedId,
        updatedAt: new Date().toISOString(),
        cv: CVPresets.clonePreset('software_id')
      }
    ];
    atomicWriteJson(STORE_FILE, initial);
  }
}

function atomicWriteJson(filePath, data) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let aborted = false;

    req.on('data', chunk => {
      if (aborted) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        const err = new Error('Payload exceeds maximum allowed size (2 MB)');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      if (total === 0) return resolve({});
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text));
      } catch {
        const err = new Error('Invalid JSON request body');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', err => {
      if (!aborted) reject(err);
    });
  });
}

function serveStaticFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 404, { error: 'Resource not found' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
}

function createServer() {
  ensureStore();

  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const pathname = decodeURIComponent(urlObj.pathname);

      // API Routes
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          service: 'cv-builder-pro',
          version: '1.0.0',
          credit: "Developed by Muhammad Ma'mun, S.Sos"
        });
      }

      if (pathname === '/api/cvs' && req.method === 'GET') {
        const items = readStore();
        return sendJson(res, 200, { items });
      }

      if (pathname === '/api/cvs' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawId = typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(body.id)
          ? body.id
          : `cv_${crypto.randomBytes(6).toString('hex')}`;

        const sanitized = CVPresets.sanitizeCV(body.cv);
        const items = readStore();
        const existingIdx = items.findIndex(item => item.id === rawId);
        const record = {
          id: rawId,
          updatedAt: new Date().toISOString(),
          cv: sanitized
        };

        if (existingIdx >= 0) {
          items[existingIdx] = record;
        } else {
          if (items.length >= MAX_STORED_CVS) {
            return sendJson(res, 400, { error: `Maksimum ${MAX_STORED_CVS} versi CV tersimpan tercapai.` });
          }
          items.unshift(record);
        }

        atomicWriteJson(STORE_FILE, items);
        return sendJson(res, 200, { ok: true, record });
      }

      if (pathname.startsWith('/api/cvs/') && req.method === 'DELETE') {
        const targetId = pathname.slice('/api/cvs/'.length);
        if (!/^[a-zA-Z0-9_-]{3,64}$/.test(targetId)) {
          return sendJson(res, 400, { error: 'Invalid CV ID' });
        }
        const items = readStore();
        const filtered = items.filter(item => item.id !== targetId);
        if (filtered.length === items.length) {
          return sendJson(res, 404, { error: 'CV version not found' });
        }
        atomicWriteJson(STORE_FILE, filtered);
        return sendJson(res, 200, { ok: true, deletedId: targetId });
      }

      if (pathname === '/api/ats-audit' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const sanitized = CVPresets.sanitizeCV(body.cv);
        const jd = String(body.jobDescription || '').slice(0, 12000);
        const report = ATSEngine.evaluateCV(sanitized, jd);
        return sendJson(res, 200, report);
      }

      if (pathname === '/api/polish-bullet' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const text = String(body.text || '').slice(0, 500);
        const lang = body.lang === 'en' ? 'en' : 'id';
        if (!text.trim()) {
          return sendJson(res, 400, { error: 'Teks poin pengalaman tidak boleh kosong.' });
        }
        const polished = ATSEngine.polishBulletOffline(text, lang);
        return sendJson(res, 200, { original: text, polished, mode: 'deterministic-pro' });
      }

      // Shared browser UMD modules
      if (pathname === '/vendor/atsEngine.js' && req.method === 'GET') {
        return serveStaticFile(res, path.join(ROOT_DIR, 'src', 'atsEngine.js'));
      }
      if (pathname === '/vendor/presets.js' && req.method === 'GET') {
        return serveStaticFile(res, path.join(ROOT_DIR, 'src', 'presets.js'));
      }

      // Static files from public/
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { error: 'Method not allowed' });
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolved = path.resolve(PUBLIC_DIR, relPath);
      if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== path.join(PUBLIC_DIR, 'index.html')) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }

      return serveStaticFile(res, resolved);
    } catch (err) {
      const status = err.statusCode || 500;
      const safeMessage = status < 500 ? err.message : 'Internal server error';
      return sendJson(res, status, { error: safeMessage });
    }
  });
}

const defaultServer = createServer();
function appHandler(req, res) {
  defaultServer.emit('request', req, res);
}
appHandler.createServer = createServer;

if (require.main === module) {
  const portOrSocket = process.env.PORT || 3456;
  if (process.env.HOST && /^\d+$/.test(String(portOrSocket))) {
    defaultServer.listen(Number(portOrSocket), process.env.HOST, () => {
      console.log(`CV Builder Pro aktif di http://${process.env.HOST}:${portOrSocket}`);
    });
  } else {
    defaultServer.listen(portOrSocket, () => {
      console.log(`CV Builder Pro aktif di ${portOrSocket}`);
    });
  }
}

module.exports = appHandler;
