"""Places and heights, attached to the walking network. The place types are those of the Walk Score method. usage: places.py <osm_dir> <dem_dir>"""
import json,sys,math,gzip,struct,array,base64,collections,re
O,H=sys.argv[1:3]; S,W,N,E=32.74,34.94,32.86,35.09; KX=111320*math.cos(math.radians(32.8)); KY=110900
D=json.loads(open('site/data.js').read()[12:-1]); u=lambda s:array.array('H',base64.b64decode(s))
NX=list(zip(u(D['nx']),u(D['ny']))); xy=lambda la,lo:((lo-W)*KX,(N-la)*KY)
grid=collections.defaultdict(list)
for i,(x,y) in enumerate(NX): grid[x//100,y//100].append(i)
def near(x,y):
    gx,gy=int(x//100),int(y//100); best=(1e9,-1)
    for r in range(4):
        for i in range(gx-r,gx+r+1):
            for j in range(gy-r,gy+r+1):
                if max(abs(i-gx),abs(j-gy))==r:
                    for n in grid.get((i,j),()): best=min(best,(math.dist(NX[n],(x,y)),n))
        if best[0]<r*100: break
    return best
# heights: 1 arc-second tiles, lightly smoothed because roofs and trees add noise
T={lo:gzip.open(f'{H}/N32E0{lo}.hgt.gz').read() for lo in(34,35)}
def px(r,c):       # row from lat 33 down, column from lon 34 east
    lo=34 if c<3600 else 35; v=struct.unpack_from('>h',T[lo],2*(r*3601+c-3600*(lo-34)))[0]; return max(v,0)
r0,r1,c0,c1=int((33-N)*3600)-4,int((33-S)*3600)+5,int((W-34)*3600)-4,int((E-34)*3600)+5
K=[1,2,3,2,1]; raw={(r,c):px(r,c) for r in range(r0-2,r1+3) for c in range(c0-2,c1+3)}
Z={(r,c):sum(K[i]*K[j]*raw[r+i-2,c+j-2] for i in range(5) for j in range(5))/81 for r in range(r0,r1+1) for c in range(c0,c1+1)}
def height(x,y):
    r=(33-(N-y/KY))*3600; c=(W+x/KX-34)*3600; a,b=int(r),int(c); f,g=r-a,c-b
    return (Z[a,b]*(1-g)+Z[a,b+1]*g)*(1-f)+(Z[a+1,b]*(1-g)+Z[a+1,b+1]*g)*f
el=[round(height(*p)*10) for p in NX]
for s in D['stops']:
    if s[5] in('17300','17306','41511','42659'): print('height',s[0],round(height(s[1],s[2])),'m')
KIND={**dict.fromkeys(['restaurant','fast_food','bar','pub','food_court'],'r'),'cafe':'c','bank':'b','school':'e','library':'k',**dict.fromkeys(['cinema','theatre','arts_centre'],'n')}
SHOP={'supermarket':'g','convenience':'m','books':'k',**dict.fromkeys('clothes shoes department_store mall gift jewelry furniture electronics computer mobile_phone houseware home toys sports variety_store cosmetics optician stationery bicycle musical_instrument baby_goods hardware doityourself lighting bed curtain photo florist pet'.split(),'s')}
# the map calls many small groceries supermarkets: only known chains and buildings of 400 square metres or more count as one here
CHAIN=re.compile(r"שופרסל|שופרשל|shufersal|יש בשכונה|רמי לוי|אושר עד|victory|ויקטורי|מגה ב|carrefour|קרפור|טיב טעם|סטופמרקט|יינות ביתן|קשת טעמים|קואופ|am:pm|מחסני|махсаней|דבאח|רוסמן מרקט",re.I)
OTHER=re.compile('ניצת הדובדבן|טאיו|שוק פירות')
def grocer(name,P):
    if OTHER.search(name): return None
    a=abs(sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(P,P[1:]+P[:1])))/2 if len(P)>3 else 0
    if CHAIN.search(name) or a>=400: return 'g'
    small.append(name or '-'); return 'm'
small=[]
poi=[];green=set();seen=set();skipped=[]
for e in [e for f in('poi','street','culture') for e in json.load(gzip.open(f'{O}/{f}.json.gz'))['elements']]+json.load(open('data/fixes.json')):
    t=e['tags']; nm=t.get('name:he') or t.get('name') or ''
    if 'סגור' in nm or t.get('access') in('private','no') or t.get('garden:type') in('private','residential') or t.get('disused')=='yes': continue
    g=e.get('geometry') or [q for m in e.get('members',[]) for q in m.get('geometry',[])] or [e]
    if 'center' in e: g=[e['center']]
    P=[xy(q['lat'],q['lon']) for q in g if q and 'lat' in q]
    if not P: skipped.append((e.get('type'),nm)); continue
    k=KIND.get(t.get('amenity')) or SHOP.get(t.get('shop')) or ('n' if t.get('tourism') in('museum','gallery','zoo','aquarium') else None)
    if k=='g': k=grocer(nm,P)
    if k:
        x=sum(p[0] for p in P)/len(P); y=sum(p[1] for p in P)/len(P); d,n=near(x,y)
        if n>=0 and d<200 and (k,nm,round(x/40),round(y/40)) not in seen: seen.add((k,nm,round(x/40),round(y/40))); poi.append([k,nm,n,round(d)])
    dense=[]
    for a,b in zip(P,P[1:]):
        m=max(1,int(math.dist(a,b)//25)); dense+=[(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m) for i in range(m)]
    dense+=P[-1:]
    tgt=green if t.get('leisure') in('park','garden','nature_reserve') or t.get('natural')=='beach' else None
    if tgt is not None:
        for p in dense:
            d,n=near(*p)
            if d<40: tgt.add(n)
print('counted as groceries',sorted(small)); print('skipped',skipped);print(collections.Counter(p[0] for p in poi),'green nodes',len(green))
for e in json.load(gzip.open(O+'/extra.json.gz'))['elements']:      # promenades and lookouts count as pleasant open space
    t=e['tags']
    if not(('טיילת' in t.get('name','') and t.get('highway') in('pedestrian','footway','path','steps')) or t.get('tourism')=='viewpoint'): continue
    g=[xy(q['lat'],q['lon']) for q in(e.get('geometry') or [e]) if q and 'lat' in q]
    for a,b in list(zip(g,g[1:])) or [(g[0],g[0])]:
        m=max(1,int(math.dist(a,b)//25))
        for i in range(m+1):
            d,n=near(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m)
            if d<40: green.add(n)
print('open space nodes',len(green))
U=dict(el=base64.b64encode(array.array('H',el).tobytes()).decode(),poi=poi,green=sorted(green))
t='window.PLACES='+json.dumps(U,ensure_ascii=False,separators=(',',':'))+';'
open('site/places.js','w').write(t);print('KB',len(t)//1024)
