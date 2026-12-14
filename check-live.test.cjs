'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const checkLive = require('./check-live.cjs');
const origin = 'https://fieldguide.nymrel.com';
const original = file => fs.readFileSync(__dirname + '/dist/' + file);

function mock(override = () => {}) {
  const calls = [], delays = [];
  let active = 0, peak = 0;
  async function request(url, options) {
    const route = new URL(url).pathname;
    calls.push({url, options});
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    --active;
    const file = route.slice(1) + (route.endsWith('/') ? 'index.html' : '');
    return override(route) ?? new Response(original(file));
  }
  return {calls, delays, peak:() => peak, run:() => checkLive(request, async ms => delays.push(ms))};
}

test('PASS checks all 20 raw files including release.json at clean URLs with at most 3 workers', async () => {
  const m = mock();
  const release = JSON.parse(original('release.json'));
  assert.equal(await m.run(), 'PASS ' + origin + ' 20 files match SHA-256 build ' + release.build);
  const expected = [...Object.keys(release.sha256),'release.json'].map(f => origin + '/' + f.replace(/index\.html$/, ''));
  assert.deepEqual(m.calls.map(c => c.url).sort(), expected.sort());
  assert.ok(m.peak() > 1 && m.peak() <= 3);
  for (const {options} of m.calls) {
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'manual');
    assert.ok(options.signal instanceof AbortSignal);
  }
});

test('Same-size binary change and modified live manifest both fail without trusting remote paths', async () => {
  const image = original('share.png');
  image[24] ^= 1;
  const m = mock(route => {
    if (route === '/share.png') return new Response(image);
    if (route === '/release.json') return new Response('{"sha256":{"https://example.org/":"x"}}');
  });
  await assert.rejects(m.run(), /release\.json SHA-256.*\n\/share\.png SHA-256/);
  assert.equal(m.calls.length, 20);
  assert.ok(m.calls.every(({url}) => url.startsWith(origin + '/')));
});

test('A transient network failure then 503 recovers on the second retry', async () => {
  let tries = 0;
  const m = mock(route => {
    if (route !== '/window/') return;
    if (++tries === 1) throw new TypeError('fetch failed');
    if (tries === 2) return new Response(null,{status:503});
  });
  await m.run();
  assert.equal(tries, 3);
  assert.deepEqual(m.delays,[1000,2000]);
});

test('Persistent errors stop after two retries and redirects are never followed', async () => {
  const m = mock(route => {
    if (route === '/facts/') return Response.redirect('https://example.org/', 302);
    if (route === '/scope/') return new Response(null,{status:429});
    if (route === '/skills/') throw new TypeError('fetch failed');
  });
  await assert.rejects(m.run(), /facts\/ HTTP 302\n\/scope\/ HTTP 429\n\/skills\/ network error after 3 attempts/);
  assert.equal(m.calls.length, 24);
  assert.equal(m.calls.filter(({url}) => url === origin + '/facts/').length, 1);
  assert.ok(m.calls.every(({url}) => url.startsWith(origin + '/')));
});
