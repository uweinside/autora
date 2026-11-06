import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

assert.equal(process.platform, 'win32', 'The portable package test requires Windows.');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const archive = path.resolve('release', `autora-activity-simulator-${version}-win-x64.zip`);
const directory = await mkdtemp(path.join(tmpdir(), 'autora-package-test-'));
const children = [];

function launch() {
  const child = spawn(path.join(directory, 'AutoraActivitySimulator.exe'), ['--no-browser'], {
    cwd: tmpdir(),
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', data => { output += data; });
  child.stderr.on('data', data => { output += data; });
  const exited = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
  // Attach a handler immediately so a spawn failure cannot become unhandled.
  exited.catch(() => {});
  const instance = { child, exited, output: () => output };
  children.push(instance);
  return instance;
}

function request(url = '/', method = 'GET', host = 'localhost:5173', headers = {}, body) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      hostname: '127.0.0.1', port: 5173, path: url, method, headers: { Host: host, ...headers },
    }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
      response.on('error', reject);
    });
    request.setTimeout(2000, () => request.destroy(new Error('HTTP request timed out.')));
    request.on('error', reject);
    request.end(body);
  });
}

try {
  const probe = http.createServer();
  probe.listen(5173, '127.0.0.1');
  await once(probe, 'listening');
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));

  execFileSync('powershell.exe', ['-NoProfile', '-Command',
    'Expand-Archive -LiteralPath $env:AUTORA_TEST_ARCHIVE -DestinationPath $env:AUTORA_TEST_DIRECTORY'], {
    env: { ...process.env, AUTORA_TEST_ARCHIVE: archive, AUTORA_TEST_DIRECTORY: directory },
    stdio: 'inherit',
  });
  const server = launch();
  let ready = false;
  for (let attempt = 0; attempt < 150; attempt += 1) {
    if (server.child.exitCode !== null) throw new Error(server.output());
    if (server.output().includes('Autora Activity Simulator is running at')) {
      ready = true;
      break;
    }
    await delay(200);
  }
  assert.ok(ready, `Launcher did not become ready:\n${server.output()}`);

  const index = await request();
  assert.equal(index.status, 200);
  assert.match(index.body, /<title>Autora Activity Simulator<\/title>/);
  assert.match(index.headers['content-type'], /text\/html/);
  assert.equal(index.headers['cache-control'], 'no-store');
  const assets = [...index.body.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1]);
  assert.ok(assets.some(asset => asset.endsWith('.js')));
  assert.ok(assets.some(asset => asset.endsWith('.css')));
  for (const asset of assets) {
    const response = await request(asset);
    assert.equal(response.status, 200, asset);
    assert.ok(response.body.length > 0, asset);
    assert.match(response.headers['content-type'], asset.endsWith('.js') ? /javascript/ : /text\/css/);
    const head = await request(asset, 'HEAD');
    assert.equal(head.status, 200, asset);
    assert.equal(head.body, '');
  }
  assert.equal((await request('/missing.js')).status, 404);
  assert.equal((await request('/package.json')).status, 404);
  assert.equal((await request('/../README.txt')).status, 404);
  assert.equal((await request('/', 'POST')).status, 405);
  assert.equal((await request('/', 'GET', 'untrusted.example:5173')).status, 400);
  const invalidGeneration = JSON.stringify({ connectionId: '', industry: '', useCase: null, stakeholders: [] });
  const apiHeaders = { 'Content-Type': 'application/json', 'X-Autora-Client': '1', Origin: 'http://localhost:5173' };
  const invalid = await request('/api/foundry/generate', 'POST', 'localhost:5173', apiHeaders, invalidGeneration);
  assert.equal(invalid.status, 400);
  assert.equal(JSON.parse(invalid.body).title, 'Invalid generation request');
  assert.equal((await request('/api/foundry/generate', 'POST', 'localhost:5173',
    { ...apiHeaders, Origin: 'https://untrusted.example' }, invalidGeneration)).status, 403);
  assert.equal((await request('/api/foundry/generate', 'POST', 'localhost:5173',
    { ...apiHeaders, 'X-Autora-Client': '' }, invalidGeneration)).status, 403);

  const conflict = launch();
  const result = await Promise.race([
    conflict.exited,
    delay(15000, undefined, { ref: false }).then(() => { throw new Error('Second instance did not exit on port conflict.'); }),
  ]);
  assert.equal(result.code, 1, conflict.output());
  assert.match(conflict.output(), /Could not start Autora Activity Simulator/);
  assert.match(conflict.output(), /port 5173 is already in use/);
  assert.equal((await request()).status, 200, 'First instance must remain available.');
  server.child.stdin.write('\n');
  const shutdown = await Promise.race([
    server.exited,
    delay(15000, undefined, { ref: false }).then(() => { throw new Error('Launcher did not stop after Enter.'); }),
  ]);
  assert.equal(shutdown.code, 0, server.output());
  const afterShutdown = http.createServer();
  afterShutdown.listen(5173, '127.0.0.1');
  await once(afterShutdown, 'listening');
  await new Promise((resolve, reject) => afterShutdown.close(error => error ? reject(error) : resolve()));
  console.log('Portable ZIP checks passed: extracted launcher, HTML/assets, HEAD, missing files, host restriction, Foundry API validation/origin protection, port conflict, and graceful shutdown releasing the port.');
} finally {
  for (const instance of children) {
    if (instance.child.exitCode === null && instance.child.signalCode === null) {
      instance.child.kill();
      await instance.exited;
    }
  }
  await rm(directory, { recursive: true, force: true });
}
