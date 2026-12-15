import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.md': 'text/markdown; charset=utf-8',
  '.lean': 'text/plain; charset=utf-8',
};

/**
 * Parse Netlify-style `_redirects` file.
 * Supports:
 *  - `#` comments and blank lines
 *  - exact routes (`/a /b 301`)
 *  - trailing-slash targets (`/a.html /b/ 301`)
 *  - `301`, `302`, `308`, `200`, etc.
 *  - `!` force rules (`301!`, `200!`)
 *  - `:splat` wildcard rewrites (`/sections/* /alpha/sections/:splat 301`)
 */
export function parseRedirects(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  const rules = [];
  for (const lineRaw of raw.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2) continue;
    const [from, to, statusToken = '301'] = parts;
    const force = statusToken.endsWith('!');
    const parsedStatus = parseInt(statusToken.replace(/!$/, ''), 10);
    const status = Number.isFinite(parsedStatus) ? parsedStatus : 301;
    rules.push({ from, to, status, force, raw: line });
  }
  return rules;
}

export function applyRedirectPattern(rule, pathname) {
  if (!rule.from.includes('*')) {
    if (rule.from === pathname) return rule.to;
    return null;
  }
  const starIdx = rule.from.indexOf('*');
  const prefix = rule.from.slice(0, starIdx);
  const suffix = rule.from.slice(starIdx + 1);
  if (
    pathname.startsWith(prefix) &&
    pathname.endsWith(suffix) &&
    pathname.length >= prefix.length + suffix.length
  ) {
    const splat = pathname.slice(prefix.length, pathname.length - suffix.length);
    return rule.to.replace(/:splat/g, splat);
  }
  return null;
}

export function matchRedirect(rules, pathname, { forcedOnly = false } = {}) {
  for (const rule of rules) {
    if (forcedOnly && !rule.force) continue;
    if (!forcedOnly && rule.force) continue;
    const target = applyRedirectPattern(rule, pathname);
    if (target !== null) {
      return { rule, location: target, status: rule.status };
    }
  }
  return null;
}

function resolveConfinedFile(realRoot, urlPathname) {
  // Collapse multiple slashes and normalize POSIX path
  const collapsed = urlPathname.replace(/\/{2,}/g, '/');
  const norm = path.posix.normalize(collapsed.startsWith('/') ? collapsed : '/' + collapsed);
  // Join strictly inside realRoot
  const rel = norm.replace(/^\/+/, '');
  const candidate = path.resolve(realRoot, rel);
  if (candidate !== realRoot && !candidate.startsWith(realRoot + path.sep)) {
    return { error: 403 };
  }

  let targetPath = candidate;
  if (fs.existsSync(targetPath)) {
    const stat = fs.statSync(targetPath);
    if (stat.isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    }
  } else if (norm.endsWith('/')) {
    targetPath = path.join(targetPath, 'index.html');
  }

  if (!fs.existsSync(targetPath)) {
    return { notFound: true };
  }

  const realTarget = fs.realpathSync(targetPath);
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    return { error: 403 };
  }

  const finalStat = fs.statSync(realTarget);
  if (!finalStat.isFile()) {
    return { notFound: true };
  }

  return { filePath: realTarget };
}

export async function startServer(targetDir) {
  if (!fs.existsSync(targetDir)) {
    throw new Error(`Target directory does not exist: ${targetDir}`);
  }
  const realRoot = fs.realpathSync(targetDir);
  const redirectsPath = path.join(realRoot, '_redirects');
  const redirects = parseRedirects(redirectsPath);

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname;
      try {
        pathname = decodeURIComponent(reqUrl.pathname);
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad Request: malformed URI');
        return;
      }

      if (pathname.includes('\0')) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad Request');
        return;
      }

      // 1. Forced _redirects rules take precedence over static files
      const forcedMatch = matchRedirect(redirects, pathname, { forcedOnly: true });
      if (forcedMatch) {
        if (forcedMatch.status === 200) {
          // Internal rewrite
          const resolved = resolveConfinedFile(realRoot, forcedMatch.location);
          if (resolved.filePath) {
            const ext = path.extname(resolved.filePath).toLowerCase();
            res.writeHead(200, {
              'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
              'Cache-Control': 'no-store',
            });
            fs.createReadStream(resolved.filePath).pipe(res);
            return;
          }
        } else {
          res.writeHead(forcedMatch.status, {
            Location: forcedMatch.location,
            'Cache-Control': 'no-store',
          });
          res.end();
          return;
        }
      }

      // 2. Static file resolution (confined to realRoot)
      const resolved = resolveConfinedFile(realRoot, pathname);
      if (resolved.error) {
        res.writeHead(resolved.error, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }
      if (resolved.filePath) {
        const ext = path.extname(resolved.filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        fs.createReadStream(resolved.filePath).pipe(res);
        return;
      }

      // 3. Non-forced _redirects rules
      const normalMatch = matchRedirect(redirects, pathname, { forcedOnly: false });
      if (normalMatch) {
        if (normalMatch.status === 200) {
          const rw = resolveConfinedFile(realRoot, normalMatch.location);
          if (rw.filePath) {
            const ext = path.extname(rw.filePath).toLowerCase();
            res.writeHead(200, {
              'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
              'Cache-Control': 'no-store',
            });
            fs.createReadStream(rw.filePath).pipe(res);
            return;
          }
        } else {
          res.writeHead(normalMatch.status, {
            Location: normalMatch.location,
            'Cache-Control': 'no-store',
          });
          res.end();
          return;
        }
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Internal Server Error: ${err.message}`);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    server,
    port,
    baseUrl,
    realRoot,
    redirects,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}
