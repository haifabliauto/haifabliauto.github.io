/* Two ratings, both published methods, with walking slowed down on slopes.
   Transit: PTAL, Transport for London, "Assessing transport connectivity in London" (2015), tables 2.1 and 2.2.
   Walkability: the Walk Score method (2011), place types and weights as reproduced by Kim & Jin (2023), distance curve by Huang & Khalil (2022).
   Slopes: Tobler's hiking function, averaged over the way there and the way back. */
function makeRating(D, P, E) {
  const b = atob(P.el), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  const el = new Uint16Array(u8.buffer), SPEED = 80, STAIRS = 35, INF = E.INF; // metres a minute; 80 is PTAL's 4.8 km/h
  const pace = g => Math.exp(3.5 * Math.abs(g + .05) - .175);                   // 1 on the flat, higher is slower
  const effort = (m, dz) => { const g = Math.min(.6, Math.abs(dz) / Math.max(m, 1)); return (pace(g) + pace(-g)) / 2; };
  const legs = hills => E.costs((i, a, c, m, kind) => Math.max(m / SPEED * (hills ? effort(m, (el[a] - el[c]) / 10) : 1), kind === 3 ? m / STAIRS : 0));
  const HILLS = legs(true), PLAIN = legs(false), reach = (p, cost) => E.walk([[p.node, p.off / SPEED]], 30, cost);

  // ---- PTAL
  // Our one change to PTAL: its walking limit is a cliff, so here a stop counts in full up to 3/4 of the limit and fades to nothing at 5/4 of it.
  // mode: [walking limit in minutes, extra waiting for unreliability]. The Metronit is a bus here: the UN's 11.2.1 definition groups bus rapid transit with buses.
  const MODE = { bus: [8, 2], r: [12, .75], c: [12, .75], k: [12, .75] }, mode = l => MODE[l[1]] ? l[1] : 'bus', dep = E.departures();
  function ptal(w, day, from) {
    const best = {}; // mode > route > the stop with the best doorstep frequency
    D.stops.forEach((s, i) => {
      const walk = w[s[3]] + s[4] / SPEED; if (walk > 15) return;
      const n = new Map();
      for (const [ln, t, mask] of dep[i]) if (mask >> day & 1 && t >= from && t < from + 60) { const l = D.lines[ln], k = mode(l) === 'bus' ? l[1] + l[0] : l[1]; if (!n.has(k)) n.set(k, { l, f: 0 }); n.get(k).f++; }
      for (const [k, { l, f }] of n) {
        const m = mode(l), [limit, extra] = MODE[m]; const fade = Math.min(1, (limit * 1.25 - walk) / (limit * .5)); if (fade <= 0) continue;
        // buses stop on their own side of the road, so a stop is one direction; elsewhere both directions share a stop
        const total = walk + 30 / (m === 'bus' ? f : f / 2) + extra, edf = 30 / total * fade, R = best[m] ??= {};
        if (!R[k] || edf > R[k].edf) R[k] = { edf, total, walk, line: l, stop: i };
      }
    });
    let ai = 0; const routes = [];
    for (const m in best) { const v = Object.values(best[m]).sort((a, b) => b.edf - a.edf); v.forEach((r, i) => ai += r.edf * (i ? .5 : 1)); routes.push(...v); }
    return { ai, routes: routes.sort((a, b) => b.edf - a.edf), ...band(ai) };
  }
  // Both ratings are stretched to Haifa's own range: the address at the 5th percentile of 400 sampled ones gets 2,
  // the one at the 95th gets 10, and the rest fall on a straight line. PTAL's own band is kept alongside.
  const scale = (k, v) => { const lo = P.rank[k][5], hi = P.rank[k][95]; return Math.max(1, Math.min(10, Math.round(2 + 8 * (v - lo) / (hi - lo)))); };
  const BANDS = [[0, '0'], [2.5, '1a'], [5, '1b'], [10, '2'], [15, '3'], [20, '4'], [25, '5'], [40, '6a'], [Infinity, '6b']];
  const band = ai => ({ ptal: BANDS.find(q => ai <= q[0])[1], n: scale('transit', ai) });

  // ---- Walk Score method: type > weight of the nearest place, the second nearest, and so on. 
  // The original gives bank, school and library 1 each; they get half here, because the site is aimed at young adults.
  const TYPES = { g: [3], r: [.75, .45, .25, .25, .225, .225, .225, .225, .2, .2], s: [.5, .45, .4, .35, .3], c: [1.25, .75], b: [.5], park: [1], e: [.5], k: [.5], n: [1] }, TOTAL = Object.values(TYPES).flat().reduce((a, x) => a + x); // 13.5
  // share of the points by minutes on the flat: 400 m, 1,800 m and 2,400 m
  const CURVE = [[0, 1], [5, .95], [22.5, .1], [30, 0]];
  const share = m => { for (let i = 1; i < CURVE.length; i++) if (m <= CURVE[i][0]) { const [a, x] = CURVE[i - 1], [c, y] = CURVE[i]; return x + (y - x) * (m - a) / (c - a); } return 0; };
  function places(w) {
    const near = {}; for (const [k, name, node, off] of P.poi) { const min = w[node] + off / SPEED; if (min < 30) (near[k] ??= []).push({ name, min, up: (el[node]) / 10 }); }
    const park = P.green.reduce((m, n) => Math.min(m, w[n]), INF); if (park < 30) near.park = [{ name: '', min: park }];
    for (const k in near) near[k].sort((a, b) => a.min - b.min);
    // our one change to the method: a small grocery is worth up to half a supermarket, and the better of the two counts
    const shop = { g: share(near.g?.[0].min ?? 99), m: share(near.m?.[0].min ?? 99) / 2 }, parts = {}; let score = 0;
    for (const k in TYPES) { const W = TYPES[k], got = k === 'g' ? 3 * Math.max(shop.g, shop.m) : W.reduce((t, x, i) => t + (near[k]?.[i] ? x * share(near[k][i].min) : 0), 0); parts[k] = got / W.reduce((a, x) => a + x) * 10; score += got; }
    return { score: score / TOTAL * 100, parts, near, shop };
  }

  const transit = p => { const w = reach(p, HILLS), am = ptal(w, 0, 495); return { ...am, raw: am.ai, eve: ptal(w, 0, 1260), fri: ptal(w, 1, 1200), sat: ptal(w, 2, 660), better: rank('transit', am.ai) }; };
  const walk = p => { const h = el[p.node] / 10, a = places(reach(p, HILLS)), f = places(reach(p, PLAIN)); return { ...a, raw: a.score, n: scale('walk', a.score), flat: f.score, nFlat: scale('walk', f.score), h, better: rank('walk', a.score) }; };
  const rank = (k, v) => P.rank[k].filter(c => c < v).length;
  return { transit, walk };
}
