{
const D = window.DATA, E = makeEngine(D), $ = i => document.getElementById(i), INF = E.INF;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clock = t => t == null ? '<span class="no">אין</span>' : `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const PER = [['יום חול, 8:00', 0, 480], ['יום חול, 21:00', 0, 1260], ['ליל שבת, 20:00', 1, 1200], ['שבת, 11:00', 2, 660]];
const KIND = { r: 'רכבת', c: 'כרמלית', k: 'רכבלית' }, badge = l => KIND[l[1]] || (E.isMetro(l) ? 'מטרונית ' + l[0] : l[0]);
const tcol = m => m == null ? 4 : m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : 4;
const css = n => { const e = document.createElement('i'); e.style.color = `var(--${n})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

// ---- places and search
const code = c => { const s = D.stops.find(s => s[5] === c); return s && [s[1], s[2]]; }, place = (L, n) => { const p = L.find(p => p[0] === n); return p && [p[1], p[2]]; };
const PRE = [['אוניברסיטת חיפה', code('41511')], ['הטכניון', code('40311')], ['כיכר פריז', code('17300')], ['חוף הכרמל', code('42659')], ['מרכזית המפרץ', code('41533')], ['שוק תלפיות', code('47529')], ['מרכז הכרמל', place(D.hoods, 'מרכז הכרמל')]].filter(p => p[1]).map(p => ({ name: p[0], x: p[1][0], y: p[1][1] }));
const norm = s => s.replace(/["'״׳`]/g, '').replace(/קריית/g, 'קרית').replace(/[-–,.]/g, ' ').replace(/^(רחוב|רח|שדרות|שד) /, '').replace(/\s+/g, ' ').trim();
const IX = [...D.addr.map(a => ({ n: norm(a[0]), a })), ...D.hoods.filter(h => h[3] !== 'city').map(h => ({ n: norm(h[0]), p: h, k: 'שכונה' })), ...D.places.map(h => ({ n: norm(h[0]), p: h, k: 'מקום' })), ...[...new Map(D.stops.map(s => [s[0], s])).values()].map(s => ({ n: norm(s[0]), p: s, k: 'תחנה' }))];
function search(q) {
  const m = q.trim().match(/^(.*?)[\s,]+(\d+)\s*[א-ת]?\s*(?:,?\s*(?:חיפה))?$/), num = m && m[2], t = norm(m ? m[1] : q).replace(/ חיפה$/, ''); if (t.length < 2) return [];
  return IX.map(e => ({ e, r: e.n === t ? 0 : e.n.startsWith(t) ? 1 : (' ' + e.n).includes(' ' + t) ? 2 : 9 })).filter(x => x.r < 9)
    .sort((a, b) => a.r + (a.e.a ? (a.e.a[1] === 'חיפה' ? 0 : .4) : .6 ) - b.r - (b.e.a ? (b.e.a[1] === 'חיפה' ? 0 : .4) : .6) || a.e.n.length - b.e.n.length).slice(0, 8).map(({ e }) => {
      if (!e.a) return { name: e.p[0], sub: e.k, x: e.p[1], y: e.p[2] };
      const [n, c, x, y, h] = e.a, nm = n + (num ? ' ' + num : ''), base = { name: nm, sub: c };
      if (!num) return { ...base, x, y, note: 'בלי מספר בית: מוצג אמצע הרחוב.' };
      if (h[num]) return { ...base, x: h[num][0], y: h[num][1] };
      const k = Object.keys(h).filter(v => /^\d+/.test(v)).sort((a, b) => Math.abs(parseInt(a) - num) - Math.abs(parseInt(b) - num))[0];
      if (k && Math.abs(parseInt(k) - num) <= 20) return { ...base, x: h[k][0], y: h[k][1], note: `מספר ${num} לא מופיע במפה, אז החישוב הוא ממספר ${k}. אפשר לדייק בלחיצה על המפה.` };
      return { ...base, x, y, note: `מספר ${num} לא מופיע במפה, אז החישוב הוא מאמצע הרחוב. אפשר לדייק בלחיצה על המפה.` };
    });
}
function combo(inp, list, pick) {
  let R = [], cur = 0;
  const show = () => { R = search(inp.value); cur = 0; draw(); }, close = () => { list.hidden = true; inp.setAttribute('aria-expanded', false); inp.removeAttribute('aria-activedescendant'); };
  const draw = () => { const v = inp.value.trim().length > 1; list.hidden = !v; inp.setAttribute('aria-expanded', v); list.innerHTML = R.map((r, i) => `<li id="${list.id}${i}" role="option" aria-selected="${i === cur}" data-i="${i}">${esc(r.name)} <small>${esc(r.sub)}</small></li>`).join('') || '<li>לא נמצא. אפשר לנסות בלי מספר בית, או ללחוץ על המפה.</li>'; if (R.length) inp.setAttribute('aria-activedescendant', list.id + cur); };
  const go = i => { if (!R[i]) return; close(); pick(R[i]); };
  inp.addEventListener('input', show); inp.addEventListener('focus', () => { inp.select(); });
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (R.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : R.length - 1)) % R.length; draw(); } } else if (e.key === 'Enter') { if (list.hidden) show(); go(cur); } else if (e.key === 'Escape') close(); });
  list.addEventListener('pointerdown', e => e.preventDefault()); list.addEventListener('click', e => { const l = e.target.closest('[data-i]'); if (l) go(+l.dataset.i); }); inp.addEventListener('blur', close);
}

