import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createPresentationServer, startPresentation } from '../scripts/serve-demo.mjs';

function get(port, pathname, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const outgoing = request({ host: '127.0.0.1', port, path: pathname, method, headers }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.once('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
    });
    outgoing.once('error', reject);
    outgoing.end();
  });
}

test('apresentação offline serve apenas os arquivos compilados e reutiliza o servidor', async (t) => {
  const workspace = await mkdtemp(path.join(tmpdir(), 'sisbiblio-static-'));
  const directory = path.join(workspace, 'docs');
  const source = 'console.log("biblioteca");'.repeat(200);
  await mkdir(path.join(directory, 'assets'), { recursive: true });
  await writeFile(path.join(directory, 'index.html'), '<!doctype html><title>SisBiblio</title>');
  await writeFile(path.join(directory, 'assets', 'index-ab12CD34.js'), source);
  await writeFile(path.join(workspace, 'secret.txt'), 'nao expor');
  const server = createPresentationServer({ directory });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  t.after(async () => {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections?.();
    await closed;
    assert.equal(path.dirname(path.resolve(workspace)), path.resolve(tmpdir()));
    await rm(workspace, { recursive: true, force: true });
  });

  await t.test('HTML e health respondem sem dependências, com MIME e cache corretos', async () => {
    const page = await get(port, '/');
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /^text\/html/);
    assert.equal(page.headers['cache-control'], 'no-cache');
    const health = await get(port, '/__sisbiblio_health');
    assert.equal(health.status, 200);
    const identity = JSON.parse(health.body);
    assert.equal(identity.app, 'sisbiblio');
    assert.equal(identity.mode, 'presentation');
    assert.match(identity.directoryId, /^[A-Za-z0-9_-]{43}$/);
    assert.ok(!health.body.toString().includes(directory));
  });

  await t.test('assets usam compressão, cache imutável, ETag e HEAD sem corpo', async () => {
    const asset = '/assets/index-ab12CD34.js';
    const encoded = await get(port, asset, { headers: { 'accept-encoding': 'br;q=0, gzip;q=1' } });
    assert.equal(encoded.status, 200);
    assert.equal(encoded.headers['content-encoding'], 'gzip');
    assert.match(encoded.headers['content-type'], /^text\/javascript/);
    assert.match(encoded.headers['cache-control'], /immutable/);
    assert.equal(gunzipSync(encoded.body).toString(), source);
    const cached = await get(port, asset, { headers: { 'accept-encoding': 'gzip', 'if-none-match': encoded.headers.etag } });
    assert.equal(cached.status, 304);
    assert.equal(cached.body.length, 0);
    const head = await get(port, asset, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(Number(head.headers['content-length']), Buffer.byteLength(source));
  });

  await t.test('nega traversal, caminhos codificados e hosts externos', async () => {
    for (const pathname of ['/../secret.txt', '/%2e%2e/secret.txt', '/%2e%2e%5csecret.txt']) {
      const response = await get(port, pathname);
      assert.equal(response.status, 403, pathname);
      assert.doesNotMatch(response.body.toString(), /nao expor/);
    }
    assert.equal((await get(port, '/%GG')).status, 400);
    assert.equal((await get(port, '/', { headers: { Host: 'external.invalid' } })).status, 403);
    assert.equal((await get(port, '/secret.txt')).status, 404);
    assert.equal((await get(port, '/', { method: 'POST' })).status, 405);
  });

  await t.test('nega links que apontam para fora da pasta compilada', async (subtest) => {
    try {
      await symlink(workspace, path.join(directory, 'outside'), process.platform === 'win32' ? 'junction' : 'dir');
    } catch (error) {
      if (['EPERM', 'EACCES'].includes(error.code)) { subtest.skip('O sistema não permite criar links para este teste.'); return; }
      throw error;
    }
    assert.equal((await get(port, '/outside/secret.txt')).status, 403);
  });

  await t.test('um segundo comando reutiliza a apresentação existente', async () => {
    const existing = await startPresentation({ directory, port, open: false });
    assert.equal(existing.reused, true);
    assert.equal(existing.server, null);
    assert.equal(existing.url, `http://127.0.0.1:${port}/`);
  });

  await t.test('não reutiliza uma apresentação servida de outra pasta', async () => {
    const otherDirectory = path.join(workspace, 'outra-copia', 'docs');
    await mkdir(otherDirectory, { recursive: true });
    await writeFile(path.join(otherDirectory, 'index.html'), '<!doctype html><title>Outra versão</title>');
    await assert.rejects(startPresentation({ directory: otherDirectory, port, open: false }), /Outra pasta do SisBiblio.*Encerre a apresentação anterior/);
    const page = await get(port, '/');
    assert.match(page.body.toString(), /<title>SisBiblio<\/title>/);
  });

  await t.test('não reutiliza a porta de outro aplicativo', async () => {
    const other = createServer((_request, response) => response.end('outro programa'));
    other.listen(0, '127.0.0.1');
    await once(other, 'listening');
    try {
      await assert.rejects(startPresentation({ directory, port: other.address().port, open: false }), /ocupada por outro programa/);
    } finally {
      const closed = once(other, 'close');
      other.close();
      other.closeAllConnections?.();
      await closed;
    }
  });
});
