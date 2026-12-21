"""Build data.js for the page. usage: build.py <gtfs_dir> <osm_dir> <out.js> [feed date, YYYYMMDD]"""
import sys,csv,gzip,json,math,re,base64,heapq,collections,array,datetime as dt
G,O,OUT=sys.argv[1:4]; FEED=sys.argv[4] if len(sys.argv)>4 else ''
S,W,N,E=32.74,34.94,32.86,35.09
DOW=['tuesday','friday','saturday']
KX=111320*math.cos(math.radians(32.8)); KY=110900
xy=lambda la,lo:((lo-W)*KX,(N-la)*KY)
rows=lambda f:csv.DictReader(open(f'{G}/{f}.txt',encoding='utf-8-sig',newline=''))
b64=lambda t,v:base64.b64encode(array.array(t,v).tobytes()).decode()

# ---- walking network -------------------------------------------------
ways=json.load(gzip.open(O+'/ways.json.gz'))['elements']
def walkable(t):
    h=t['highway']; foot=t.get('foot') in('yes','designated'); side=any('sidewalk' in k and v not in('no','none') for k,v in t.items())
    if h in('trunk','trunk_link','busway','cycleway') and not(foot or side): return False
    if t.get('tunnel') in('yes','building_passage') and h not in('footway','steps','path','pedestrian','corridor') and not(foot or side): return False
    return h not in('elevator','platform','bus_stop','rest_area','services','motorway','motorway_link')
CLS={**dict.fromkeys(['primary','secondary','trunk','primary_link','secondary_link','trunk_link'],0),**dict.fromkeys(['tertiary','tertiary_link','residential','unclassified','living_street','pedestrian'],1),'steps':3}
use=collections.Counter(); W2=[]
for w in ways:
    if not walkable(w['tags']): continue
    g=[(p['lat'],p['lon']) for p in w['geometry']]
    for p in g: use[p]+=1
    use[g[0]]+=1; use[g[-1]]+=1; W2.append((g,CLS.get(w['tags']['highway'],2)))
def dp(P,tol):
    if len(P)<3: return P
    (_,x0,y0),(_,x1,y1)=P[0],P[-1]; L=math.hypot(x1-x0,y1-y0); best=(0,0)
    for i,(_,x,y) in enumerate(P[1:-1],1):
        d=abs((x-x0)*(y1-y0)-(y-y0)*(x1-x0))/L if L else math.hypot(x-x0,y-y0)
        if d>best[0]: best=(d,i)
    return dp(P[:best[1]+1],tol)[:-1]+dp(P[best[1]:],tol) if best[0]>tol else [P[0],P[-1]]
adj=collections.defaultdict(dict)
for g,c in W2:
    P=[(p,*xy(*p)) for p in g]; seg=[P[0]]; keep=[]
    for q in P[1:]:
        seg.append(q)
        if use[q[0]]>1: keep+=dp(seg,3)[:-1]; seg=[q]
    keep+=dp(seg,3) if len(seg)>1 else seg
    for a,b in zip(keep,keep[1:]):
        k=max(1,math.ceil(math.hypot(a[1]-b[1],a[2]-b[2])/90)); pr=a[0]     # split long edges so snapping is accurate
        for i in range(1,k+1):
            q=b[0] if i==k else (a[0][0]+(b[0][0]-a[0][0])*i/k,a[0][1]+(b[0][1]-a[0][1])*i/k)
            if q!=pr: adj[pr][q]=adj[q][pr]=c
            pr=q
seen=set(); comps=[]
for s in adj:
    if s in seen: continue
    st=[s]; seen.add(s); c=[]
    while st:
        u=st.pop(); c.append(u)
        for v in adj[u]:
            if v not in seen: seen.add(v); st.append(v)
    comps.append(c)
