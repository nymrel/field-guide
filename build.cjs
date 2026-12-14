"use strict";
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const tools = require('./tools.json');
const book = require('./examples.cjs');
require('./core.js');
const origin = 'https://fieldguide.nymrel.com';
const repo = 'https://github.com/nymrel/field-guide';
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const tones=['#fce2a5','#dae6ff','#f8dfd1','#deeedb','#e8e1f5','#f9e8a9'];
const arrow='<span class="arrow" aria-hidden="true">→</span>';
const title='Nymrel Field Guide';
const summary='Six free tools to plan a shift, check closing times, compare bids, estimate labor, check posted hours and write a résumé bullet. No sign-in.';
const dist = path.join(__dirname,'dist');
const files={};
const put=(key,body)=>{files[key]=body;};
const link=t=>origin+(t?'/'+t.id+'/':'/');
const logo=(t,i)=>`<div class="line"><span class="tile" style="--tone:${tones[i]}"><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.art}</svg></span><span class="cap">${t.category}</span></div>`;
function page(t,main,isBook=false){
 const hd=isBook?book.title+' · '+title:t?t.title+' · '+title:title+' · Six free everyday tools';
 const description=isBook?book.description:t?t.summary+' '+t.lesson:summary;
 const url=isBook?origin+'/examples/':link(t);
 const preview=origin+'/share.png';
 const org={'@context':'https://schema.org','@type':'Organization','@id':'https://nymrel.com/#organization',name:'Nymrel',url:'https://nymrel.com/'};
 const site={'@context':'https://schema.org','@type':'WebSite','@id':origin+'/#website',name:title,url:link(),publisher:{'@id':org['@id']}};
 const data={'@context':'https://schema.org','@type':t?'WebApplication':'CollectionPage',name:isBook?book.title:t?t.title:title,url,description,isPartOf:{'@id':site['@id']},publisher:{'@id':org['@id']},image:preview,...(t?{applicationCategory:'UtilitiesApplication',operatingSystem:'Any',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}:{hasPart:tools.map(x=>({'@type':'WebApplication',name:x.title,url:link(x)}))})};
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(hd)}</title>
<meta name="description" content="${escape(description)}"><meta name="theme-color" content="#103f3b">
<link rel="canonical" href="${url}"><link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="stylesheet" href="/style.css">
<link rel="alternate" type="application/rss+xml" title="Nymrel Field Guide" href="/feed.xml"><link rel="alternate" type="application/json" href="/catalog.json">
<meta property="og:title" content="${escape(hd)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Nymrel Field Guide"><meta property="og:image" content="${preview}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Nymrel Field Guide, six free tools">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(hd)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${preview}"><meta name="twitter:image:alt" content="Nymrel Field Guide, six free tools">
<meta name="referrer" content="no-referrer"><script type="application/ld+json">${JSON.stringify(data)}</script>
<script type="application/ld+json">${JSON.stringify(site)}</script>
<script type="application/ld+json">${JSON.stringify(org)}</script>
${t?'<script defer src="/core.js"></script><script defer src="/client.js"></script>':'<script defer src="/examples.js"></script>'}</head>
<body><header><a class="brand" href="/"><img alt="" width="36" height="36" src="/icon.svg">Field Guide</a>${t||isBook?'<a href="/">All six tools</a>':'<a href="https://nymrel.com/">By Nymrel ↗</a>'}</header>
<main>${main}</main>
<footer><p>Free from <a href="https://nymrel.com/">Nymrel</a> · No account needed</p><div class="footlinks"><a href="/examples/">Examples</a><a href="/feed.xml">RSS</a><a href="/catalog.json">Tool data</a><a href="${repo}">Source</a><a href="${repo}/issues/new">Report a bug</a></div></footer></body></html>\n`;
}
put('index.html',page(null,`<div class="hero flex"><h1>Small decisions,<br><em>worked out.</em></h1><p>Pick a question. Try the example or use your own details. Your entries stay in this browser.</p></div>
<div class="grid">${tools.map((t,i)=>`<a class="card" href="/${t.id}/">${logo(t,i)}<h2>${t.title}</h2><p>${t.summary}</p><span class="end">${t.action} ${arrow}</span></a>`).join('')}</div>${book.feature(escape)}`));
put('examples/index.html',page(null,book.examples(escape),true));
for (const [i,t] of tools.entries()){
 const inputs=t.fields.map(([key,label,mode,sample])=>{
   const type=['date','time'].includes(mode)?mode:'text';
   const numeric=['numeric','decimal'].includes(mode);
   return `<label class="${mode==='text'?'full':''}">${escape(label)}<input autocomplete="off" name="${key}" type="${type}" ${numeric?'inputmode="'+mode+'"':''} ${type==='text'?'maxlength="120"':''} placeholder="${escape(sample)}" data-example="${escape(sample)}"></label>`;
 }).join('');
 put(t.id+'/index.html',page(t,`<div class="intro">${logo(t,i)}<h1>${t.title}</h1><p>${t.note}</p></div>
 <script id="cases" type="application/json">${book.encode(book.casesFor(t.id))}</script>
 <div class="split"><div><form id="work" class="panel" data-tool="${t.id}" autocomplete="off" novalidate>
 <noscript>Enable JavaScript to run this tool. The guide below works without it.</noscript>
 <fieldset disabled><div class="flex"><h2>Your details</h2><div class="inline"><button type="button" id="example">Try example</button><button type="button" id="clear">Clear</button></div></div>
 <div class="inputs">${inputs}</div>
 <button class="primary" type="submit">${t.action} ${arrow}</button></fieldset>
 <p role="alert" tabindex="-1" id="error"></p>
 <div id="out" tabindex="-1" role="region" aria-label="Result" hidden><h2 id="summary"></h2><p id="detail"></p><p id="next"></p><button type="button" id="save">Copy ${t.id==='skills'?'bullet':'result'}</button></div></form>
 <div class="share"><button id="link" type="button">Copy tool link</button><p id="status" role="status"></p><textarea id="manual" aria-label="Copy manually" readonly hidden></textarea></div></div>
 <aside><div class="panel tip"><h2>One thing to check</h2><p>${t.lesson}</p><a class="sub" href="${t.url}">${t.related} ↗</a></div>
 <p class="privacy">Entries stay in this tab. The tool link leaves them out. Clear your work before handing over a shared device.</p></aside></div>`));
}
const catalog=tools.map(({id,title,category,summary,fields,lesson,url})=>{
 const example=Object.fromEntries(fields.map(([k,,,v])=>[k,v]));
 return {id,title,category,summary,url:origin+'/'+id+'/',inputs:fields.map(([key,label,format])=>({key,label,format})),example,result:FieldCore.run(id,example),lesson,related:url};
});
put('catalog.json',JSON.stringify({name:title,description:summary,source:repo,interface:'Read-only index. No form inputs are accepted by this host. Run FieldCore.run(id, inputs) locally after loading core.js. All values are strings.',tools:catalog},null,2)+'\n');
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[null,...tools,{id:'examples'}].map(t=>'<url><loc>'+link(t)+'</loc></url>').join('\n')+'\n</urlset>\n');
put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
put('llms.txt','# '+title+'\n\n> '+summary+'\n\n## Tools\n\n'+tools.map(t=>'- ['+t.title+']('+link(t)+'): '+t.summary).join('\n')+'\n\n[Browse and print 26 worked examples]('+origin+'/examples/)\n\n## For agents\n\n- [Read-only catalog]('+origin+'/catalog.json): Input names and example results. No data upload endpoint.\n- [Source and tests]('+repo+')\n');
put('feed.xml','<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0"><channel><title>'+title+'</title><description>'+summary+'</description><link>'+link()+'</link>\n<item><title>26 worked examples</title><description>Try a fictional scenario or print a card.</description><link>'+origin+'/examples/</link><guid>'+origin+'/examples/</guid></item>\n'+catalog.map(t=>'<item><title>'+escape(t.title)+'</title><description>'+escape(t.summary+' '+t.lesson)+'</description><link>'+t.url+'</link><guid>'+t.url+'</guid></item>').join('\n')+'\n</channel></rss>\n');
for(const name of ['icon.svg','core.js','client.js','style.css','examples.js'])put(name,fs.readFileSync(path.join(__dirname,name),'utf8'));
put('share.png',Buffer.from(fs.readFileSync(path.join(__dirname,'share.png.base64'),'ascii'),'base64'));
const sha=text=>crypto.createHash('sha256').update(text).digest('hex');
const hashes=Object.fromEntries(Object.keys(files).sort().map(k=>[k,sha(files[k])]));
put('release.json',JSON.stringify({name:title,build:sha(JSON.stringify(hashes)),sha256:hashes},null,2)+'\n');
for(const [name,data] of Object.entries(files)){const dest=path.join(dist,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
console.log(Object.keys(files).length,'files',sha(JSON.stringify(hashes)));
