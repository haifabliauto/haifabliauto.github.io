var window=globalThis; if(typeof atob==='undefined'){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';const X={};[...A].forEach((c,i)=>X[c]=i);globalThis.atob=s=>{let o=[],b=0,n=0;for(const c of s){if(!(c in X))break;b=b<<6|X[c];n+=6;if(n>=8){n-=8;o.push(String.fromCharCode(b>>n&255));b&=(1<<n)-1}}return o.join('')}}
load('site/data.js');load('site/engine.js');
load('site/places.js');load('site/urban.js');const E=makeEngine(DATA),V=makeUrban(URBAN,E),D=DATA,c=k=>{const s=D.stops.find(s=>s[5]===k);return [s[1],s[2]]},pl=(L,n)=>{const p=L.find(p=>p[0].startsWith(n));return [p[1],p[2]]};
const refs=[c('41511'),c('40311'),c('17300'),c('42659'),c('41533'),c('47529'),pl(D.hoods,'מרכז הכרמל')].map(p=>E.point(...p));
const H=[];for(const a of D.addr)if(a[1]==='חיפה')for(const h in a[4])H.push([a[0]+' '+h,...a[4][h]]);
const part=+arguments[0],n=400,out=[];for(let i=part;i<n;i+=4){const h=H[Math.floor(i*H.length/n)];const m=V.measure(E.point(h[1],h[2]));out.push({n:h[0],...m,shop:m.shop&&[m.shop.name,m.shop.min,m.shop.up],small:m.small&&[m.small.name,m.small.min,m.small.up]})}
print(JSON.stringify(out));