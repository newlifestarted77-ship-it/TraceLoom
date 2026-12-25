'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const {Script} = require('node:vm');
const dashboard = require('../server');
const build = require('../build');
const model = require('../model');
const demo = require('../demo');

async function start(t) {
  const server = dashboard().listen(0,'127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server,'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

test('local startup serves every asset, scripts parse and the sample matches', async t => {
  const url = await start(t);
  const index = await fetch(url);
  assert.equal(index.status,200);
  const page = await index.text();
  const files = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
  const version = require('../package.json').version;
  assert.deepEqual(files,['style.css','model.js','demo.js','app.js'].map(f=>f+'?v='+version));
  for (const file of files) {
    const isScript = file.split('?')[0].endsWith('.js');
    const response = await fetch(url+'/'+file);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),isScript?/javascript/:/css/);
    if (isScript) new Script(await response.text());
  }
  const sample = await fetch(url+'/examples/demo.csv');
  assert.equal((await sample.text()).replace(/\r\n/g,'\n'),demo);
});

test('local server does not serve private logs or accept uploads',async t=>{
  const url = await start(t);
  for (const route of ['/private/phone.csv','/.git/config','/.env','/server.js','/not-found']) {
    assert.equal((await fetch(url+route)).status,404);
  }
  assert.equal((await fetch(url,{method:'POST',body:'example'})).status,405);
  assert.equal((await fetch(url+'/index.html?demo=1',{method:'HEAD'})).status,200);
});

test('portable build contains the dashboard with matching CSP hashes and no external files',()=>{
  const html = build();
  assert.doesNotMatch(html,/<script[^>]+src=|<link rel="stylesheet"|href="examples\/demo.csv"/);
  for(const tag of ['style','script']) {
    const body = html.split('<'+tag+'>')[1].split('</'+tag+'>')[0];
    const digest = createHash('sha256').update(body).digest('base64');
    assert.ok(html.includes(tag+"-src 'sha256-"+digest+"'"));
    if(tag==='script') new Script(body);
  }
  assert.ok(html.includes('Download example CSV'));
});

test('pasted data is subject to the byte limit, including multibyte text',()=>{
  for(const text of ['a'.repeat(1000001),'é'.repeat(500001)]) {
    assert.throws(()=>model.parse(text),/1 MB/);
  }
});

test('a one-day log at the supported limit runs without losing records',()=>{
  const records = Array.from({length:10000},(_,i)=>{
    const m=i%1440;
    const time=[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
    return 'App'+Math.floor(i/1440)+','+time+',background';
  });
  const result=model.parse('app,time,state\n'+records.join('\n'));
  assert.equal(result.length,7);
  assert.equal(result.reduce((sum,r)=>sum+r.count,0),10000);
  assert.ok(result.every(r=>r.preview.score===null));
});
