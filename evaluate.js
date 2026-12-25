// Independent synthetic challenge set. Compare ML against a simple count rule.
const {reference, random, analyze} = require('./model');
const rand = random(2026);
const make = fn => Array.from({length:200},(_,i)=>fn(i));
const bg = minute=>({minute,bg:true});
const cases = {
  'Reference-like':reference(400,817),
  'Periodic background':make(()=>{
    const gap=20+Math.floor(30*rand()), offset=Math.floor(rand()*gap);
    return Array.from({length:Math.floor(1440/gap)},(_,i)=>bg(offset+i*gap));
  }),
  'Overnight cluster':make(()=>{
    const times=new Set();
    const size=7+Math.floor(rand()*14);
    while(times.size<size) times.add(Math.floor(rand()*360));
    return [...times].map(bg);
  }),
  'One extra background event':reference(200,197).map(events=>{
    let t = Math.floor(1440*rand());
    while(events.some(e=>e.minute===t)) t=(t+1)%1440;
    return [...events,bg(t)];
  })
};

const results=Object.entries(cases).map(([scenario,examples])=>{
  const scored=examples.map(events=>analyze('anonymous',events));
  return {scenario, examples:scored.length,
    'kNN flags':scored.filter(r=>r.flagged).length,
    '20+ background flags':scored.filter(r=>r.background>=20).length};
});
console.table(results);
console.log('These are synthetic flag counts. They do not measure real-world malware detection.');
