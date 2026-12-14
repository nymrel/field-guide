const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const read=p=>fs.readFileSync(__dirname+'/dist/'+p,'utf8');
const expected={skills:'Résumé draft',handoff:'30 minutes in parallel',window:'5 minutes short',quotes:'Bid B is $150.00 lower',scope:'$1,138.50 estimated labor',facts:'Hours differ. Check both sources.'};
const flush=()=>new Promise(r=>setImmediate(r));
function launch(id,hash=''){
 const errors=[];
 const vc = new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(read(id+'/index.html'),{url:'https://fieldguide.nymrel.com/'+id+'/?id=sensitive'+hash,runScripts:'outside-only',virtualConsole:vc});
 const w=dom.window,d=w.document,q=id=>d.getElementById(id);
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.eval(read('core.js'));w.eval(read('client.js'));
 const submit=()=>d.querySelector('[type=submit]').click();
 const input=(name,v)=>{const el=d.querySelector('[name='+name+']');el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}))};
 return {w,d,q,submit,input,errors};
}
(async()=>{
for(const [id,exp] of Object.entries(expected)){
 const {w,d,q,submit,input,errors}=launch(id);
 const fields=[...d.querySelectorAll('input')];
 assert.equal(d.querySelector('fieldset').disabled,false);assert.ok(q('out').hidden);
 submit();if(id==='facts') assert.equal(q('summary').textContent,'Hours unknown');else assert.ok(q('error').textContent);
 q('example').click();assert.equal(q('summary').textContent,exp);assert.equal(q('out').hidden,false);
 assert.equal(q('error').textContent,'');
 q('clear').click();assert.ok(q('out').hidden);assert.ok(fields.every(e=>!e.value));assert.equal(d.activeElement,fields[0]);
 for(const f of fields)input(f.name,f.dataset.example);
 submit();assert.equal(q('summary').textContent,exp);
 input(fields[0].name,'');assert.ok(q('out').hidden);assert.equal(q('detail').textContent,'');
 q('example').click();
 let copied='';const details=q('detail').textContent;
 const result=id==='skills'?details:[exp,details,q('next').textContent].join('\n');
 q('save').click();await flush();let fallback=!q('manual').hidden&&q('manual').value===result;
 q('link').click();await flush();let fallbackLink=!q('manual').hidden&&q('manual').value==='https://fieldguide.nymrel.com/'+id+'/';
 w.navigator.clipboard={writeText:async v=>{copied=v}};
 q('save').click();await flush();assert.equal(copied,result);
 q('link').click();await flush();assert.equal(copied,'https://fieldguide.nymrel.com/'+id+'/');
 w.navigator.clipboard={writeText:async()=>{throw Error('blocked')}};
 q('save').click();await flush();assert.equal(q('manual').value,result);assert.ok(!q('manual').hidden);
 q('clear').click();assert.ok(q('manual').hidden);assert.equal(q('manual').value,'');
 if(id==='skills'){
   q('example').click();input('task','<b>note</b> & " hi');submit();
   assert.equal(q('detail').childElementCount,0);assert.ok(q('detail').textContent.includes('<b>note</b>'));
 }
 q('example').click();let failLater;
 w.navigator.clipboard={writeText:()=>new Promise((resolve,reject)=>{failLater=reject})};
 q('save').click();q('clear').click();failLater(new Error('late reject'));await flush();
 const stale=!q('manual').hidden && q('manual').value===result;
 assert.ok(fallback && fallbackLink);assert.equal(stale,false);assert.deepEqual(errors,[]);
 console.log('Passed',id);
 w.close();
}
const weeks=require('./weeks.json');
const cards=new JSDOM(read('examples/index.html'),{runScripts:'outside-only'});
const doc=cards.window.document;
cards.window.eval(read('examples.js'));
assert.equal(doc.querySelectorAll('.example').length,26);
let printed=0;
cards.window.print=()=>{assert.equal(doc.querySelectorAll('article.selected').length,1);printed++};
for(const [i,row] of weeks.entries()){
 const anchor='#case-'+(i+1), card=doc.querySelector(anchor);
 assert.equal(card.querySelector('a').getAttribute('href'),'/'+row.id+'/'+anchor);
 const {w,d,q,errors}=launch(row.id,anchor);
 assert.equal(q('out').hidden,false);
 assert.equal(q('summary').textContent,card.querySelector('strong').textContent);
 assert.equal(q('detail').textContent,card.querySelector('.worked p').textContent);
 for(const el of d.querySelectorAll('input'))assert.equal(el.value,row.input[el.name]);
 q('clear').click();assert.ok(q('out').hidden);assert.deepEqual(errors,[]);
 card.querySelector('.print').click();assert.ok(!doc.body.classList.contains('single'));w.close();
}
assert.equal(printed,26);
cards.window.close();
for(const anchor of ['#case-2','#case-1extra','#case-0','#case-3&arrival=12','#case-9999999']){
 const {w,d,q}=launch('window',anchor);assert.ok(q('out').hidden);assert.ok([...d.querySelectorAll('input')].every(f=>!f.value));w.close();
}
for(let i=0;i<=26;i++){
 const home=new JSDOM(read('index.html'),{runScripts:'outside-only'});
 const w=home.window,when=Date.UTC(2026,11,14+i*7,12);
 w.Date=class extends Date{constructor(){super(when)}};
 w.eval(read('examples.js'));
 assert.equal(w.document.getElementById('feature').getAttribute('href'),'/examples/#case-'+(i%26+1));
 w.close();
}
console.log('Passed 26 editable examples, 26 print selections, unknown links and 27 weekly boundaries');
})().catch(e=>{console.error(e);process.exitCode=1});
