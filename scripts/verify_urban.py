import json,sys,math,heapq,base64,array,re
S=sys.argv[1]; D=json.loads(open('site/data.js').read()[12:-1]); U=json.loads(open('site/places.js').read()[13:-1])
f=lambda t,s:array.array(t,base64.b64decode(s)); X=list(zip(f('H',D['nx']),f('H',D['ny']))); ea,eb,ec,el=f('I',D['ea']),f('I',D['eb']),f('B',D['ec']),f('H',U['el'])
G=[[] for _ in X]
for a,b,c in zip(ea,eb,ec): m=math.dist(X[a],X[b])/(35 if c==3 else 75); G[a].append((b,m)); G[b].append((a,m))
H={a[0]+' '+h:q for a in D['addr'] if a[1]=='חיפה' for h,q in a[4].items()}
R=[r for r in json.load(open(S+'/ur.json')) if r['n'] in H]; bad=0
for r in R[::10]:
    x,y=H[r['n']]; n=min(range(len(X)),key=lambda i:math.dist(X[i],(x,y))); d={n:math.dist(X[n],(x,y))/75}; h=[(d[n],n)]
    while h:
        c,u=heapq.heappop(h)
        if c>d[u]: continue
        for v,w in G[u]:
            if c+w<=45 and c+w<d.get(v,99): d[v]=c+w; heapq.heappush(h,(c+w,v))
    food=sum(q[0]=='f' and d.get(q[2],99)+q[3]/75<=10 for q in U['poi']); b=[abs(el[i]-el[n])/10 for i,c in d.items() if 5<=c<=7]; cl=sum(b)/len(b) if b else 0; gr=min([d.get(i,60) for i in U['green']])
    near=lambda K:min([d.get(q[2],99)+q[3]/75+abs(el[q[2]]-el[n])/100 for q in U['poi'] if q[0]==K and d.get(q[2],99)+q[3]/75<=30],default=30); su=near('s'); mi=min(su,near('m'))
    ok=abs(su-r['super'])<.05 and abs(mi-r['mini'])<.05 and food==r['food'] and abs(cl-r['climb'])<.3 and abs(gr-r['green'])<.05; bad+=not ok
    if not ok: print(r['n'],su,r['super'],mi,r['mini'],food,r['food'],cl,r['climb'],gr,r['green'])
print('checked',len(R[::10]),'bad',bad)
for a in D['addr']:
    if a[0]=='יפה נוף': print(a[1],a[2:4],a[4])
print([h for h in D['hoods'] if h[0]=='מרכז הכרמל'])
x,y=H['יפה נוף 3']; print(sorted((round(math.dist(X[q[2]],(x,y))),q[0],q[1]) for q in U['poi'])[:12])
