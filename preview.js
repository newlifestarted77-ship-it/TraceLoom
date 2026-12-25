// Generate the README graphic from public synthetic data only.
const fs = require('node:fs');
const {parse} = require('./model');
const rows = parse(require('./demo'));
const r = rows[0];
const text = (x,y,size,content,color='#fff',weight=500) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}">${content}</text>`;
const bars = r.events.map(e=>{
  const x=65+e.minute*1070/1440;
  return `<rect x="${x.toFixed(1)}" y="${e.bg?229:295}" width="6" height="48" rx="3" fill="${e.bg?'#50e3c2':'#b19fff'}"/>`;
}).join('\n');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 470" width="1200" height="470" font-family="Segoe UI,Arial,sans-serif">
<title>TraceLoom | Simulated location accesses for Glow Torch</title>
<desc>48 background requests at half-hour intervals and four foreground requests. Without background access the anomaly percentile goes from 100 to 41.</desc>
<defs><linearGradient id="bg" x2="1" y2=".2"><stop stop-color="#181932"/><stop offset="1" stop-color="#292450"/></linearGradient></defs>
<rect width="1200" height="470" rx="24" fill="url(#bg)"/>
<path d="M62 52l11-11 16 16 11-11M62 64l11-11 16 16 11-11" stroke="#9f8aff" fill="none" stroke-width="5"/>
${text(114,65,33,'TraceLoom','#fff',700)}
${text(917,61,17,'MOBILE PRIVACY   /   DEMO','#bdbbde',600)}
${text(62,134,43,'Why does a flashlight need your location?','#fff',700)}
${text(64,185,22,r.app+'   /   '+r.count+' accesses in one simulated day','#c3c5df')}
${text(735,185,20,r.background+' background','#50e3c2',600)}
${text(960,185,20,(r.count-r.background)+' foreground','#b19fff',600)}
<path d="M65 286H1135" stroke="#514b77"/>
${bars}
${[0,4,8,12,16,20,24].map(n=>text(65+n*1070/24-20,370,16,String(n).padStart(2,'0')+':00','#bcbbda')).join('\n')}
<path d="M62 394H1138" stroke="#514b77"/>
${text(62,440,23,'Anomaly percentile','#c3c5df')}
${text(307,441,29,r.score,'#ffac8b',700)}
${text(606,440,23,'Foreground-only simulation','#c3c5df')}
${text(930,441,29,r.preview.score,'#50e3c2',700)}
</svg>`;
fs.writeFileSync(require('node:path').join(__dirname,'examples','preview.svg'),svg+'\n');