// ---- state
const id = p => p.x + ',' + p.y;
const first = search('מסדה 22')[0], KEY = 'haifa-carfree-1';
let st = { home: first, dests: PRE, saved: [], per: 0 }, sample = true;
// version 3 changed the default places: swap the old defaults, keep whatever the person added
const OLD = ['בית חולים רמב״ם', 'גרנד קניון'], NEW = ['כיכר פריז', 'שוק תלפיות'], renew = L => { const keep = L.filter(d => d.sub || !OLD.includes(d.name)), add = PRE.filter(p => NEW.includes(p.name) && !keep.some(d => id(d) === id(p))); return [...keep, ...add]; };
const load = s => { if (s && s.home && Array.isArray(s.dests) && Array.isArray(s.saved)) { st = { home: s.home, dests: s.v >= 3 ? s.dests : renew(s.dests), saved: s.saved, per: PER[s.per] ? s.per : 0 }; sample = !!s.sample; } };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...st, sample, v: 3 })); } catch (e) {} };
const pts = new Map(), pt = p => { if (!pts.has(id(p))) pts.set(id(p), E.point(p.x, p.y)); return pts.get(id(p)); };
const cache = new Map(), trip = p => { const k = [id(p), st.per, st.dests.map(id)].join('|'); if (!cache.has(k)) cache.set(k, E.travel(pt(p), st.dests.map(pt), PER[st.per][1], PER[st.per][2])); return cache.get(k); };
const nears = new Map(), near = p => { if (!nears.has(id(p))) nears.set(id(p), E.nearby(pt(p))); return nears.get(id(p)); };
const summary = L => { const w = L.filter(l => l.last != null).sort((a, b) => b.last - a.last)[0], s = L.filter(l => l.shabbat); return { walk: L.length ? Math.min(...L.map(l => l.walk)) : null, last: w, sh: s.reduce((a, l) => a + l.shabbat, 0), shl: [...new Set(s.map(l => badge(l.line)))], often: new Set(L.filter(l => l.every && l.every <= 15).map(l => l.line[1] + l.line[0])).size }; };

