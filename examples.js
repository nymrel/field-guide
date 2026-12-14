(() => {
  'use strict';
  const feature = document.getElementById('feature');
  if (feature) {
    const items = JSON.parse(document.getElementById('features').textContent);
    const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
    const val = type => Number(parts.find(p => p.type === type).value);
    const day = Date.UTC(val('year'),val('month')-1,val('day'));
    const week = Math.max(0,Math.floor((day-Date.UTC(2026,11,14))/604800000)) % items.length;
    feature.textContent = items[week];
    feature.href = '/examples/#case-' + (week+1);
  }
  for (const button of document.querySelectorAll('.print')) {
    button.hidden=false;
    button.addEventListener('click',()=>{
      const card=button.closest('article');
      card.classList.add('selected');
      document.body.classList.add('single');
      try { window.print(); }
      finally { card.classList.remove('selected'); document.body.classList.remove('single'); }
    });
  }
})();
