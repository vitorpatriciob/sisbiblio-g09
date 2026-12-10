import { createHash } from 'node:crypto';
import { createServer, get } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { openBrowser } from './open-browser.mjs';

const compressBrotli = promisify(brotliCompress);
const compressGzip = promisify(gzip);
const defaultDirectory = fileURLToPath(new URL('../docs/', import.meta.url));
const host = '127.0.0.1';
const healthPath = '/__sisbiblio_health';
const health = { app: 'sisbiblio', mode: 'presentation' };
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8',
};

function directoryId(canonicalDirectory) {
  const normalized = process.platform === 'win32' ? canonicalDirectory.toLowerCase() : canonicalDirectory;
  return createHash('sha256').update(normalized).digest('base64url');
}

function isWithin(directory, filename) {
  const relative = path.relative(directory, filename);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function preferredEncoding(header = '') {
  const qualities = new Map(String(header).split(',').map((part) => {
    const [name, ...parameters] = part.trim().toLowerCase().split(';');
    const quality = parameters.find((parameter) => parameter.trim().startsWith('q='));
    const value = quality ? Number(quality.trim().slice(2)) : 1;
    return [name, Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0];
  }));
  const quality = (encoding) => qualities.get(encoding) ?? qualities.get('*') ?? 0;
  if (quality('br') > 0 && quality('br') >= quality('gzip')) return 'br';
  return quality('gzip') > 0 ? 'gzip' : null;
}

function etag(body) {
  return `"${createHash('sha256').update(body).digest('base64url')}"`;
}

function reply(response, status, body = '') {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
}

// This server deliberately serves only the compiled presentation directory.
export function createPresentationServer({ directory = defaultDirectory } = {}) {
  const root = path.resolve(directory);
  let canonicalRoot;
  const cache = new Map();

  const server = createServer(async (request, response) => {
    try {
      const authority = new URL(`http://${request.headers.host}`);
      if (!['localhost', host].includes(authority.hostname)) {
        reply(response, 403, 'Acesso permitido somente neste computador.');
        return;
      }
      if (!['GET', 'HEAD'].includes(request.method)) {
        response.setHeader('Allow', 'GET, HEAD');
        reply(response, 405, 'Método não permitido.');
        return;
      }

      let pathname;
      try {
        pathname = decodeURIComponent((request.url || '/').split(/[?#]/, 1)[0]);
      } catch {
        reply(response, 400, 'Endereço inválido.');
        return;
      }
      if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') ||
          pathname.split('/').includes('..')) {
        reply(response, 403, 'Acesso não permitido.');
        return;
      }
      if (pathname === healthPath) {
        canonicalRoot ??= await realpath(root);
        const body = JSON.stringify({ ...health, directoryId: directoryId(canonicalRoot) });
        response.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Length': Buffer.byteLength(body),
        });
        response.end(request.method === 'HEAD' ? undefined : body);
        return;
      }

      const filename = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
      if (!isWithin(root, filename)) {
        reply(response, 403, 'Acesso não permitido.');
        return;
      }
      canonicalRoot ??= await realpath(root);
      const canonicalFilename = await realpath(filename);
      if (!isWithin(canonicalRoot, canonicalFilename)) {
        reply(response, 403, 'Acesso não permitido.');
        return;
      }
      const info = await stat(canonicalFilename);
      if (!info.isFile()) {
        reply(response, 404, 'Arquivo não encontrado.');
        return;
      }

      let entry = cache.get(canonicalFilename);
      if (!entry || entry.modified !== info.mtimeMs || entry.size !== info.size) {
        const body = await readFile(canonicalFilename);
        entry = { modified: info.mtimeMs, size: info.size, body, variants: new Map() };
        entry.variants.set(null, Promise.resolve({ body, etag: etag(body) }));
        cache.set(canonicalFilename, entry);
      }
      const type = mimeTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream';
      const compressible = entry.size >= 1024 && /^(text\/|application\/(json|javascript)|image\/svg)/.test(type);
      const encoding = compressible ? preferredEncoding(request.headers['accept-encoding']) : null;
      if (!entry.variants.has(encoding)) {
        entry.variants.set(encoding, (async () => {
          const body = encoding === 'br'
            ? await compressBrotli(entry.body, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
            : await compressGzip(entry.body, { level: 6 });
          return { body, etag: etag(body) };
        })());
      }
      const variant = await entry.variants.get(encoding);
      const immutable = /^\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.[A-Za-z0-9]+$/.test(pathname);
      const headers = {
        'Content-Type': type,
        'Content-Length': variant.body.length,
        'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'ETag': variant.etag,
        'Last-Modified': info.mtime.toUTCString(),
      };
      if (compressible) headers.Vary = 'Accept-Encoding';
      if (encoding) headers['Content-Encoding'] = encoding;
      const matches = String(request.headers['if-none-match'] || '').split(',')
        .some((value) => value.trim() === '*' || value.trim().replace(/^W\//, '') === variant.etag);
      if (matches) {
        response.writeHead(304, headers);
        response.end();
        return;
      }
      response.writeHead(200, headers);
      response.end(request.method === 'HEAD' ? undefined : variant.body);
    } catch (error) {
      if (['ENOENT', 'ENOTDIR'].includes(error.code)) reply(response, 404, 'Arquivo não encontrado.');
      else if (['EACCES', 'EPERM'].includes(error.code)) reply(response, 403, 'Acesso não permitido.');
      else {
        console.error('Não foi possível servir a apresentação:', error.message);
        reply(response, 500, 'Não foi possível abrir este arquivo.');
      }
    }
  });
  server.on('clientError', (_error, socket) => socket.destroy());
  return server;
}

function runningPresentation(port) {
  return new Promise((resolve) => {
    let deadline;
    const finish = (result) => { clearTimeout(deadline); resolve(result); };
    const request = get({ host, port, path: healthPath, timeout: 1000 }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
        if (body.length > 4096) { finish(false); request.destroy(); }
      });
      response.once('end', () => {
        try {
          const existing = JSON.parse(body);
          finish(response.statusCode === 200 && existing.app === health.app && existing.mode === health.mode ? existing : null);
        } catch { finish(false); }
      });
      response.once('error', () => finish(false));
    });
    deadline = setTimeout(() => { finish(false); request.destroy(); }, 1000);
    request.once('timeout', () => request.destroy());
    request.once('error', () => finish(false));
  });
}

export async function startPresentation({ directory = defaultDirectory, port = 5173, open = true } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('A porta deve ser um número entre 1 e 65535.');
  let canonicalDirectory;
  try {
    if (!(await stat(path.join(directory, 'index.html'))).isFile()) throw new Error('missing');
    canonicalDirectory = await realpath(directory);
  } catch {
    throw new Error('A apresentação compilada não foi encontrada em docs/. Baixe o projeto completo ou execute npm run build:demo.');
  }
  const server = createPresentationServer({ directory });
  let reused = false;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
  } catch (error) {
    if (error.code !== 'EADDRINUSE') throw error;
    const existing = await runningPresentation(port);
    if (!existing) {
      throw new Error(`A porta ${port} está ocupada por outro programa. Encerre esse programa ou defina SISBIBLIO_PORT com outra porta.`);
    }
    if (existing.directoryId !== directoryId(canonicalDirectory)) {
      throw new Error(`Outra pasta do SisBiblio já está usando a porta ${port}. Encerre a apresentação anterior com Ctrl+C antes de abrir esta cópia, ou defina SISBIBLIO_PORT com outra porta.`);
    }
    reused = true;
  }
  const actualPort = reused ? port : server.address().port;
  const url = `http://${host}:${actualPort}/`;
  if (open && !await openBrowser(url)) console.log(`Abra este endereço no navegador: ${url}`);
  return { server: reused ? null : server, url, reused };
}

async function main() {
  const rawPort = process.env.SISBIBLIO_PORT || '5173';
  if (!/^\d+$/.test(rawPort) || Number(rawPort) < 1 || Number(rawPort) > 65535) {
    throw new Error('SISBIBLIO_PORT deve ser um número entre 1 e 65535.');
  }
  const startedAt = performance.now();
  const { server, url, reused } = await startPresentation({
    port: Number(rawPort), open: !process.argv.includes('--no-open'),
  });
  console.log(`\nSisBiblio: ${url}`);
  console.log(reused ? 'A apresentação já estava aberta. Reutilizando a execução existente.'
    : `Apresentação pronta em ${Math.round(performance.now() - startedAt)} ms. Mantenha este terminal aberto; use Ctrl+C para encerrar.`);
  console.log('Modo apresentação offline: os dados ficam salvos neste navegador.\n');
  if (!server) return;
  const stop = () => {
    server.close(() => { process.exitCode = 0; });
    server.closeAllConnections?.();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Não foi possível iniciar o SisBiblio: ${error.message}`);
    process.exitCode = 1;
  });
}
