"""Places, greenery, cycleways and heights, attached to the walking network. usage: urban.py <osm_dir> <dem_dir>"""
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
KIND={**dict.fromkeys(['cafe','restaurant','bar','pub','fast_food','ice_cream'],'f'),'pharmacy':'p','clinic':'c','doctors':'c','post_office':'b','bank':'b','library':'l','community_centre':'l','school':'e','kindergarten':'e','marketplace':'g'}
SHOP={'supermarket':'s','convenience':'m','greengrocer':'g','bakery':'g','butcher':'g','deli':'g'}
# the map calls many small groceries supermarkets: only known chains and buildings of 400 square metres or more count as one here
CHAIN=re.compile(r"שופרסל|שופרשל|shufersal|יש בשכונה|רמי לוי|אושר עד|victory|ויקטורי|מגה ב|carrefour|קרפור|טיב טעם|סטופמרקט|יינות ביתן|קשת טעמים|קואופ|am:pm|מחסני|махсаней|דבאח|רוסמן מרקט",re.I)
OTHER=re.compile('ניצת הדובדבן|טאיו|שוק פירות')
def grocer(name,P):
    if OTHER.search(name): return 'g'
    a=abs(sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(P,P[1:]+P[:1])))/2 if len(P)>3 else 0
    if CHAIN.search(name) or a>=400: return 's'
    small.append(name or '-'); return 'm'
small=[]
poi=[];green=set();bike=set();seen=set();skipped=[]
for e in json.load(gzip.open(O+'/poi.json.gz'))['elements']+json.load(open('data/fixes.json')):
    t=e['tags']; nm=t.get('name:he') or t.get('name') or ''
    if 'סגור' in nm or t.get('access') in('private','no') or t.get('garden:type') in('private','residential') or t.get('disused')=='yes': continue
    g=e.get('geometry') or [q for m in e.get('members',[]) for q in m.get('geometry',[])] or [e]
    P=[xy(q['lat'],q['lon']) for q in g if q and 'lat' in q]
    if not P: skipped.append((e.get('type'),nm)); continue
    k=KIND.get(t.get('amenity')) or SHOP.get(t.get('shop'))
    if k=='s': k=grocer(nm,P)
    if k:
        x=sum(p[0] for p in P)/len(P); y=sum(p[1] for p in P)/len(P); d,n=near(x,y)
        if n>=0 and d<200 and (k,nm,round(x/40),round(y/40)) not in seen: seen.add((k,nm,round(x/40),round(y/40))); poi.append([k,nm,n,round(d),1 if t.get('amenity') in('bar','pub') else 0])
    dense=[]
    for a,b in zip(P,P[1:]):
        m=max(1,int(math.dist(a,b)//25)); dense+=[(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m) for i in range(m)]
    dense+=P[-1:]
    tgt=green if t.get('leisure') in('park','garden','nature_reserve') or t.get('natural')=='beach' else None
    hw=t.get('highway')
    if tgt is None and hw and (hw=='cycleway' or (t.get('bicycle')=='designated' and (hw not in('path','track') or t.get('surface') in('asphalt','paved','concrete','paving_stones'))) or any(k.startswith('cycleway') and v in('lane','track') for k,v in t.items())): tgt=bike
    if tgt is not None:
        for p in dense:
            d,n=near(*p)
            if d<40: tgt.add(n)
print('counted as groceries',sorted(small)); print('skipped',skipped);print(collections.Counter(p[0] for p in poi),'green nodes',len(green),'bike nodes',len(bike))
# businesses on the street itself: every shop, cafe, bank and so on that is not inside a mall or a retail complex
def inside(p,g):
    c=False
    for (x,y),(u,v) in zip(g,g[1:]+g[:1]):
        if (y>p[1])!=(v>p[1]) and p[0]<(u-x)*(p[1]-y)/(v-y)+x: c=not c
    return c
area=lambda g:abs(sum(x*v-u*y for (x,y),(u,v) in zip(g,g[1:]+g[:1])))/2
BIG=6000; CENTRE=5   # square metres; a small neighbourhood centre with few shops on the map counts as this many businesses
zones=[];biz={};centres=[]
for e in json.load(gzip.open(O+'/street.json.gz'))['elements']+json.load(open('data/fixes.json')):
    t=e['tags']; g=[xy(q['lat'],q['lon']) for q in(e.get('geometry') or [e]) if q and 'lat' in q]
    if not g and e.get('bounds'): b=e['bounds']; g=[xy(b[i],b[j]) for i,j in(('minlat','minlon'),('minlat','maxlon'),('maxlat','maxlon'),('maxlat','minlon'))]
    if not g: continue
    if len(g)>3 and (t.get('shop')=='mall' or 'retail' in(t.get('landuse'),t.get('building'))) and 'שוק' not in t.get('name',''):
        if area(g)>=BIG: zones.append(g)
        elif t.get('shop')=='mall': centres.append((t.get('name',''),round(area(g)),g))
    if (t.get('shop') not in(None,'mall','vacant','no') or t.get('amenity')) and 'סגור' not in t.get('name',''):
        c=(sum(p[0] for p in g)/len(g),sum(p[1] for p in g)/len(g)); biz[t.get('name',''),round(c[0]/40),round(c[1]/40)]=c
street=[]
for c in biz.values():
    d,n=near(*c)
    if d<200 and not any(inside(c,z) for z in zones): street.append([n,round(d)])
for n,a,g in centres:
    if any(inside(g[0],z) for z in zones): continue
    c=(sum(p[0] for p in g)/len(g),sum(p[1] for p in g)/len(g)); d,k=near(*c); add=CENTRE-sum(inside(b,g) for b in biz.values())
    print('small centre',n,a,'m2, adds',max(0,add)); street+=[[k,round(d)]]*max(0,add)
for e in json.load(gzip.open(O+'/extra.json.gz'))['elements']:      # promenades and lookouts count as pleasant open space
    t=e['tags']
    if not(('טיילת' in t.get('name','') and t.get('highway') in('pedestrian','footway','path','steps')) or t.get('tourism')=='viewpoint'): continue
    g=[xy(q['lat'],q['lon']) for q in(e.get('geometry') or [e]) if q and 'lat' in q]
    for a,b in list(zip(g,g[1:])) or [(g[0],g[0])]:
        m=max(1,int(math.dist(a,b)//25))
        for i in range(m+1):
            d,n=near(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m)
            if d<40: green.add(n)
print('open space nodes',len(green)); print('businesses',len(biz),'on the street',len(street))
U=dict(street=street,el=base64.b64encode(array.array('H',el).tobytes()).decode(),poi=poi,green=sorted(green),bike=sorted(bike))
js='window.URBAN='+json.dumps(U,ensure_ascii=False,separators=(',',':'))+';'; open('site/places.js','w').write(js); print('KB',len(js.encode())//1000)
