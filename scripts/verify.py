"""Recompute arrivals from the raw GTFS with a different algorithm and compare with the page's engine."""
import sys,csv,json,collections,base64,array
G,DUMP=sys.argv[1:3]
rows=lambda f:csv.DictReader(open(f'{G}/{f}.txt',encoding='utf-8-sig',newline=''))
D=json.loads(open('site/data.js').read()[len('window.DATA='):-1]); X=json.load(open(DUMP))
DAY=list(zip(D['days'],['tuesday','friday','saturday']))
cal=[{r['service_id'] for r in rows('calendar') if r[d]=='1' and r['start_date']<=x<=r['end_date']} for x,d in DAY]
trip={r['trip_id']:r for r in rows('trips')}; route={r['route_id']:r for r in rows('routes')}
info={r['stop_id']:r for r in rows('stops')}; act=set().union(*cal)
sid=sorted({f[3] for f in csv.reader(open(f'{G}/st_haifa.txt')) if trip[f[0]]['service_id'] in act}); ix={s:i for i,s in enumerate(sid)}
assert len(sid)==len(D['stops']) and all(info[s]['stop_code']==q[5] and info[s]['stop_name'].replace("''",'"')==q[0] for s,q in zip(sid,D['stops']))
raw=collections.defaultdict(list)
for f in csv.reader(open(f'{G}/st_haifa.txt')):
    h,m,s=f[2].split(':'); raw[f[0]].append((int(f[4]),ix.get(f[3]),int(h)*60+int(m),f[5]!='1',f[6]!='1'))
for v in raw.values(): v.sort()
foot=collections.defaultdict(list); a=array.array('H',base64.b64decode(D['foot']))
for i in range(0,len(a),3): foot[a[i]].append((a[i+1],a[i+2]))
days=[[v for t,v in raw.items() if trip[t]['service_id'] in c] for c in cal]
bad=tot=0
for q in X['out']:
    k,t0=q['k'],q['t0']; I=1e9; ready=[I if v is None else t0+v for v in q['access']]; eat=[I]*len(ready)
    T=[v for v in days[k] if v[-1][2]>=t0 and v[0][2]<=t0+120]; ch=True
    while ch:
        ch=False
        for v in T:
            on=False
            for _,s,t,pu,do in v:
                if on and do and t<eat[s]:
                    eat[s]=t; ch=True; ready[s]=min(ready[s],t+1)
                    for n,m in foot[s]: ready[n]=min(ready[n],t+m)
                if not on and pu and ready[s]<=t: on=True
    n=b=0
    for s,(x,y) in enumerate(zip(eat,q['eat'])):
        x=x if x<=t0+120 else None; y=y if y is not None and y<=t0+120 else None
        n+=x is not None; b+=x!=y
    tot+=n; bad+=b; print(q['n'],DAY[k][1],t0,'reached',n,'mismatch',b)
print('TOTAL reached',tot,'mismatches',bad)
# nearby-lines panel against raw departures
nb=0
for g in X['near']:
    s=g['stop']; nm,kd,_,hd=g['line']; wd=[];sh=0
    for t,v in raw.items():
        r=trip[t]
        if route[r['route_id']]['route_short_name'].strip()!=nm or r['trip_headsign'].replace('_',' · ').replace("''",'"')!=hd: continue
        if kd=='b' and route[r['route_id']]['route_type']!='3': continue
        for _,x,m,pu,_ in v:
            if x==s and pu:
                if r['service_id'] in cal[0]: wd.append(m+1440 if m<240 else m)
                if r['service_id'] in cal[1] and m>=1020: sh+=1
                if r['service_id'] in cal[2] and m<1020: sh+=1
    ok=(max(wd) if wd else None)==g['last'] and len(wd)==g['perDay'] and sh==g['shabbat']; nb+=not ok
    if not ok or nm in('1','2'): print(nm,hd,D['stops'][s][0],g['last'],g['perDay'],sh,'OK' if ok else ('BAD',len(wd),wd and max(wd),g['shabbat']))
print('nearby rows',len(X['near']),'bad',nb)
for t in X['trips']:
    print(t['k'],[(r['min'] and round(r['min']),r.get('best') and round(r['best']),r.get('worst') and round(r['worst']),[l['line'][0] or l['line'][1] for l in r.get('legs',[])]) for r in t['r']])
