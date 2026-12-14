(() => {
  'use strict';
  const q = id => document.getElementById(id);
  const form = q('work');
  const output = q('out');
  const note = q('status');
  const fields = Array.from(form.querySelectorAll('input'));
  let revision=0;
  function resetCopy() {
    revision++;
    q('manual').hidden = true;
    q('manual').value = '';
    note.textContent = '';
  }
  const clear = () => {
    resetCopy();
    output.hidden = true;
    q('summary').textContent = q('detail').textContent = q('next').textContent = '';
    q('error').textContent = '';
  };
  function check() {
    clear();
    try {
      const input = Object.fromEntries(fields.map(el => [el.name, el.value]));
      const answer = FieldCore.run(form.dataset.tool, input);
      q('summary').textContent = answer.title;
      q('detail').textContent = answer.detail;
      q('next').textContent = answer.next;
      output.hidden = false;
      output.focus({preventScroll:true});
      output.scrollIntoView({block:'nearest'});
    } catch (error) {
      q('error').textContent = error.message;
      q('error').focus({preventScroll:false});
    }
  }
  form.addEventListener('submit', e => {e.preventDefault();check();});
  form.addEventListener('input', clear);
  q('example').onclick = () => {
    fields.forEach(el => { el.value = el.dataset.example; });
    check();
  };
  q('clear').onclick = () => {
    fields.forEach(el => { el.value = ''; });
    clear();
    fields[0].focus();
  };
  const copy = async (value,message) => {
    resetCopy();
    const request=revision;
    try {
      await navigator.clipboard.writeText(value);
      if (request===revision) note.textContent=message;
    } catch {
      if (request!==revision) return;
      note.textContent='Select the text below to copy it.';
      q('manual').value=value;
      q('manual').hidden=false;
      q('manual').focus();
      q('manual').select();
    }
  };
  q('link').onclick = () => copy(document.querySelector('link[rel=canonical]').href, 'Link copied without your answers.');
  q('save').onclick = () => copy(form.dataset.tool==='skills' ? q('detail').textContent : ['summary','detail','next'].map(id=>q(id).textContent).join('\n'),'Copied to your clipboard.');
  form.querySelector('fieldset').disabled=false;
  // Only fixed public case numbers can load a preset. User values never come from the URL.
  const presets = JSON.parse(q('cases').textContent);
  if (Object.hasOwn(presets, location.hash)) {
    const values = presets[location.hash];
    fields.forEach(el => { el.value = values[el.name]; });
    check();
  }
})();
