#!/usr/bin/env node
/**
 * Lightweight zero-dependency static server to preview `dashboard/` locally.
 * Usage: npm run dashboard:preview
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT || 4173);
const DASHBOARD_DIR = path.resolve(process.cwd(), 'dashboard');
const REPORT_DIR = path.resolve(process.cwd(), 'playwright-report');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function resolveFile(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);

  if (cleanPath.startsWith('/report/') || cleanPath === '/report') {
    const sub = cleanPath.replace(/^\/report\/?/, '') || 'index.html';
    const candidate = path.resolve(REPORT_DIR, sub);
    if (candidate.startsWith(REPORT_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
    return null;
  }

  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const candidate = path.resolve(DASHBOARD_DIR, rel);
  if (!candidate.startsWith(DASHBOARD_DIR)) return null;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  return null;
}

const server = http.createServer((req, res) => {
  const filePath = resolveFile(req.url || '/');
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Playwright QA Dashboard preview running at http://localhost:${PORT} (and http://127.0.0.1:${PORT})`);
});
