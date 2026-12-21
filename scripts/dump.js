var window=globalThis; if(typeof atob==='undefined'){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';const X={};[...A].forEach((c,i)=>X[c]=i);globalThis.atob=s=>{let o=[],b=0,n=0;for(const c of s){if(!(c in X))break;b=b<<6|X[c];n+=6;if(n>=8){n-=8;o.push(String.fromCharCode(b>>n&255));b&=(1<<n)-1}}return o.join('')}}
load('site/data.js');load('site/engine.js');
let t=Date.now();const E=makeEngine(DATA);const ms=[Date.now()-t];
const H=DATA.addr.filter(a=>a[1]==='חיפה'&&Object.keys(a[4]).length);const out=[];
for(let q=0;q<16;q++){const a=H[(q*83+7)%H.length],h=Object.keys(a[4])[0],p=E.point(...a[4][h]);
 const [k,t0]=[[0,483],[0,1267],[1,1205],[2,664]][q%4],ac=E.stopWalk(p,15);t=Date.now();const R=E.scan(k,ac,t0);
 out.push({n:a[0]+' '+h,k,t0,access:ac.map(v=>v>=E.INF?null:v),eat:[...R.eat].map(v=>v>=E.INF?null:v)});ms.push(Date.now()-t)}
const a=H.find(a=>a[0]==='מסדה'),p=E.point(...a[4]['22']),ds=['40311','41511','41533','42659'].map(c=>{const s=DATA.stops.find(s=>s[5]===c);return E.point(s[1],s[2])});
t=Date.now();const trips=[[0,480],[0,1260],[1,1200],[2,660]].map(([k,s])=>({k,r:E.travel(p,ds,k,s).res}));ms.push(Date.now()-t);
print(JSON.stringify({ms,out,trips,near:E.nearby(p)}));
