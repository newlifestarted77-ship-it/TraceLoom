// TraceLoom • one-class k-nearest-neighbor anomaly detection for one day of events.
// Works from file:// in a browser and from Node for reproducible experiments.
const TraceLoom = (() => {
  'use strict';
  const K = 7, LIMIT = 10000;
  const names = ['Access volume', 'Background activity', 'Overnight activity',
    'Hours active', 'Regular background intervals'];
  const log = Math.log1p;
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const sorted = events => [...events].sort((a,b) => a.minute - b.minute);
  const event = (minute, bg) => ({minute, bg});
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Simulate intermittent, session-based and background-heavy apps.
  function reference(size, seed) {
    const rand = random(seed);
    const int = n => Math.floor(rand() * n);
    return Array.from({length:size}, () => {
      const mode = int(3);
      const sessions = 1 + int([7, 3, 13][mode]);
      const times = new Map();
      for (let s=0; s<sessions; s++) {
        let t = rand() < 0.08 ? int(360) : 360 + int(1000);
        const count = mode === 1 ? 4 + int(27) : 1 + int(3);
        for (let i=0; i<count && t<1440; i++) {
          times.set(t, event(t, rand() < [.12, .28, .8][mode]));
          t += 1 + int(mode === 1 ? 5 : 20);
        }
      }
      return sorted(times.values());
    });
  }

  function features(events) {
    const background = events.filter(e => e.bg);
    const gaps = new Map();
    let repeats = 0;
    for (let i=1; i<background.length; i++) {
      const delta = background[i].minute - background[i-1].minute;
      gaps.set(delta, (gaps.get(delta) || 0) + 1);
      repeats = Math.max(repeats, gaps.get(delta));
    }
    const night = events.filter(e => e.minute < 360).length;
    const hours = new Set(events.map(e => Math.floor(e.minute/60))).size;
    // Smooth short sequences. One repeated interval is weak evidence.
    return [log(events.length), log(background.length), log(night), hours,
      Math.max(0, repeats - 1) / (background.length + 3)];
  }

  function fit(training, calibration) {
    if (training.length < K || !calibration.length) throw Error('Insufficient reference data');
    const rows = training.map(features);
    const centers = names.map((_,i) => mean(rows.map(r => r[i])));
    const scales = centers.map((c,i) =>
      Math.sqrt(mean(rows.map(r => (r[i]-c)**2))) || 1);
    const normalize = row => row.map((x,i) => (x-centers[i])/scales[i]);
    const bank = rows.map(normalize);
    function neighbors(events) {
      const point = normalize(features(events));
      const nearest = bank.map(row => {
        const parts = row.map((x,i) => (x-point[i])**2);
        return {parts, d2: parts.reduce((a,b) => a+b, 0)};
      }).sort((a,b) => a.d2-b.d2).slice(0,K);
      const contributions = names.map((label,i) => ({
        label, amount: mean(nearest.map(r => r.parts[i]))
      })).sort((a,b) => b.amount-a.amount);
      return {distance: Math.sqrt(mean(nearest.map(r => r.d2))), contributions};
    }
    const ranks = calibration.map(events => neighbors(events).distance);
    return events => {
      if (!events.length) return {score:null, flagged:false, contributions:[]};
      const result = neighbors(sorted(events));
      const score = Math.floor(100 * ranks.filter(d => d < result.distance).length / ranks.length);
      return {...result, score, flagged:score >= 95};
    };
  }

  const score = fit(reference(480,41), reference(240,73));
  function analyze(app, events) {
    const ordered = sorted(events);
    const foreground = ordered.filter(e => !e.bg);
    return {app, events:ordered, count:ordered.length, background:ordered.length-foreground.length,
      night:ordered.filter(e => e.minute<360).length, ...score(ordered), preview:score(foreground)};
  }

  function parse(text) {
    if (typeof text !== 'string' || text.length > 1000000 || new TextEncoder().encode(text).length > 1000000)
      throw Error('Use a CSV up to 1 MB.');
    const lines = text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if (lines.shift() !== 'app,time,state') throw Error('Use only the header app,time,state. Extra columns are rejected.');
    if (!lines.length || lines.length > LIMIT) throw Error('Include 1 to 10,000 events from one day.');
    const apps = new Map();
    for (const [i,line] of lines.entries()) {
      const match = /^([A-Za-z0-9][A-Za-z0-9 ._-]{0,31}),([01]\d|2[0-3]):([0-5]\d),(foreground|background)$/.exec(line);
      if (!match) throw Error(`Check row ${i+2}. Use a short app alias, HH:MM and foreground or background.`);
      const [,raw,h,m,state] = match;
      const alias = raw.trim(), minute = Number(h)*60 + Number(m);
      if (!apps.has(alias)) apps.set(alias,new Map());
      if (apps.size > 60) throw Error('Use up to 60 app aliases per file.');
      const times = apps.get(alias);
      if (times.has(minute)) throw Error(`Row ${i+2} repeats an app and minute. Keep one event per app per minute.`);
      times.set(minute, event(minute,state==='background'));
    }
    return [...apps].map(([app,times]) => analyze(app, [...times.values()]))
      .sort((a,b) => b.score-a.score || b.background-a.background);
  }

  function report(rows) {
    return {model:'TraceLoom 1.1 / synthetic reference', threshold:95,
      note:'Unusual patterns warrant review. Scores are percentiles, not probabilities.',
      apps:rows.map((r,i) => ({id:i+1, accesses:r.count, background:r.background,
        overnight:r.night, percentile:r.score, review:r.flagged,
        foregroundOnlyPercentile:r.preview.score}))};
  }
  return {parse, analyze, report, features, fit, reference, score, random};
})();
if (typeof module !== 'undefined') module.exports = TraceLoom;