// ---- scores. Transit always uses the same seven reference places, so addresses stay comparable
const refs = PRE.map(p => E.point(p.x, p.y)), V = makeUrban(window.URBAN, E), memo = f => { const c = new Map(); return p => { if (!c.has(id(p))) c.set(id(p), f(p)); return c.get(id(p)); }; };
const transit = memo(p => { const m = E.measure(pt(p), refs); return { m, ...TRANSIT.of(m) }; });
const urban = memo(p => { const u = V.measure(pt(p)), m = { ...u, eat: Math.sqrt(u.food), life: Math.sqrt(u.street) }; return { m, ...URBANITY.of(m) }; });
const mins = v => { v = Math.max(1, Math.round(v)); return v === 1 ? 'דקה' : v + ' דק׳'; }, slope = q => Math.abs(q.up) < 8 ? '' : `, ${q.up > 0 ? 'בעלייה' : 'בירידה'} של ${Math.round(Math.abs(q.up))} מ׳`;
const CARDS = {
  score: { title: 'ציון תחב״צ', S: TRANSIT, get: transit,
    band: [[9, 'מצוין לחיים בלי אוטו', 'אפשר לנהל כאן את רוב היום-יום בלי אוטו ובלי הרבה תכנון.'], [7, 'מתאים לחיים בלי אוטו', 'רוב הנסיעות נוחות, ומדי פעם צריך לתכנן מראש.'], [5, 'אפשרי, עם פשרות', 'אפשר להסתדר בלי אוטו, אבל חלק מהנסיעות ידרשו זמן ותכנון.'], [3, 'מאתגר בלי אוטו', 'הרבה נסיעות יהיו ארוכות או תלויות בלוח הזמנים, וכדאי לבדוק היטב את המסלולים הקבועים שלך.'], [0, 'קשה מאוד בלי אוטו', 'בלי אוטו, מונית או אופניים יהיה קשה להתנהל מכאן ביום-יום.']],
    part: { day: ['יום חול', m => mins(m.day) + ' בממוצע'], freq: ['קווים תדירים', m => m.freq ? m.freq + (m.metro <= 10 ? ', כולל מטרונית' : '') : 'אין'], shab: ['שבת', m => m.shab >= 119 ? 'כמעט אין' : mins(m.shab) + ' בממוצע'], eve: ['ערב', m => m.eve >= 119 ? 'כמעט אין' : mins(m.eve) + ' בממוצע'] },
    why: {
      day: (m, g) => `${g ? 'הנסיעות ביום חול קצרות' : 'הנסיעות ביום חול ארוכות יחסית'}, בממוצע ${Math.round(m.day)} דק׳ ליעדים מרכזיים בעיר`,
      eve: (m, g) => m.eve >= 119 ? 'בערב כמעט אין איך להגיע ליעדים המרכזיים' : `${g ? 'הנסיעות בערב קצרות יחסית' : 'בערב הנסיעות מתארכות'}, בממוצע ${Math.round(m.eve)} דק׳`,
      freq: (m, g) => m.freq === 0 ? 'אין במרחק הליכה קו שעובר כל 15 דקות' : m.freq === 1 ? 'יש במרחק הליכה רק קו אחד שעובר כל 15 דקות או פחות' : `יש במרחק הליכה ${g ? '' : 'רק '}${m.freq} קווים שעוברים כל 15 דקות או פחות`,
      shab: (m, g) => m.shab >= 119 ? 'בשבת כמעט אין נסיעות אפשריות' : g ? 'יחסית לחיפה, יש כאן שירות טוב בשבת' : 'בשבת השירות מצומצם, והנסיעות ארוכות יותר מביום חול' } },
  urb: { title: 'ציון אורבניות', S: URBANITY, get: urban,
    band: [[9, 'כמעט הכול במרחק הליכה', 'אפשר לצאת מהבית ולסדר ברגל כמעט כל מה שצריך, וגם לבלות.'], [7, 'שכונה הליכתית', 'רוב הדברים היומיומיים נמצאים במרחק הליכה נוח.'], [5, 'הליכתי חלקית', 'חלק מהדברים קרובים, ולאחרים צריך ללכת יותר או לנסוע.'], [3, 'מעט דברים בסביבה', 'לרוב הסידורים והבילויים צריך לצאת מהשכונה.'], [0, 'כמעט הכול רחוק', 'כמעט לכל דבר צריך לנסוע או ללכת הרבה.']],
    part: { life: ['רחוב חי', m => m.street ? m.street === 1 ? 'עסק אחד ברחוב' : m.street + ' עסקים ברחוב' : 'אין עסקים ברחוב'], eat: ['אוכל ובילוי', m => m.food ? m.food === 1 ? 'מקום אחד' : m.food + ' מקומות' : 'לא נמצא'], super: ['סופר', m => m.shop ? mins(m.shop.min) + slope(m.shop) : 'לא נמצא'], mini: ['מכולת', m => m.small ? mins(m.small.min) + slope(m.small) : 'לא נמצא'], climb: ['שיפוע', m => `כ-${Math.round(m.climb)} מ׳`], svc: ['שירותים', m => `${m.svc} מתוך 6 סוגים`], green: ['פארק, טיילת או ים', m => m.green >= 30 ? 'לא נמצא' : mins(m.green)], bike: ['שביל אופניים', m => m.bike >= 45 ? 'לא נמצא' : mins(m.bike)] },
    why: {
      life: (m, g) => g ? `יש רחובות חיים, עם ${m.street} חנויות ובתי עסק עד 10 דקות הליכה` : m.street < 5 ? 'כמעט אין חנויות או בתי קפה לאורך הרחובות' : `יש רק ${m.street} חנויות ובתי עסק לאורך הרחובות בסביבה`,
      eat: (m, g) => m.food === 0 ? 'לא נמצאו בתי קפה, מסעדות או ברים עד 10 דקות הליכה' : m.food === 1 ? 'נמצא רק מקום אחד לאכול או לשתות בו עד 10 דקות הליכה' : `יש ${g ? '' : 'רק '}${m.food} בתי קפה, מסעדות וברים עד 10 דקות הליכה`,
      super: m => !m.shop ? 'לא נמצא סופר עד חצי שעה הליכה' : `${m.shop.name ? 'הסופר הקרוב, ' + m.shop.name + ',' : 'הסופר הקרוב'} נמצא במרחק ${mins(m.shop.min)} הליכה${slope(m.shop)}`,
      mini: (m, g) => g ? 'יש חנות מזון קרובה לקניות קטנות' : 'אין מכולת או סופר ממש קרובים',
      climb: (m, g) => g ? 'הסביבה הקרובה נוחה להליכה, בלי עליות קשות' : `האזור תלול: אחרי כ-6 דקות הליכה כבר עולים או יורדים בממוצע ${Math.round(m.climb)} מ׳`,
      svc: (m, g) => `${g ? 'רוב השירותים היומיומיים קרובים' : 'חסרים שירותים בסביבה'} (${m.svc} מתוך 6 סוגים)`,
      green: (m, g) => m.green >= 30 ? 'לא נמצא מקום פתוח קרוב' : `${g ? 'יש פארק, טיילת או חוף' : 'הפארק או הטיילת הקרובים'} במרחק ${mins(m.green)} הליכה`,
      bike: (m, g) => g ? `יש שביל אופניים במרחק ${mins(m.bike)} הליכה` : 'אין שביל אופניים קרוב' } }
};
function drawCard(el, p) {
  const c = CARDS[el], s = c.get(p), b = c.band.find(b => s.n >= b[0]), K = Object.keys(c.part), w = k => c.S.parts[k][2];
  const good = K.filter(k => s.parts[k] >= 6).sort((x, y) => w(y) * s.parts[y] - w(x) * s.parts[x]), bad = K.filter(k => s.parts[k] < 6).sort((x, y) => w(y) * (10 - s.parts[y]) - w(x) * (10 - s.parts[x]));
  const G = k => c.why[k](s.m, true), B = k => c.why[k](s.m, false), why = good.length && bad.length ? `מה עוזר: ${G(good[0])}. מה מוריד: ${B(bad[0])}.` : good.length ? good.slice(0, 2).map(G).join('. ') + '.' : bad.slice(0, 2).map(B).join('. ') + '.';
  const rank = s.better >= 99 ? 'מהציונים הגבוהים בעיר' : s.better <= 1 ? 'מהציונים הנמוכים בעיר' : `גבוה יותר מכ-${s.better}% מהכתובות בחיפה`;
  $(el).innerHTML = `<h2>${c.title}</h2><div class="big"><div class="num">${s.n}</div><div><h3>${b[1]}</h3><span>מתוך 10, ${rank}</span></div></div><p>${b[2]} ${esc(why)}</p><dl>${K.map(k => `<div><dt>${c.part[k][0]}</dt><dd>${esc(c.part[k][1](s.m))}<i role="img" aria-label="${Math.round(s.parts[k])} מתוך 10" style="--w:${Math.max(3, s.parts[k] * 10)}%"></i></dd></div>`).join('')}</dl>`;
}

