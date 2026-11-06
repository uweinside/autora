import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const probe = http.createServer();
probe.listen(5174, '127.0.0.1');
await once(probe, 'listening');
await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));

// Isolate credential checks from the developer's real Azure CLI session.
const cliDirectory = await mkdtemp(path.join(tmpdir(), 'autora-test-cli-'));
const cliPath = path.join(cliDirectory, process.platform === 'win32' ? 'az.cmd' : 'az');
const cliLog = path.join(cliDirectory, 'arguments.txt');
const token = JSON.stringify({
  accessToken: 'test-cli-token-not-a-real-credential',
  expiresOn: '2099-01-01 00:00:00.000000',
  tokenType: 'Bearer',
});
async function configureCli(authenticated) {
  const script = process.platform === 'win32'
    ? `@echo off\r\necho %*>>"${cliLog}"\r\n${authenticated ? `echo ${token}` : 'echo Please run az login to setup account. 1>&2\r\nexit /b 1'}\r\n`
    : `#!/bin/sh\nprintf '%s\\n' "$*" >> '${cliLog}'\n${authenticated ? `printf '%s\\n' '${token}'` : "echo 'Please run az login to setup account.' >&2\nexit 1"}\n`;
  await writeFile(cliPath, script, { mode: 0o700 });
}
await configureCli(true);

const child = spawn('dotnet', ['run', '--project', 'launcher\\ActivitySimulator.csproj',
  '--no-build', '--no-restore', '--', '--api-only', '--no-browser'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development',
    PATH: `${cliDirectory}${path.delimiter}${process.env.PATH}` },
});
let output = '';
child.stdout.on('data', data => { output += data; });
child.stderr.on('data', data => { output += data; });
const exited = new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('exit', code => resolve(code));
});
exited.catch(() => {});

async function post(path, body, extraHeaders = {}) {
  const response = await fetch(`http://localhost:5174/api/foundry/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Autora-Client': '1', ...extraHeaders },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

try {
  for (let attempt = 0; !output.includes('API only') && attempt < 150; attempt += 1) {
    if (child.exitCode !== null) throw new Error(output);
    await delay(100);
  }
  assert.match(output, /API only/, output);
  const invalid = { connectionId: '', industry: '', useCase: null, stakeholders: [] };
  let response = await post('generate', invalid, { Origin: 'http://localhost:5173' });
  assert.equal(response.status, 400);
  assert.equal(response.body.title, 'Invalid generation request');
  assert.equal((await post('generate', invalid, { Origin: 'https://untrusted.example' })).status, 403);
  assert.equal((await post('generate', invalid, { 'X-Autora-Client': '' })).status, 403);
  assert.equal((await post('generate', invalid, { 'Content-Type': 'text/plain' })).status, 403);
  assert.equal((await post('generate', invalid, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  response = await post('connect', { endpoint: 'https://localhost', deployment: 'x', tenantId: 'x' });
  assert.equal(response.status, 400);
  const settings = {
    endpoint: 'https://demo.openai.azure.com', deployment: 'demo-model',
    tenantId: '00000000-0000-0000-0000-000000000001',
  };
  response = await post('connect', settings);
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.ok(response.body.connectionId);
  assert.deepEqual(Object.keys(response.body), ['connectionId']);
  const connectionId = response.body.connectionId;
  const cliArguments = await readFile(cliLog, 'utf8');
  assert.match(cliArguments, /account get-access-token/);
  assert.match(cliArguments, /--resource "?https:\/\/cognitiveservices\.azure\.com/);
  assert.match(cliArguments, /--tenant "?00000000-0000-0000-0000-000000000001/);
  assert.doesNotMatch(cliArguments, /\blogin\b/);
  await configureCli(false);
  response = await post('connect', settings);
  assert.equal(response.status, 401);
  assert.equal(response.body.title, 'Azure CLI sign-in required');
  assert.match(response.body.detail, /az login --tenant/);
  // Generation must reacquire CLI tokens and fail before any model request if login expires.
  response = await post('generate', {
    connectionId, industry: 'Energy & Utilities', useCase: null,
    stakeholders: [{ key: 's1', displayName: 'Configured Sender' }],
  });
  assert.equal(response.status, 401);
  assert.equal(response.body.title, 'Azure CLI sign-in required');
  assert.ok((await readFile(cliLog, 'utf8')).trim().split(/\r?\n/).length >= 3);
  response = await post('generate', {
    connectionId: 'expired', industry: 'Energy & Utilities', useCase: null,
    stakeholders: [{ key: 's1', displayName: 'Configured Sender' }],
  });
  assert.equal(response.status, 401);
  const openapi = await fetch('http://localhost:5174/openapi/v1.json');
  assert.equal(openapi.status, 200);
  const document = await openapi.json();
  for (const route of ['/api/foundry/connect', '/api/foundry/generate']) {
    assert.ok(document.paths[route]?.post?.summary, route);
  }
  const connectionSchema = document.components.schemas.ConnectFoundryRequest;
  assert.deepEqual(Object.keys(connectionSchema.properties).sort(), ['deployment', 'endpoint', 'tenantId']);
  child.stdin.write('\n');
  assert.equal(await Promise.race([
    exited,
    delay(15000, undefined, { ref: false }).then(() => { throw new Error('API did not stop after Enter.'); }),
  ]), 0);
  console.log('Local Foundry API checks passed: mocked Azure CLI token acquisition/expiry, tenant/resource scopes, validation, same-origin protection, OpenAPI and graceful shutdown. No Azure or Graph calls.');
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    child.kill();
    await exited;
  }
  await rm(cliDirectory, { recursive: true, force: true });
}
