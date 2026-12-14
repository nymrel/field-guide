'use strict';
// Run after node build.cjs. Only the fixed paths below can trigger a request.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const origin = 'https://fieldguide.nymrel.com';
const routes = [
  '/', '/window/', '/handoff/', '/quotes/', '/scope/', '/facts/', '/skills/', '/examples/', '/examples.js',
  '/catalog.json', '/client.js', '/core.js', '/feed.xml', '/icon.svg', '/llms.txt',
  '/robots.txt', '/share.png', '/sitemap.xml', '/style.css', '/release.json',
];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function inventory() {
  const dir = path.join(__dirname, 'dist');
  const read = file => fs.readFileSync(path.join(dir, file));
  const entries = fs.readdirSync(dir, {recursive:true, withFileTypes:true});
  const files = new Set(entries.filter(e => e.isFile()).map(e =>
    path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join('/')));
  if (files.size !== routes.length || entries.some(e => !e.isDirectory() && !e.isFile()))
    throw Error('Unexpected dist inventory. Check the build and public routes.');
  const {build, sha256} = JSON.parse(read('release.json'));
  if (!sha256 || Object.keys(sha256).length !== routes.length - 1 || sha(JSON.stringify(sha256)) !== build)
    throw Error('Invalid local release.json build or file count');
  const jobs = routes.map(route => {
    const file = route.slice(1) + (route.endsWith('/') ? 'index.html' : '');
    if (!files.has(file)) throw Error('Missing local file ' + file);
    const bytes = read(file), digest = sha(bytes);
    if (file !== 'release.json' && sha256[file] !== digest) throw Error('Local SHA-256 mismatch for ' + file);
    return {route, digest, size:bytes.length};
  });
  return {build, jobs};
}

async function probe({route, digest, size}, request, sleep) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(1000 * attempt);
    const signal = AbortSignal.timeout(10000);
    try {
      const res = await request(origin + route, {method:'GET', redirect:'manual', signal});
      if (res.status !== 200) {
        await res.body?.cancel();
        if (attempt < 2 && ([408,425,429].includes(res.status) || res.status >= 500)) continue;
        return 'HTTP ' + res.status;
      }
      const hash = createHash('sha256');
      let count = 0;
      for await (const chunk of res.body) {
        count += chunk.byteLength;
        if (count > size) return 'response exceeds expected ' + size + ' bytes';
        hash.update(chunk);
      }
      const actual = hash.digest('hex');
      if (actual !== digest) return 'SHA-256 expected ' + digest.slice(0,16) + ', saw ' + actual.slice(0,16);
      return;
    } catch (err) {
      if (attempt === 2) return (signal.aborted ? 'timeout' : err.cause?.code || 'network error') + ' after 3 attempts';
    }
  }
}

async function checkLive(request = fetch, sleep = delay) {
  const {build, jobs} = inventory();
  const failures = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const job = jobs[next++];
      const problem = await probe(job, request, sleep);
      if (problem) failures.push(job.route + ' ' + problem);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  if (failures.length) throw Error(failures.sort().join('\n'));
  return 'PASS ' + origin + ' ' + jobs.length + ' files match SHA-256 build ' + build;
}

module.exports = checkLive;
if (require.main === module) checkLive().then(console.log, err => {
  console.error('Live check failed\n' + err.message);
  process.exitCode = 1;
});
