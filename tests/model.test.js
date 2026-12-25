'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const model = require('../model');
const sample = require('../demo');
const data = model.parse(sample);
const csv = lines=>'app,time,state\n'+lines;

test('download and embedded data match', ()=>{
  assert.equal(readFileSync(join(__dirname,'../examples/demo.csv'),'utf8').replace(/\r\n/g,'\n'),sample);
  assert.equal(data.length,7);
  assert.equal(data.reduce((sum,r)=>sum+r.count,0),181);
  assert.equal(data.reduce((sum,r)=>sum+r.background,0),102);
});
test('two review cases with distinct explanations',()=>{
  assert.deepEqual(data.filter(r=>r.flagged).map(r=>r.app),['Glow Torch','Snap Notes']);
  assert.equal(data[0].contributions[0].label,'Regular background intervals');
  assert.equal(data[1].contributions[0].label,'Overnight activity');
});
test('removing background events recomputes the result without mutation',()=>{
  const r = data[0];
  assert.equal(r.preview.score,41);
  assert.equal(r.score,100);
  assert.equal(r.events.length,52);
  assert.equal(r.background,48);
});
test('no remaining observations means no percentile',()=>{
  const [r] = model.parse(csv('A,04:55,background'));
  assert.equal(r.preview.score,null);
  assert.equal(r.preview.flagged,false);
});
test('midnight included and 06:00 excluded from overnight events',()=>{
  const [r] = model.parse(csv('A,06:00,foreground\nA,00:00,foreground\nA,05:59,foreground\nA,23:59,foreground'));
  assert.equal(r.night,2);
  assert.equal(r.preview.score,r.score);
  assert.deepEqual(r.events.map(e=>e.minute),[0,359,360,1439]);
});
test('model contributions sum to squared distance',()=>{
  for(const r of data) {
    const total = r.contributions.reduce((sum,c)=>sum+c.amount,0);
    assert.ok(Math.abs(total-r.distance**2)<1e-8);
    assert.ok(r.score>=0 && r.score<=100);
    assert.equal(r.flagged,r.score>=95);
  }
});
test('same model and score with repeated seed and unsorted input',()=>{
  const trained=model.fit(model.reference(480,41),model.reference(240,73));
  assert.deepEqual(trained([...data[2].events].reverse()),model.score(data[2].events));
});
test('rejects coordinates, unsafe aliases, duplicate minutes and invalid fields',()=>{
  for(const invalid of ['app,time,state,latitude\nA,12:00,foreground,22',
    csv('<script>,12:00,foreground'), csv('=A,12:00,foreground'), csv('A,12:00,foreground,1'),
    csv('A,12:00,foreground\nA,12:00,background'),csv('A,12:60,foreground'),
    csv('A,24:00,foreground'),csv('A,12:00,unknown'),csv('')]) {
    assert.throws(()=>model.parse(invalid));
  }
});
test('limits file complexity',()=>{
  assert.throws(()=>model.parse(csv(Array.from({length:61},(_,i)=>i+',12:00,background').join('\n'))),/60 app/);
  assert.throws(()=>model.parse(csv('A,12:00,background\n'.repeat(10001))),/10,000/);
});
test('Windows newlines and UTF-8 BOM supported',()=>{
  assert.deepEqual(model.parse('\uFEFF'+sample.replace(/\n/g,'\r\n')),data);
});
test('summary contains no aliases, raw events, or exact times',()=>{
  const report = model.report(model.parse(csv('Secret Alias,15:46,background')));
  assert.doesNotMatch(JSON.stringify(report),/Secret Alias|15:46|minute|events/);
  assert.equal(report.apps[0].background,1);
  assert.equal(report.apps[0].foregroundOnlyPercentile,null);
});
test('no network APIs or remote resources in the application',()=>{
  const source = ['index.html','style.css','model.js','app.js','demo.js']
    .map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');
  assert.doesNotMatch(source,/https?:\/\/|fetch\(|XMLHttpRequest|sendBeacon|localStorage|geolocation|WebSocket/);
  assert.match(source,/connect-src 'none'/);
});
