'use strict';
const weeks = require('./weeks.json');
const tools = require('./tools.json');
const title = '26 worked examples';
const description = 'Practice a real decision with fictional details. Open the example to change the inputs or print a card for your team.';
const encode = x => JSON.stringify(x).replaceAll('<','\\u003c');
const casesFor = id => Object.fromEntries(weeks.flatMap((w,i)=> w.id===id ? [['#case-'+(i+1),w.input]] : []));
function feature(escape) {
  return `<div class="weekly"><div><span class="cap">This week’s example</span>
  <a id="feature" href="/examples/#case-1">${escape(weeks[0].headline)}</a></div><a class="sub" href="/examples/">All 26 examples →</a></div>
  <script type="application/json" id="features">${encode(weeks.map(w=>w.headline))}</script>`;
}
function examples(escape) {
  const jump=tools.map(t=>`<a href="#${t.id}">${t.category}</a>`).join('');
  const groups=tools.map(t=>{
    const cards=weeks.map((w,i)=>{
      if(w.id!==t.id)return '';
      const a=FieldCore.run(t.id,w.input);
      return `<article id="case-${i+1}" class="panel example"><span class="cap">Example ${i+1} · ${t.category}</span>
      <h3>${escape(w.headline)}</h3><p>${escape(w.context)}</p>
      <div class="worked"><strong>${escape(a.title)}</strong><p>${escape(a.detail)}</p></div>
      <p>${escape(w.takeaway)}</p>
      <div class="actions"><a class="sub" href="/${t.id}/#case-${i+1}">Try this example →</a><button class="print" hidden>Print card</button></div>
      <p class="paper">Nymrel Field Guide · Fictional example · fieldguide.nymrel.com/examples/#case-${i+1}</p></article>`;
    }).join('');
    return `<section id="${t.id}" class="set"><h2>${t.category}</h2><div class="cards">${cards}</div></section>`;
  }).join('');
  return `<div class="intro"><h1>${title}</h1><p>${description}</p></div><nav aria-label="Example topics" class="topics">${jump}</nav>${groups}`;
}
module.exports={feature,examples,casesFor,encode,title,description};
