/* Urbanity: what is within a walk, and how steep that walk is. */
function makeUrban(U, E) {
  const b = atob(U.el), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  const el = new Uint16Array(u8.buffer), FLAT = 75, SERVICES = ['p', 'c', 'b', 'g', 'e', 'l'], REACH = 10;
  const nearest = (p, nodes) => nodes.reduce((m, n) => Math.min(m, p.walk[n]), 60);
  function measure(p) {
    const h = el[p.node] / 10, near = U.poi.map(q => ({ k: q[0], name: q[1], bar: q[4], min: p.walk[q[2]] + q[3] / FLAT, up: el[q[2]] / 10 - h })), here = near.filter(q => q.min <= REACH);
    // 10 metres up or down cost about as much as a minute on the flat
    const cost = q => q ? q.min + Math.abs(q.up) / 10 : 30, closest = k => near.filter(q => q.k === k && q.min <= 30).sort((a, b) => cost(a) - cost(b))[0] || null, shop = closest('s'), small = closest('m');
    let s = 0, n = 0; for (let i = 0; i < E.N; i++) if (p.walk[i] >= 5 && p.walk[i] <= 7) { s += Math.abs(el[i] / 10 - h); n++; }
    const street = U.street.filter(([q, m]) => p.walk[q] + m / FLAT <= REACH).length;
    return { street, food: here.filter(q => q.k === 'f').length, bars: here.filter(q => q.bar).length, shop, super: cost(shop), small, mini: Math.min(cost(small), cost(shop)),
      climb: n ? s / n : 0, services: SERVICES.filter(k => here.some(q => q.k === k)), svc: SERVICES.filter(k => here.some(q => q.k === k)).length, green: nearest(p, U.green), bike: nearest(p, U.bike) };
  }
  return { measure, el };
}