// ---- panels
let all = false;
function render() {
  keep(); const T = trip(st.home), L = near(st.home), s = summary(L), H = st.home;
  $('note').textContent = (sample ? 'כתובת לדוגמה: ' : 'מוצג: ') + H.name + (H.sub && H.sub !== 'תחנה' ? ', ' + H.sub : '') + '. ' + (H.note || '');
  $('per').innerHTML = PER.map((p, i) => `<button id="p${i}" data-i="${i}" aria-pressed="${i === st.per}">${p[0].replace(/, (.*)/, "<b>$1</b>")}</button>`).join('');
  const open = new Set([...document.querySelectorAll('.d[open]')].map(d => d.dataset.k));
  $('dests').innerHTML = st.dests.map((d, i) => ({ d, i, r: T.res[i] })).sort((a, b) => (a.r.min ?? INF) - (b.r.min ?? INF)).map(({ d, i, r }) => {
    const m = r.min == null ? null : Math.round(r.min), c = tcol(m);
    const how = m == null ? `<p>לא נמצא מסלול של עד שעתיים בזמן הזה.</p>` : r.walk ? `<p>הכי מהר ברגל.</p>` : `<p>לפי שעת היציאה: ${Math.round(r.best)}${r.worst >= INF ? ' דק׳ או יותר, ולפעמים אין מסלול' : `–${Math.round(r.worst)} דק׳`}. לדוגמה, יציאה ב-${clock(r.leave)}:</p><ol>${r.legs.map(l => `<li><b class="ln" style="font-size:14px">${esc(badge(l.line))}</b> ב-${clock(l.dep)} מתחנת ${esc(D.stops[l.from][0])}, ירידה ב-${clock(l.arr)} בתחנת ${esc(D.stops[l.to][0])}</li>`).join('')}<li>הליכה של ${Math.max(1, Math.round(r.egress))} דק׳ ליעד</li></ol>`;
    return `<details class="d" data-k="${id(d)}"${open.has(id(d)) ? ' open' : ''}><summary><span>${esc(d.name)}</span><b>${m == null ? 'אין' : m + ' דק׳'}</b><span class="bar"><i style="width:${m == null ? 0 : Math.min(100, m / .9)}%;background:var(--t${c})"></i></span></summary><div class="x">${how}<button class="rm" data-rm="${i}">הסרת היעד</button></div></details>`;
  }).join('') || '<p>אין יעדים. אפשר להוסיף למטה.</p>';
  $('facts').innerHTML = [[s.walk == null ? 'אין' : Math.max(1, Math.round(s.walk)) + ' דק׳', s.walk == null ? 'תחנה במרחק 10 דקות הליכה' : 'הליכה לתחנה הקרובה'], [s.often, 'קווים שעוברים ביום חול כל 15 דקות או פחות'], [s.last ? clock(s.last.last) : 'אין', s.last ? `היציאה האחרונה ביום חול כולל קווי לילה, ${KIND[s.last.line[1]] || E.isMetro(s.last.line) ? esc(badge(s.last.line)) : 'קו ' + esc(s.last.line[0])}` : 'יציאות ביום חול'], [s.sh || 'אין', s.sh ? `יציאות בשבת מתחנות קרובות: ${s.shl.slice(0, 6).map(esc).join(', ')}` : 'תחבורה ציבורית בשבת במרחק הליכה']].map(f => `<div><strong>${f[0]}</strong><span>${f[1]}</span></div>`).join('');
  const LL = [...L].sort((a, b) => (a.every ?? 999) - (b.every ?? 999) || b.perDay - a.perDay), row = l => `<tr><th scope="row"><span class="ln">${esc(badge(l.line))}</span> ${esc(l.line[3])}<br><span class="mute">${esc(D.stops[l.stop][0])}, ${Math.max(1, Math.round(l.walk))} דק׳ הליכה</span></th><td data-l="ביום חול">${l.every ? 'כל ' + l.every + ' דק׳' : l.perDay ? 'נדיר' : '<span class="no">אין</span>'}</td><td data-l="אחרון">${clock(l.last)}</td><td data-l="אחרון בשישי">${clock(l.friday)}</td><td data-l="בשבת">${l.shabbat || '<span class="no">אין</span>'}</td></tr>`;
  $('lines').tBodies[0].innerHTML = (all ? LL : LL.slice(0, 10)).map(row).join('') || '<tr><td colspan="5">אין תחנות במרחק 10 דקות הליכה.</td></tr>';
  $('more').hidden = LL.length <= 10; $('more').textContent = all ? 'להציג פחות' : `להציג את כל ${LL.length} הקווים`;
  const has = st.saved.some(p => id(p) === id(H)); $('save').disabled = has || st.saved.length >= 4; $('save').textContent = has ? 'נשמר להשוואה' : st.saved.length >= 4 ? 'אפשר לשמור עד 4' : 'שמירה להשוואה';
  drawCard('score', H); drawCard('urb', H); compare(); paint();
}
function compare() {
  $('cmph').textContent = st.saved.length ? `זמנים בדקות, ${PER[st.per][0]}. התוצאה הטובה בכל שורה מודגשת.` : 'עוד אין כתובות שמורות. חיפוש כתובת ואז ״שמירה להשוואה״ יוסיפו אותה לכאן, עד 4 כתובות.';
  if (!st.saved.length) return $('cmp').innerHTML = '';
  const T = st.saved.map(trip), S = st.saved.map(p => summary(near(p))), rows = [['ציון תחב״צ', st.saved.map(p => transit(p).n), 1, v => v], ['ציון אורבניות', st.saved.map(p => urban(p).n), 1, v => v], ...st.dests.map((d, i) => [d.name, T.map(t => t.res[i].min == null ? null : Math.round(t.res[i].min)), -1, v => v]), ['היציאה האחרונה ביום חול', S.map(s => s.last ? s.last.last : null), 1, clock], ['יציאות בשבת', S.map(s => s.sh), 1, v => v]];
  $('cmp').innerHTML = `<thead><tr><td></td>${st.saved.map((p, i) => `<th scope="col">${esc(p.name)}<br><button data-del="${i}">הסרה</button></th>`).join('')}</tr></thead><tbody>${rows.map(([n, v, dir, f]) => { const ok = v.filter(x => x != null), b = dir < 0 ? Math.min(...ok) : Math.max(...ok); return `<tr><th scope="row">${esc(n)}</th>${v.map(x => `<td class="${v.length > 1 && x === b && ok.some(y => y !== b) ? 'win' : ''}">${x == null ? 'אין' : f(x)}</td>`).join('')}</tr>`; }).join('')}</tbody>`;
}

