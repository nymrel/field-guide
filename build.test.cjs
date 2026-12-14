const fs = require('node:fs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const hash = data => require('node:crypto').createHash('sha256').update(data).digest('hex');
const read = name => fs.readFileSync(__dirname+'/dist/'+name, 'utf8');
const release = JSON.parse(read('release.json'));
const catalog = JSON.parse(read('catalog.json'));
const home = read('index.html');
require('./core.js');
test('Release file inventory is reproducible', () => {
  assert.equal(hash(JSON.stringify(release.sha256)),release.build);
  for(const [file,h] of Object.entries(release.sha256))assert.equal(hash(fs.readFileSync(__dirname+'/dist/'+file)),h,file);
  assert.equal(Object.keys(release.sha256).length,19);
});
test('Six direct links and seven canonical URLs', () => {
  assert.equal(new Set(catalog.tools.map(t=>t.id)).size,6);
  assert.equal(read('sitemap.xml').match(/<loc>/g).length,8);
  assert.equal(read('feed.xml').match(/<item>/g).length,7);
  for (const t of catalog.tools) {
    assert.ok(home.includes('href="/'+t.id+'/"'));
    for(const file of ['feed.xml','sitemap.xml','llms.txt'])assert.ok(read(file).includes(t.url));
  }
});
for(const t of catalog.tools)test(t.id+' page has a local calculation and valid example', () => {
  const html=read(t.id+'/index.html');
  assert.ok(html.includes('rel="canonical" href="'+t.url+'"'));
  assert.equal((html.match(/<input /g)||[]).length,t.inputs.length);
  assert.ok(html.includes('fieldset disabled'));
  assert.ok(html.includes('href="'+t.related+'"'));
  const schema=JSON.parse(html.match(/ld\+json">([^<]+)</)[1]);
  assert.equal(schema.url,t.url);
  assert.equal(schema.offers.price,'0');
  assert.deepEqual(FieldCore.run(t.id,t.example),t.result);
  assert.ok(!html.includes(' action='));
});
test('No tracking, network submission or HTML interpolation in interactive code',()=>{
  for(const file of ['core.js','client.js'])assert.doesNotMatch(read(file),/\.innerHTML|\.outerHTML|\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|location\.search/);
});
test('Every link preview points to a real card and names the website and publisher',()=>{
  const card=fs.readFileSync(__dirname+'/dist/share.png');
  assert.equal(card.readUInt32BE(0),0x89504e47);
  assert.equal(card.readUInt32BE(16),1200);
  assert.equal(card.readUInt32BE(20),630);
  for(const page of [home,...catalog.tools.map(t=>read(t.id+'/index.html'))]){
    const schemas=Array.from(page.matchAll(/ld\+json">([^<]+)</g),m=>JSON.parse(m[1]));
    assert.equal(schemas[1]['@type'],'WebSite');
    assert.equal(schemas[2]['@type'],'Organization');
    assert.equal(schemas[0].isPartOf['@id'],schemas[1]['@id']);
    for(const name of ['og:image','twitter:image'])assert.ok(page.includes(name+'" content="https://fieldguide.nymrel.com/share.png"'));
    for(const name of ['twitter:title','twitter:description','og:title','og:description'])assert.ok(page.includes(name+'" content="'));
  }
});
test('26 public examples cover all six tools with unique headlines and input sets',()=>{
  const cases=require('./weeks.json');
  const examplePage=read('examples/index.html');
  assert.equal(cases.length,26);
  assert.equal(new Set(cases.map(x=>x.headline)).size,26);
  assert.equal(new Set(cases.map(x=>JSON.stringify(x.input))).size,26);
  for(const [i,c] of cases.entries()){
    assert.equal(c.id,catalog.tools[i%6].id);
    assert.ok(c.context&&c.takeaway&&FieldCore.run(c.id,c.input).detail);
    assert.ok(examplePage.includes('href="/'+c.id+'/#case-'+(i+1)+'"'));
  }
  assert.ok(examplePage.includes('rel="canonical" href="https://fieldguide.nymrel.com/examples/"'));
  assert.ok(read('sitemap.xml').includes('/examples/'));
});
