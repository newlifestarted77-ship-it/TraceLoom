'use strict';
const $ = id => document.getElementById(id);
const paths = {
  shield:'M12 3 4 6v6q0 6 8 10 8-4 8-10V6ZM8.5 12l2.5 2.5 5-5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
  upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
  download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
  close:'M6 6l12 12M18 6 6 18', next:'M9 6l6 6-6 6',
  torch:'M4 3h16l-4.5 8v10h-7V11ZM6 7h12M12 13v2',
  notes:'M5 3h14v13l-5 5H5ZM14 21v-5h5M9 8h6M9 12h3',
  sky:'M7 19a5 5 0 0 1-1-10 6 6 0 0 1 12 2 4 4 0 1 1 0 8Z',
  cafe:'M4 8h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6ZM17 9h2a3 3 0 1 1-2 6M8 3v2M12 3v2',
  lens:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  way:'M21 3 3 11l8 2 2 8Z', stride:'M2 12h5l3-8 4 16 3-8h5',
  app:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z'
};
const icon = (name,size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(el => el.innerHTML = icon(el.dataset.i));
const aliases = ['Glow Torch','Snap Notes','Skycast','Cafe Radar','Lens Kit','Wayfinder','Stride'];
function tile(r) {
  const i = demo ? aliases.indexOf(r.app) : -1;
  return `<span class="tile t${i}">${icon(['torch','notes','sky','cafe','lens','way','stride'][i] || 'app',20)}</span>`;
}

let rows, selected, demo, onlyReview, simulate;
function load(rowsIn, isDemo) {
  rows = rowsIn;
  demo = isDemo;
  selected = rows[0];
  onlyReview = simulate = false;
  $('source').innerHTML = `<span class="tag">${demo?'Demo data':'Local CSV'}</span>${demo?'One day of simulated activity':'One day of imported activity'}`;
  $('reset').hidden = demo;
  const events = rows.flatMap(r=>r.events);
  const bg = events.filter(e=>e.bg).length;
  const n = rows.filter(r=>r.flagged).length;
  $('totals').innerHTML = `<div><span>Total accesses</span><div class="total">${events.length.toLocaleString()}</div></div>
    <div class="pair"><span>Background</span><strong>${bg}</strong></div>
    <div class="pair"><span>Apps to review</span><strong>${n}</strong></div>`;
  $('review').textContent = 'Review ('+n+')';
  $('chart').innerHTML = chart(events);
  render();
}

function chart(events, small=false) {
  const count = small?48:72;
  const bins = Array.from({length:count},()=>[0,0]);
  for(const e of events) bins[Math.floor(e.minute*count/1440)][+e.bg]++;
  const peak = Math.max(...bins.map(([a,b])=>a+b));
  const lines = small ? '' : [1,34,67,100].map(y=>`<path d="M0 ${y}H720" stroke="#ffffff20" stroke-dasharray="3 4"/>`).join('');
  const bars = bins.map(([fg,bg],i)=>{
    const x = 10*i+1, height = 96/peak;
    const start = Math.floor(i*1440/count);
    const clock = String(Math.floor(start/60)).padStart(2,'0')+':'+String(start%60).padStart(2,'0');
    return `<g><title>${clock} · ${fg} foreground, ${bg} background</title>
      <rect x="${x}" y="0" width="9" height="100" fill="transparent"/>
      <rect x="${x}" y="${100-height*bg}" width="8" height="${height*bg}" rx="2" fill="${small?'#2cbfa8':'#53dfc3'}"/>
      <rect x="${x}" y="${100-height*(fg+bg)}" width="8" height="${height*fg}" rx="2" fill="${small?'#9281ee':'#a696ff'}"/>
      ${!bg&&!fg?`<rect x="${x}" y="94" width="8" height="6" fill="${small?'#deddea':'#ffffff30'}"/>`:''}</g>`;
  }).join('');
  return `<svg class="${small?'spark':'histogram'}" viewBox="0 0 ${count*10} 102" preserveAspectRatio="none" role="img" aria-label="Activity in ${1440/count}-minute bins, peak ${peak} accesses">${lines}${bars}</svg>`;
}

function render() {
  const visible = rows.filter(r=>!onlyReview || r.flagged);
  $('num').textContent = visible.length;
  $('all').setAttribute('aria-pressed',String(!onlyReview));
  $('review').setAttribute('aria-pressed',String(onlyReview));
  $('rows').replaceChildren();
  if (!visible.length) {
    $('rows').innerHTML = '<p class="empty">No app reached the 95th percentile. Lower scores do not guarantee privacy.</p>';
    $('detail').hidden = true;
    return;
  }
  $('detail').hidden = false;
  if(!visible.includes(selected)) { selected = visible[0]; simulate = false; }
  for(const r of visible) {
    const btn = document.createElement('button');
    btn.className = 'grid row';
    btn.setAttribute('aria-pressed', String(r===selected));
    btn.setAttribute('aria-label', `${r.app}, ${r.count} accesses, percentile ${r.score}${r.flagged?', review':''}`);
    btn.innerHTML = `<span class="identity">${tile(r)}<span class="name"></span></span>${chart(r.events,true)}
      <span>${r.count}</span><span class="badge ${r.flagged?'warn':''}">${r.score}</span><i class="chev">${icon('next',16)}</i>`;
    btn.querySelector('.name').textContent = r.app;
    btn.onclick = ()=>{
      selected = r;
      simulate = false;
      for(const el of $('rows').children) el.setAttribute('aria-pressed',String(el===btn));
      detail();
      if(matchMedia('(max-width:820px)').matches) $('detail').scrollIntoView({block:'start'});
    };
    $('rows').append(btn);
  }
  detail();
}

function detail() {
  const r = selected;
  $('detail').innerHTML = `<div class="pair">
      <div class="identity">${tile(r)}<h2 id="alias"></h2></div>
      <span class="flag ${r.flagged?'warn':''}">${r.flagged?'Review':'Below threshold'}</span>
    </div>
    <div class="meterbox"><div class="pair"><span>Anomaly percentile</span><b>${r.score}<small> / 100</small></b></div>
      <meter class="${r.flagged?'high':''}" aria-label="Anomaly percentile" min="0" max="100" value="${r.score}"></meter>
      <p>${r.score===100?'More unusual than all 240 calibration examples.':`More unusual than about ${r.score}% of calibration examples.`} This score does not establish misuse.</p>
    </div>
    <div class="facts">
      <div class="pair"><span>Background</span><strong>${r.background} of ${r.count}</strong></div>
      <div class="pair"><span>Midnight to 6 am</span><strong>${r.night}</strong></div>
      <div class="pair"><span>Top factor</span><strong>${r.contributions[0].label}</strong></div>
    </div>
    <button id="inspect" class="bare inspect">View access log ${icon('next',16)}</button>
    <div class="sim">
      <div class="pair"><strong id="switchName">Simulate foreground only</strong>
      <button class="switch" id="toggle" role="switch" aria-labelledby="switchName" aria-checked="false"></button></div>
      <div id="impact"></div>
    </div>
    <p class="note">${r.flagged?'Check whether the app needs location when closed. Review its permissions if the timing is unexpected.':'Consider what the app does and whether each access makes sense. A low score cannot prove an app is safe.'}</p>`;
  $('alias').textContent = r.app;
  $('inspect').onclick = () => {
    modal(r.app + ' · Original log', '<p id="logCount"></p><div class="log" tabindex="0" aria-label="Original events"><table><thead><tr><th>Local time</th><th>State</th></tr></thead><tbody id="logBody"></tbody></table></div>');
    $('logCount').textContent = r.count + ' accesses · ' + r.background + ' in the background';
    const two = n => String(n).padStart(2,'0');
    $('logBody').innerHTML = r.events.map(e =>
      `<tr><td>${two(Math.floor(e.minute/60))}:${two(e.minute%60)}</td><td>${e.bg?'Background':'Foreground'}</td></tr>`
    ).join('');
  };
  function update() {
    $('toggle').setAttribute('aria-checked',String(simulate));
    $('impact').innerHTML = simulate ?
      `<div class="result">${r.score} → ${r.preview.score ?? 'No score'} <small>· ${r.count-r.background} accesses left</small></div>
      <p>${r.background} background events removed in this preview. ${r.preview.score===null?'No events remain to score.':r.preview.score>r.score?'A smaller sample can look more unusual.':'Your phone settings are unchanged.'}</p>` :
      '<p>Recalculate the percentile without background events. This preview stays on this device.</p>';
  }
  $('toggle').onclick = () => {simulate = !simulate; update();};
  update();
}

function modal(title,body) {
  $('modalTitle').textContent = title;
  $('content').innerHTML = body;
  $('modal').showModal();
}
$('close').onclick = ()=>$('modal').close();
$('modal').onclose = ()=>$('content').replaceChildren();
$('guide').onclick = ()=>modal('How the model works',`<p>TraceLoom learns typical patterns from 480 synthetic app-days. Each row on the dashboard represents one app over one day.</p>
  <h3>Five signals</h3><p>Total accesses, background accesses, overnight accesses, hours active and repeated background intervals. The top factor contributes most to the squared distance from the seven nearest examples.</p>
  <h3>When to review</h3><p>The score ranks that distance against 240 separate synthetic examples. Scores of 95 or higher trigger review. Legitimate services can look unusual, and infrequent misuse can blend in.</p>
  <h3>Reading the bars</h3><p>The main chart combines all apps in 20-minute bins. Each row uses 30-minute bins scaled to its own peak. Tiny grey ticks mark empty bins.</p>
  <h3>Privacy</h3><p>Only import permission records you may use. Nothing is sent to a server. Reset demo or reload to discard your imported rows. Exported JSON contains counts and scores in table order, without aliases or times. Treat it as private.</p>`);
$('import').onclick = ()=>{
  modal('Import one day',`<p>Use a CSV of location permission events from your own device or an authorized test. Use aliases and local 24-hour time. Keep one row per app per minute.</p>
    <pre>app,time,state
App A,09:15,foreground
App A,14:30,background</pre>
    <a id="example" download="demo.csv">Download example CSV</a>
    <input type="file" id="csv" accept=".csv,text/csv" aria-label="Select CSV">
    <label for="pasted">Or paste CSV text</label>
    <textarea id="pasted" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="app,time,state&#10;App A,09:15,foreground"></textarea>
    <p>Up to 1 MB, 60 apps and 10,000 events. No coordinates, identifiers or extra columns.</p>
    <p id="error" role="alert"></p><button class="primary" id="run">Analyze locally</button>`);
  $('example').href='data:text/csv;charset=utf-8,'+encodeURIComponent(demoCSV);
  $('run').onclick = async ()=>{
    const file = $('csv').files[0], run = $('run');
    const pasted = $('pasted').value;
    try {
      if (file && pasted.trim()) throw Error('Use either a file or pasted text. Clear one to continue.');
      if (!file && !pasted.trim()) throw Error('Choose a file or paste CSV text.');
      if (file && file.size>1000000) throw Error('Choose a CSV file up to 1 MB.');
      run.disabled = true;
      const data = file ? await file.text() : pasted;
      if (!run.isConnected || !$('modal').open) return;
      load(TraceLoom.parse(data),false);
      $('modal').close();
    } catch(e) {
      if (run.isConnected) $('error').textContent=e.message;
    } finally {run.disabled=false;}
  };
};
$('export').onclick = ()=>{
  const json=JSON.stringify(TraceLoom.report(rows),null,2);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  link.download='traceloom-summary.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
$('all').onclick = ()=>{onlyReview=false;render();};
$('review').onclick = ()=>{onlyReview=true;render();};
$('reset').onclick = ()=>load(TraceLoom.parse(demoCSV),true);
$('reset').onclick();
