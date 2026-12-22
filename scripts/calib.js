// ratings of 400 Haifa addresses, a quarter per run: calib.js -- 0..3
load('scripts/shim.js');
const E=makeEngine(DATA),R=makeRating(DATA,PLACES,E),H=[];for(const a of DATA.addr)if(a[1]==='חיפה')for(const h in a[4])H.push([a[0]+' '+h,...a[4][h]]);
const out=[];for(let i=+arguments[0];i<400;i+=4){const h=H[Math.floor(i*H.length/400)],p=E.point(h[1],h[2]),t=R.transit(p),w=R.walk(p);out.push({name:h[0],ai:t.ai,n:t.n,eve:t.eve.ai,fri:t.fri.ai,sat:t.sat.ai,walk:w.score,wn:w.n,flat:w.flat,parts:w.parts})}
print(JSON.stringify(out));
