"""Recalculates both ratings for 40 addresses with separate code. usage: verify_rating.py <r0.json> ... <r3.json>"""
import json,sys,math,heapq,base64,array,collections
D=json.loads(open('site/data.js').read()[12:-1]); P=json.loads(open('site/places.js').read()[14:-1]); f=lambda t,s:array.array(t,base64.b64decode(s))
X=list(zip(f('H',D['nx']),f('H',D['ny']))); el=[e/10 for e in f('H',P['el'])]; G=[[] for _ in X]
tob=lambda s:6*math.exp(-3.5*abs(s+.05))*1000/60*(80/(6*math.exp(-.175)*1000/60))   # metres a minute, scaled to 80 on the flat
for a,b,c in zip(f('I',D['ea']),f('I',D['eb']),f('B',D['ec'])):
    m=math.dist(X[a],X[b]); s=min(.6,abs(el[a]-el[b])/max(m,1)); t=(m/tob(s)+m/tob(-s))/2
    if c==3: t=max(t,m/35)
    G[a].append((b,t)); G[b].append((a,t))
ride=collections.defaultdict(collections.Counter)      # weekday 8:15 to 9:15: stop > (mode, route) > departures
for p,o,s,mask in D['trips']:
    if not mask&1: continue
    ln,st,fl=D['pats'][p]; L=D['lines'][ln]; mode=L[1] if L[1] in 'rck' and L[1] else 'bus'
    t=s
    for i,q in enumerate(st):
        if int(fl[i])&1 and 495<=t<555: ride[q][mode,L[1]+L[0] if mode=='bus' else mode]+=1
        if i<len(D['profs'][o]): t+=D['profs'][o][i]
W=dict(g=[3],r=[.75,.45,.25,.25,.225,.225,.225,.225,.2,.2],s=[.5,.45,.4,.35,.3],c=[1.25,.75],b=[.5],park=[1],e=[.5],k=[.5],n=[1])
def curve(m):
    d=m*80
    return 1-.05*d/400 if d<=400 else .95-.85*(d-400)/1400 if d<=1800 else max(0,.1-.1*(d-1800)/600)
H={a[0]+' '+h:q for a in D['addr'] if a[1]=='חיפה' for h,q in a[4].items()}
R=[r for f in sys.argv[1:] for r in json.load(open(f))][::10]; bad=0
for r in R:
    x=H[r['name']]; n=min(range(len(X)),key=lambda i:math.dist(X[i],x)); d={n:math.dist(X[n],x)/80}; h=[(d[n],n)]
    while h:
        c,u=heapq.heappop(h)
        if c>d[u]: continue
        for v,w in G[u]:
            if c+w<=30 and c+w<d.get(v,99): d[v]=c+w; heapq.heappush(h,(c+w,v))
    best=collections.defaultdict(dict)
    for i,s in enumerate(D['stops']):
        w=d.get(s[3],99)+s[4]/80
        for (mode,k),n_ in ride[i].items():
            lo,hi=(6,10) if mode=='bus' else (9,15)
            if w<hi: e=(1 if w<=lo else (hi-w)/(hi-lo))*30/(w+30/(n_ if mode=='bus' else n_/2)+(2 if mode=='bus' else .75)); best[mode][k]=max(best[mode].get(k,0),e)
    ai=sum(max(v.values())/2+sum(v.values())/2 for v in best.values())
    N=collections.defaultdict(list)
    for k,_,q,o in P['poi']: N[k].append(d.get(q,99)+o/80)
    N['park']=[min(d.get(q,99) for q in P['green'])]
    top=lambda k:curve(min(N[k],default=99))
    ws=(3*max(top('g'),top('m')/2)+sum(w*curve(m) for k,ws_ in W.items() if k!='g' for w,m in zip(ws_,sorted(N[k]))))/13.5*100
    ten=lambda k,v:(lambda q:max(1,min(10,math.floor(2.5+8*(v-q[5])/(q[95]-q[5])))))(P['rank'][k])
    ok=abs(ai-r['ai'])<.05 and abs(ws-r['walk'])<.1 and ten('transit',r['ai'])==r['n'] and ten('walk',r['walk'])==r['wn']; bad+=not ok
    if not ok: print(r['name'],round(ai,2),round(r['ai'],2),round(ws,2),round(r['walk'],2))
print('checked',len(R),'bad',bad)
