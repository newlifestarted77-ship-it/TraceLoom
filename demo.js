// Fictional aliases, local times and permission events. No device integration.
const demoCSV = (() => {
  const rows = ['app,time,state'];
  const add = (app,t,bg=false) => rows.push([app,
    [Math.floor(t/60),t%60].map(n => String(n).padStart(2,'0')).join(':'),
    bg ? 'background':'foreground'].join(','));
  for (let t=12; t<1440; t+=30) add('Glow Torch',t,true);
  [468, 742, 1095, 1258].forEach(t => add('Glow Torch',t));
  [8,18,38,45,61,88,99,118,127,193,203,240,292,311,320,335,390,491,682,734,861,947,1203,1246,1349]
    .forEach((t,i) => add('Snap Notes',t,i!==18 && i!==22));
  [425, 1017].forEach(start => {
    for (let i=0; i<23; i++) add('Wayfinder', start+3*i+(i*i%7)%3, [1,4,8,13,19].includes(i));
  });
  [392,408,518,644,657,702,729,835,854,872,960,1011,1134,1145,1257,1273,1356]
    .forEach((t,i) => add('Skycast',t,i%5!==2));
  [445,450,457,463,464,469,476,480,486,1143,1145,1151,1158,1160,1169,1172,1178]
    .forEach((t,i) => add('Stride',t,i%3===1));
  [495,526,690,705,722,858,934,1050,1135,1156,1313].forEach((t,i)=>add('Cafe Radar',t,i===5));
  [522,529,547,755,760,949,1083,1090,1145,1155,1200,1208,1231].forEach(t=>add('Lens Kit',t));
  return rows.join('\n')+'\n';
})();
if (typeof module !== 'undefined') module.exports = demoCSV;