// ---- map
const cv = $('map'), cx = cv.getContext('2d'); let vw = null, W = 0, Hh = 0, CX = 0, C = {};
const colors = () => { C = Object.fromEntries(['t0', 't1', 't2', 't3', 't4', 'water', 'land', 'ink', 'bg'].map(n => [n, css(n)])); };
const sea = new Path2D(); D.coast.forEach(c => { c.forEach((p, i) => i ? sea.lineTo(...p) : sea.moveTo(...p)); sea.lineTo(-20000, 35523); sea.lineTo(-20000, -6000); sea.lineTo(12000, -6000); sea.closePath(); });
let raf = 0; const paint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
const sx = x => (x - vw.x) * vw.k + CX, sy = y => (y - vw.y) * vw.k + Hh / 2;
function draw() {
  if (!W) return; if (!vw) vw = { x: st.home.x, y: st.home.y, k: Math.max(CX * 2, 420) / 7000 };
  const r = devicePixelRatio || 1, R = trip(st.home).reach, k = vw.k; cx.setTransform(r, 0, 0, r, 0, 0); cx.fillStyle = C.land; cx.fillRect(0, 0, W, Hh);
  cx.setTransform(r * k, 0, 0, r * k, r * (CX - vw.x * k), r * (Hh / 2 - vw.y * k)); cx.fillStyle = C.water; cx.fill(sea);
  const B = Array.from({ length: 5 }, () => [new Path2D(), new Path2D()]), pad = 100, x0 = vw.x - CX / k - pad, x1 = vw.x + (W - CX) / k + pad, y0 = vw.y - Hh / 2 / k - pad, y1 = vw.y + Hh / 2 / k + pad;
  for (let i = 0; i < E.M; i++) { const a = E.ea[i], b = E.eb[i], ax = E.nx[a], ay = E.ny[a]; if (ax < x0 || ax > x1 || ay < y0 || ay > y1) continue; const m = Math.max(R[a], R[b]), p = B[m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : 4][E.ec[i] < 2 ? 0 : 1]; p.moveTo(ax, ay); p.lineTo(E.nx[b], E.ny[b]); }
  cx.lineCap = 'round'; for (let j = 4; j >= 0; j--) { cx.strokeStyle = C['t' + j]; cx.lineWidth = Math.max(9, .8 / k); cx.stroke(B[j][1]); cx.lineWidth = Math.max(18, 1.7 / k); cx.stroke(B[j][0]); }
  cx.setTransform(r, 0, 0, r, 0, 0); cx.textAlign = 'center'; cx.direction = 'rtl'; cx.lineJoin = 'round';
  const used = [], label = (t, x, y, w, dot) => { cx.font = `${w} ${w > 600 ? 15 : 13}px -apple-system,system-ui,Arial`; const l = cx.measureText(t).width / 2 + 4, b = [x - l, y - 16, x + l, y + 6]; if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > Hh || used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return; used.push(b); cx.lineWidth = 4; cx.strokeStyle = C.bg; cx.strokeText(t, x, y); cx.fillStyle = C.ink; cx.fillText(t, x, y); };
  const hx = sx(st.home.x), hy = sy(st.home.y); used.push([hx - 12, hy - 34, hx + 12, hy + 4], [0, 0, 64, 116]);
  for (const d of st.dests) { const x = sx(d.x), y = sy(d.y); cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fillStyle = C.ink; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = C.bg; cx.stroke(); label(d.name, x, y - 11, 700); }
  for (const h of D.hoods) if (h[3] !== 'city') label(h[0], sx(h[1]), sy(h[2]), 500);
  cx.beginPath(); cx.moveTo(hx, hy); cx.bezierCurveTo(hx - 4, hy - 10, hx - 12, hy - 14, hx - 12, hy - 22); cx.arc(hx, hy - 22, 12, Math.PI, 0); cx.bezierCurveTo(hx + 12, hy - 14, hx + 4, hy - 10, hx, hy); cx.fillStyle = C.ink; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = C.bg; cx.stroke(); cx.beginPath(); cx.arc(hx, hy - 22, 4.5, 0, 7); cx.fillStyle = C.bg; cx.fill();
}
const clampv = () => { vw.k = Math.min(.8, Math.max(.025, vw.k)); vw.x = Math.min(D.w, Math.max(0, vw.x)); vw.y = Math.min(D.h, Math.max(0, vw.y)); paint(); };
const P = new Map(); let moved = 0;
cv.addEventListener('pointerdown', e => { if (!P.size) moved = 0; P.set(e.pointerId, [e.offsetX, e.offsetY]); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY], q = [...P.entries()].find(([i]) => i !== e.pointerId), dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (q) { const d = v => Math.hypot(v[0] - q[1][0], v[1] - q[1][1]); vw.k *= d(n) / Math.max(1, d(o)); vw.x -= dx / 2 / vw.k; vw.y -= dy / 2 / vw.k; } else if (moved > 6) { vw.x -= dx / vw.k; vw.y -= dy / vw.k; } P.set(e.pointerId, n); clampv(); });
cv.addEventListener('pointercancel', e => { P.delete(e.pointerId); moved = 99; });
cv.addEventListener('pointerup', e => { P.delete(e.pointerId); if (moved > 6 || P.size) return; const x = Math.round(vw.x + (e.offsetX - CX) / vw.k), y = Math.round(vw.y + (e.offsetY - Hh / 2) / vw.k); if (x < 0 || y < 0 || x > D.w || y > D.h) return;
  if (E.point(x, y).off > 400) { $('note').textContent = 'אין שם רחובות. כדאי לבחור נקודה ליד רחוב.'; return; }
  let b = [250, null]; for (const a of D.addr) for (const h in a[4]) { const d = Math.hypot(a[4][h][0] - x, a[4][h][1] - y); if (d < b[0]) b = [d, a[0] + ' ' + h]; } setHome({ name: b[1] ? 'ליד ' + b[1] : 'נקודה על המפה', sub: '', x, y }, true); });
