'use strict';
// Build a Vercel files array from the checked artifacts, or verify a deployment file listing from stdin.
const fs=require('node:fs');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const base=__dirname+'/dist/';
const read=path=>fs.readFileSync(base+path);
const hash=(alg,data)=>crypto.createHash(alg).update(data).digest('hex');
const manifest=JSON.parse(read('release.json'));
assert.equal(hash('sha256',JSON.stringify(manifest.sha256)),manifest.build);
const payload=[], uids={};
for (const file of [...Object.keys(manifest.sha256),'release.json']){
  assert.match(file,/^(?:[a-z]+\/)?[a-z]+\.[a-z]+$/);
  const raw=read(file);
  if(file!=='release.json')assert.equal(hash('sha256',raw),manifest.sha256[file],file);
  const encoding=file.endsWith('.png')?'base64':'utf-8';
  payload.push({file,encoding,data:raw.toString(encoding)});
  uids[file]=hash('sha1',raw);
}
switch (process.argv[2]){
  case 'files': process.stdout.write(JSON.stringify(payload));break;
  case 'check':{
    const input=JSON.parse(fs.readFileSync(0,'utf8'));
    const rows=Array.isArray(input)?input:input.files;
    assert.equal(rows.length,payload.length);
    const indexed=Object.fromEntries(rows.map(({path,uid})=>[path.replace(/^src\//,''),uid]));
    assert.deepEqual(indexed,uids);
    console.log('Exact match',rows.length,'files',manifest.build);
    break;
  }
  default:console.log('Verified local release',payload.length,'files',manifest.build);
}
