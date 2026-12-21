/* Trip-time engine: walking network + timetable, all in the browser. No network calls. */
function makeEngine(D) {
  const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const nx = dec(D.nx, Uint16Array), ny = dec(D.ny, Uint16Array), ea = dec(D.ea, Uint32Array), eb = dec(D.eb, Uint32Array), ec = dec(D.ec, Uint8Array), ft = dec(D.foot, Uint16Array);
  const N = nx.length, M = ea.length, S = D.stops.length, FLAT = 75, STEPS = 35, INF = 1e9;
  // adjacency lists, cost in minutes
  const head = new Uint32Array(N + 1), to = new Uint32Array(2 * M), cost = new Float32Array(2 * M);
  for (let i = 0; i < M; i++) { head[ea[i] + 1]++; head[eb[i] + 1]++; }
  for (let i = 0; i < N; i++) head[i + 1] += head[i];
  const at = head.slice();
  for (let i = 0; i < M; i++) {
    const a = ea[i], b = eb[i], m = Math.hypot(nx[a] - nx[b], ny[a] - ny[b]) / (ec[i] === 3 ? STEPS : FLAT);
    to[at[a]] = b; cost[at[a]++] = m; to[at[b]] = a; cost[at[b]++] = m;
  }
  const footOf = Array.from({ length: S }, () => []);
  for (let i = 0; i < ft.length; i += 3) footOf[ft[i]].push([ft[i + 1], ft[i + 2]]);

  function nearestNode(x, y) { let b = INF, n = 0; for (let i = 0; i < N; i++) { const d = (nx[i] - x) ** 2 + (ny[i] - y) ** 2; if (d < b) { b = d; n = i; } } return { node: n, dist: Math.sqrt(b) }; }
  // Dijkstra from many starting points; seeds = [[node, minutes]]
  function walk(seeds, limit) {
    const d = new Float32Array(N).fill(INF), H = [], K = [];
    const push = (n, k) => { let i = H.length; H.push(n); K.push(k); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; H[i] = H[p]; K[i] = K[p]; i = p; } H[i] = n; K[i] = k; };
    const pop = () => { const n = H[0], k = K[0], ln = H.pop(), lk = K.pop(), L = H.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; H[i] = H[c]; K[i] = K[c]; i = c; } H[i] = ln; K[i] = lk; } return [n, k]; };
    for (const [n, k] of seeds) if (k < d[n]) { d[n] = k; push(n, d[n]); }
    while (H.length) { const [u, k] = pop(); if (k > d[u]) continue; for (let e = head[u]; e < head[u + 1]; e++) { const v = to[e], c = Math.fround(k + cost[e]); if (c <= limit && c < d[v]) { d[v] = c; push(v, c); } } }
    return d;
  }
  // walking minutes from a point to every stop
  function stopWalk(p, limit) { const d = p.walk; return D.stops.map(s => { const m = d[s[3]] + s[4] / FLAT; return m <= limit ? m : INF; }); }
  function point(x, y) { const n = nearestNode(x, y), p = { x, y, node: n.node, off: n.dist }; p.walk = walk([[n.node, n.dist / FLAT]], 45); return p; }

  // one day's rides, stop to stop, in departure order
  const days = {};
  function day(k) {
    if (days[k]) return days[k];
    const dep = [], arr = [], a = [], b = [], tr = [], fl = [];
    D.trips.forEach(([p, o, s, mask], t) => {
      if (!(mask >> k & 1)) return;
      const st = D.pats[p][1], f = D.pats[p][2], off = D.profs[o]; let now = s;
      for (let i = 0; i < off.length; i++) { dep.push(now); now += off[i]; arr.push(now); a.push(st[i]); b.push(st[i + 1]); tr.push(t); fl.push((+f[i] & 1) | (+f[i + 1] & 2)); }
    });
    const ix = Array.from(dep.keys()).sort((i, j) => dep[i] - dep[j] || i - j), g = (v, T) => T.from(ix, i => v[i]);
    return days[k] = { dep: g(dep, Int16Array), arr: g(arr, Int16Array), a: g(a, Uint16Array), b: g(b, Uint16Array), tr: g(tr, Uint32Array), fl: g(fl, Uint8Array) };
  }
  const HOR = 120, board = new Int32Array(D.trips.length);
  // earliest arrival at every stop when leaving at t0
  function scan(k, access, t0) {
    const C = day(k), ready = new Float64Array(S).fill(INF), eat = new Float64Array(S).fill(INF), via = new Int32Array(S).fill(-1), on = new Int32Array(S), off = new Int32Array(S);
    for (let s = 0; s < S; s++) if (access[s] < INF) ready[s] = t0 + access[s];
    board.fill(-1);
    let lo = 0, hi = C.dep.length; while (lo < hi) { const m = (lo + hi) >> 1; if (C.dep[m] < t0) lo = m + 1; else hi = m; }
    for (let i = lo; i < C.dep.length && C.dep[i] <= t0 + HOR; i++) {
      const t = C.tr[i];
      if (board[t] < 0) { if (C.fl[i] & 1 && ready[C.a[i]] <= C.dep[i]) board[t] = i; else continue; }
      const s = C.b[i], r = C.arr[i];
      if (C.fl[i] & 2 && r < eat[s]) {
        eat[s] = r; on[s] = board[t]; off[s] = i;
        if (r + 1 < ready[s]) { ready[s] = r + 1; via[s] = s; }
        for (const [q, m] of footOf[s]) if (r + m < ready[q]) { ready[q] = r + m; via[q] = s; }
      }
    }
    return { C, eat, via, on, off, t0 };
  }
  const med = v => { v = [...v].sort((a, b) => a - b); return v[v.length >> 1]; };
  function legs(R, s) {
    const out = [];
    for (let g = 0; g < 8 && s >= 0; g++) {
      const i = R.on[s], j = R.off[s], C = R.C, ln = D.lines[D.pats[D.trips[C.tr[i]][0]][0]];
      out.unshift({ line: ln, from: C.a[i], to: s, dep: C.dep[i], arr: C.arr[j] });
      s = R.via[C.a[i]];
    }
    return out;
  }
  // typical (median) door-to-door time over an hour, leaving every 5 minutes
  function travel(p, dests, k, start) {
    const access = stopWalk(p, 15), runs = [], T = [];
    for (let t = start; t <= start + 60; t += 5) runs.push(scan(k, access, t));
    const res = dests.map(d => {
      const eg = stopWalk(d, 15), w = p.walk[d.node] + d.off / FLAT;
      const v = runs.map(R => { let b = w <= 45 ? w : INF, st = -1; for (let s = 0; s < S; s++) if (eg[s] < INF && R.eat[s] < INF) { const m = R.eat[s] + eg[s] - R.t0; if (m < b) { b = m; st = s; } } return { m: b, st, R }; });
      const m = med(v.map(x => x.m)), pick = v.find(x => x.m === m);
      if (m >= INF) return { min: null };
      return { min: m, best: Math.min(...v.map(x => x.m)), worst: Math.max(...v.map(x => x.m)), walk: pick.st < 0, leave: pick.R.t0, legs: pick.st < 0 ? [] : legs(pick.R, pick.st), egress: pick.st < 0 ? 0 : eg[pick.st] };
    });
    const seeds = [[p.node, p.off / FLAT]];
    for (let s = 0; s < S; s++) { const m = med(runs.map(R => R.eat[s] >= INF ? INF : R.eat[s] - R.t0)); if (m <= 60) seeds.push([D.stops[s][3], m + D.stops[s][4] / FLAT]); }
    return { res, reach: walk(seeds, 60) };
  }
  // departures by stop: [line, minutes, day]
  let depIx;
  function departures() {
    if (depIx) return depIx;
    depIx = Array.from({ length: S }, () => []);
    for (const [p, o, s, mask] of D.trips) { const [ln, st, f] = D.pats[p], off = D.profs[o]; let now = s; for (let i = 0; i < st.length; i++) { if (+f[i] & 1) depIx[st[i]].push([ln, now, mask]); if (i < off.length) now += off[i]; } }
    return depIx;
  }
  const SHB = [17 * 60, 41 * 60];   // Friday 17:00 to Saturday 17:00, in minutes from Friday 00:00
  function nearby(p, limit = 10) {
    const w = stopWalk(p, limit), ix = departures(), G = new Map();
    w.forEach((m, s) => {
      if (m >= INF) return;
      for (const [ln, t, mask] of ix[s]) {
        const L = D.lines[ln], key = L[1] + '|' + L[0] + '|' + L[3]; let g = G.get(key); if (!g) G.set(key, g = { line: L, st: new Map() });
        let q = g.st.get(s); if (!q) g.st.set(s, q = { stop: s, walk: m, wd: [], fr: [], sh: [], n: 0 }); q.n++;
        if (mask & 1) q.wd.push(t < 240 ? t + 1440 : t);
        if (mask & 2) (t >= SHB[0] ? q.sh : q.fr).push(t);
        if (mask & 4 && t + 1440 < SHB[1]) q.sh.push(t + 1440);
      }
    });
    return [...G.values()].map(g => {
      const q = [...g.st.values()], mx = Math.max(...q.map(x => x.n)), b = q.filter(x => x.n >= .8 * mx).sort((a, b) => a.walk - b.walk)[0], day = b.wd.filter(t => t >= 420 && t < 1140).length;
      const top = v => v.length ? v.reduce((a, b) => Math.max(a, b)) : null;
      return { line: g.line, stop: b.stop, walk: b.walk, perDay: b.wd.length, every: day >= 4 ? Math.round(720 / day) : null, last: top(b.wd), friday: top(b.fr), shabbat: b.sh.length };
    });
  }
  // Metronit: lines 1 to 5 of its operator, on roads with their own bus lanes for much of the way
  const isMetro = l => l[2] === 'סופרבוס' && /^[1-5]א?$/.test(l[0]), metroStops = new Set(D.pats.filter(p => isMetro(D.lines[p[0]])).flatMap(p => p[1]));
  // raw figures behind the score: average minutes to fixed reference places (unreachable = 120) and frequent lines nearby
  function measure(p, refs) {
    const avg = (k, t) => { const r = travel(p, refs, k, t).res; return r.reduce((a, x) => a + Math.min(120, x.min ?? 120), 0) / r.length; };
    let metro = 99; stopWalk(p, 10).forEach((m, s) => { if (m < metro && metroStops.has(s)) metro = m; });
    return { metro, day: avg(0, 480), eve: avg(0, 1260), freq: new Set(nearby(p).filter(l => l.every && l.every <= 15).map(l => l.line[1] + l.line[0])).size, shab: (avg(1, 1200) + avg(2, 660)) / 2 };
  }
  return { measure, isMetro, N, M, nx, ny, ea, eb, ec, point, travel, nearby, walk, stopWalk, scan, INF };
}