const zoom = f => { vw.k *= f; clampv(); }; $('zi').onclick = () => zoom(1.5); $('zo').onclick = () => zoom(1 / 1.5);

// ---- how fresh the timetable is
const day = s => new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)), he = s => day(s).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
$('dates').textContent = `הזמנים מבוססים על לוח הזמנים המתוכנן של משרד התחבורה${D.feed ? ` (קובץ מ-${he(D.feed)})` : ''}, לפי שלושה ימים לדוגמה: ${D.days.map(he).join(', ')}. האיחורים והביטולים בפועל לא נכללים.`;
if (Date.now() > +day(D.until) + 864e5) { $('old').hidden = false; $('old').textContent = `לוח הזמנים כאן היה בתוקף עד ${he(D.until)}. ייתכן שקווים וזמנים השתנו מאז.`; }

// ---- wiring
function setHome(h, stay) { $('ql').hidden = true; $('q').setAttribute('aria-expanded', false); st.home = h; sample = false; all = false; if (vw && !stay) { vw.x = h.x; vw.y = h.y; } $('q').value = h.name; render(); }
combo($('q'), $('ql'), r => { setHome(r); $('q').blur(); });
combo($('q2'), $('ql2'), r => { if (!st.dests.some(d => id(d) === id(r))) st.dests = [...st.dests, r]; $('q2').value = ''; render(); });
$('per').onclick = e => { const b = e.target.closest('button'); if (b) { st.per = +b.dataset.i; render(); $('p' + st.per).focus(); } };
$('dests').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { st.dests = st.dests.filter((_, i) => i !== +b.dataset.rm); render(); } };
$('save').onclick = () => { st.saved = [...st.saved, st.home]; sample = false; render(); };
$('cmp').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { st.saved = st.saved.filter((_, i) => i !== +b.dataset.del); render(); } };
$('more').onclick = () => { all = !all; render(); };
const boot = s => { load(s); $('q').value = st.home.name; colors(); render(); const ro = new ResizeObserver(() => { W = cv.clientWidth; Hh = cv.clientHeight; CX = (innerWidth > 820 ? W - 426 : W) / 2; const r = devicePixelRatio || 1; cv.width = W * r; cv.height = Hh * r; draw(); }); ro.observe(cv); };
const re = () => { colors(); paint(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', re); new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); document.fonts?.ready.then(paint);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ ...st, sample, v: 3 })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