comps.sort(key=len,reverse=True); nodes=[p for p in comps[0] if S<p[0]<N and W<p[1]<E]
ix={p:i for i,p in enumerate(nodes)}; NX=[xy(*p) for p in nodes]
print('walk nodes',len(nodes),'dropped',len(adj)-len(nodes),'next comps',[len(c) for c in comps[1:5]])
FL,ST=75,35    # metres per minute: streets, stairs
ed=[]; nb=[[] for _ in nodes]
for p in nodes:
    for q,c in adj[p].items():
        if q in ix:
            a,b=ix[p],ix[q]; m=math.dist(NX[a],NX[b])/(ST if c==3 else FL); nb[a].append((b,m))
            if a<b: ed.append((a,b,c))
grid=collections.defaultdict(list)
for i,(x,y) in enumerate(NX): grid[int(x//100),int(y//100)].append(i)
def near(x,y):
    gx,gy=int(x//100),int(y//100); best=(1e9,-1)
    for r in range(0,8):
        for i in range(gx-r,gx+r+1):
            for j in range(gy-r,gy+r+1):
                if max(abs(i-gx),abs(j-gy))==r:
                    for n in grid.get((i,j),()): best=min(best,(math.dist(NX[n],(x,y)),n))
        if best[0]<r*100: break
    return best

# ---- timetable -------------------------------------------------------
stops={}
for r in rows('stops'):
    la,lo=float(r['stop_lat']),float(r['stop_lon'])
    if S<la<N and W<lo<E: stops[r['stop_id']]=(r['stop_name'].replace("''",'"'),la,lo,r['stop_desc'],r['stop_code'])
def pick_days():
    """The Tuesday, Friday and Saturday of the most ordinary week in the feed, so a holiday week is not used."""
    local={l.split(',',1)[0] for l in open(f'{G}/st_haifa.txt')}; per=collections.Counter(r['service_id'] for r in rows('trips') if r['trip_id'] in local)
    W7=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']; n=collections.Counter()
    for r in rows('calendar'):
        if not per[r['service_id']]: continue
        d=dt.datetime.strptime(r['start_date'],'%Y%m%d'); e=dt.datetime.strptime(r['end_date'],'%Y%m%d')
        if (e-d).days>120: e=d+dt.timedelta(120)
        while d<=e:
            if r[W7[d.weekday()]]=='1': n[d]+=per[r['service_id']]
            d+=dt.timedelta(1)
    weeks=[[t,t+dt.timedelta(3),t+dt.timedelta(4)] for t in sorted(n) if t.weekday()==1]; weeks=[w for w in weeks if all(n[d]>0 for d in w)]
    assert weeks,'no full week in the feed'
    mid=[sorted(n[w[i]] for w in weeks)[len(weeks)//2] for i in range(3)]
    best=min(weeks,key=lambda w:(round(sum(abs(n[d]-m)/m for d,m in zip(w,mid)),2),w))
    return [d.strftime('%Y%m%d') for d in best],max(n).strftime('%Y%m%d')
DAYS,UNTIL=pick_days(); print('days',DAYS,'service until',UNTIL)
cal={}
for r in rows('calendar'):
    m=sum(1<<i for i in range(3) if r[DOW[i]]=='1' and r['start_date']<=DAYS[i]<=r['end_date'])
    if m: cal[r['service_id']]=m
R={r['route_id']:r for r in rows('routes')}; A={r['agency_id']:r['agency_name'] for r in rows('agency')}
T={r['trip_id']:r for r in rows('trips') if r['service_id'] in cal}
tm=lambda s:int(s[:-6])*60+int(s[-5:-3])
st=collections.defaultdict(list); pk=collections.Counter()
for l in open(f'{G}/st_haifa.txt'):
    f=l.rstrip('\n').split(',')
    if f[0] in T: st[f[0]].append((int(f[4]),f[3],tm(f[2]),f[5],f[6])); pk[f[5],f[6]]+=1
print('pickup/dropoff',pk)
usedst=sorted({x[1] for v in st.values() for x in v}); si={s:i for i,s in enumerate(usedst)}
lines={}; pats={}; profs={}; trips=collections.Counter(); lastpk=collections.Counter()
def idx(d,k): return d.setdefault(k,len(d))
for t,v in st.items():
    v.sort(); r=R[T[t]['route_id']]; kind={'2':'r'}.get(r['route_type'],'b'); a=A[r['agency_id']]
    if a=='כרמלית': kind='c'
    elif a=='כבל אקספרס': kind='k'
    lastpk[v[-1][3]]+=1
    ln=idx(lines,(r['route_short_name'].strip(),kind,a,(r['route_long_name'].split('<->')[-1].split('-')[0].strip() if kind=='r' else T[t]['trip_headsign'].replace('_',' · ')).replace("''",'"')))
    p=idx(pats,(ln,tuple(si[x[1]] for x in v),''.join(str((x[3]!='1')+2*(x[4]!='1')) for x in v)))
    o=[x[2]-v[0][2] for x in v]
    assert all(b>=a for a,b in zip(o,o[1:])),t
    trips[p,idx(profs,tuple(b-a for a,b in zip(o,o[1:]))),v[0][2],cal[T[t]['service_id']]]+=1
print('stops',len(usedst),'lines',len(lines),'patterns',len(pats),'profiles',len(profs),'trips',len(st),'packed',len(trips),'last-stop pickup',lastpk)
print({k:[l for l in lines if l[1]==k][:4] for k in 'rck'})
SX=[]; far=[]
for s in usedst:
    x,y=xy(stops[s][1],stops[s][2]); d,n=near(x,y); SX.append((x,y,n,d)); 
    if d>60: far.append((stops[s][0],round(d)))
print('stops far from walk network',len(far),far[:12])
atn=collections.defaultdict(list)
for i,s in enumerate(SX): atn[s[2]].append(i)
foot=[]
for i,(x,y,n,d) in enumerate(SX):       # walking transfers up to 6 minutes
    D={n:d/FL}; h=[(d/FL,n)]
    while h:
        c,u=heapq.heappop(h)
        if c>D[u]: continue
        for j in atn.get(u,()):
            m=c+SX[j][3]/FL
            if j!=i and m<=6: foot.append((i,j,max(1,math.ceil(m))))
        for v,w in nb[u]:
            if c+w<=6 and c+w<D.get(v,99): D[v]=c+w; heapq.heappush(h,(c+w,v))
print('transfers',len(foot))

# ---- address search --------------------------------------------------
city=lambda d:(re.search(r'עיר: (.*?)(?: רציף:|$)',d) or [0,''])[1].strip()
sc=[(xy(v[1],v[2]),city(v[3])) for v in stops.values() if city(v[3])]
cg=collections.defaultdict(list)
for p,c in sc: cg[int(p[0]//500),int(p[1]//500)].append((p,c))
def cityat(x,y):
    q=[(math.dist(p,(x,y)),c) for i in(-1,0,1) for j in(-1,0,1) for p,c in cg.get((int(x//500)+i,int(y//500)+j),())]
    return collections.Counter(c for _,c in sorted(q)[:5]).most_common(1)[0][0] if q else ''
norm=lambda s:re.sub(r'\s+',' ',s.replace("''",'"')).strip()
street=collections.defaultdict(list); house={}
for w in ways:
    n=w['tags'].get('name:he') or w['tags'].get('name')
    if n and re.search('[א-ת]',n):
        for p in w['geometry'][::2]:
            if S<p['lat']<N and W<p['lon']<E: q=xy(p['lat'],p['lon']); street[norm(n),cityat(*q)].append(q)
for v in stops.values():
    m=re.match(r'רחוב: ?(.*?) (\d+) +עיר: (.*?) רציף',v[3])
    if m: house[norm(m[1]),m[3].strip(),m[2]]=xy(v[1],v[2])
pts=json.load(gzip.open(O+'/pts.json.gz'))['elements']
def cen(e):
    if 'lat' in e: return xy(e['lat'],e['lon'])
    b=e['bounds']; return xy((b['minlat']+b['maxlat'])/2,(b['minlon']+b['maxlon'])/2)
for e in pts:
    t=e['tags']
    if 'addr:housenumber' in t and re.search('[א-ת]',t.get('addr:street','')):
        q=cen(e)
        for n in re.split('[,;-]',t['addr:housenumber']): 
            if n.strip(): house[norm(t['addr:street']),cityat(*q),n.strip()]=q
H=collections.defaultdict(dict)
for (n,c,h),q in house.items(): H[n,c][h]=[round(q[0]),round(q[1])]
keys={k for k in set(street)|set(H) if k[1]}
def mid(k):
    P=street.get(k) or [tuple(v) for v in H[k].values()]; mx=sum(p[0] for p in P)/len(P); my=sum(p[1] for p in P)/len(P)
    return [round(v) for v in min(P,key=lambda p:math.dist(p,(mx,my)))]
addr=[[k[0],k[1],*mid(k),H.get(k,{})] for k in sorted(keys)]
print('streets',len(addr),'haifa',sum(a[1]=='חיפה' for a in addr),'houses',len(house),'haifa',sum(k[1]=='חיפה' for k in house),collections.Counter(a[1] for a in addr).most_common(9))
places=[]
for e in pts:
    t=e['tags']
    if t.get('name') and re.search('[א-ת]',t['name']) and (t.get('amenity') in('university','college','hospital','clinic') or t.get('shop')=='mall'): places.append([t['name'],*[round(v) for v in cen(e)]])
for k in ['מרכזית המפרץ','חוף הכרמל','מרכז השמונה','לב המפרץ','בת גלים','טכניון','אוניברסיטה','רמב"ם','גן העיר','הנביאים']:
    print(k,[(v[0],round(v[1],4),round(v[2],4),v[4]) for v in stops.values() if k in v[0]][:7])
raw=[[[round(v) for v in xy(p['lat'],p['lon'])] for p in e['geometry']] for e in pts if e['tags'].get('natural')=='coastline']
ch=[list(map(tuple,c)) for c in raw]; go=True
while go:                               # join coastline pieces end to start
    go=False
    for a in ch:
        b=next((b for b in ch if b is not a and b[0]==a[-1] and a[0]!=a[-1]),None)
        if b: a+=b[1:]; ch.remove(b); go=True; break
coast=ch
print('coast',[(len(c),c[0],c[-1]) for c in ch])
hoods=[[e['tags'].get('name:he') or e['tags']['name'],*map(round,xy(e['lat'],e['lon'])),e['tags']['place']] for e in json.load(gzip.open(O+'/hoods.json.gz'))['elements']]
print('hoods',len(hoods),[(h[0],h[3]) for h in hoods])
D=dict(hoods=hoods,days=DAYS,until=UNTIL,feed=FEED,w=round((E-W)*KX),h=round((N-S)*KY),nx=b64('H',[round(p[0]) for p in NX]),ny=b64('H',[round(p[1]) for p in NX]),
 ea=b64('I',[e[0] for e in ed]),eb=b64('I',[e[1] for e in ed]),ec=b64('B',[e[2] for e in ed]),
 stops=[[stops[s][0],round(x),round(y),n,round(d),stops[s][4]] for s,(x,y,n,d) in zip(usedst,SX)],
 foot=b64('H',[v for f in foot for v in f]),lines=list(lines),pats=list(pats),profs=list(profs),trips=[k for k in trips],addr=addr,places=places,coast=coast)
js='window.DATA='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';'
open(OUT,'w').write(js); print('MB',len(js.encode())/1e6,{k:round(len(json.dumps(v,ensure_ascii=False))/1e6,2) for k,v in D.items()})
