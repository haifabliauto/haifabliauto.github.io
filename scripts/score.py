import json,sys,collections,math
A=json.load(open(sys.argv[1])); B=[{**r,'eat':math.sqrt(r['food']),'life':math.sqrt(r['street'])} for r in json.load(open(sys.argv[2]))]
# [value worth 0, value worth 10, weight]
T=dict(day=(50,20,.35),eve=(60,25,.15),freq=(0,8,.25),shab=(110,45,.25),metro=(10,5,.1))
U=dict(life=(0,round(math.sqrt(40),2),.25),super=(20,3,.2),climb=(35,4,.2),eat=(0,round(math.sqrt(30),2),.1),svc=(0,6,.1),green=(12,2,.1),bike=(25,4,.05))
def pct(R,P):
    assert abs(sum(p[2] for k,p in P.items() if k!='metro')-1)<1e-9   # metro is a bonus on top
    v=sorted(min(10,sum(w*max(0,min(10,10*(r[k]-a)/(b-a))) for k,(a,b,w) in P.items())) for r in R)
    print(sorted(collections.Counter(max(1,round(x)) for x in v).items())); return [round(v[round(i*(len(v)-1)/100)],2) for i in range(101)]
open('site/score.js','w').write('''/* Two scores, 1 to 10. Each part runs from worst (0) to best (10); the weights are a judgement call. */
const makeScore = (parts, city) => ({
  parts, // name: [value worth 0, value worth 10, weight]
  city,  // score percentiles 0..100 from %d Haifa addresses
  of(m) {
    const got = {}; let raw = 0;
    for (const k in parts) { const [a, b, w] = parts[k]; got[k] = Math.max(0, Math.min(10, 10 * (m[k] - a) / (b - a))); raw += w * got[k]; }
    raw = Math.min(10, raw);
    return { raw, n: Math.max(1, Math.round(raw)), parts: got, better: city.filter(c => c < raw).length };
  }
});
// public transport: minutes, except freq = frequent lines nearby; metro is a bonus of up to 1 point
const TRANSIT = makeScore(%s, %s);
// urbanity: life = square root of businesses on the street, not in malls; eat = square root of places to eat and drink, super/green/bike = minutes, climb = metres, svc = kinds of services
const URBANITY = makeScore(%s, %s);
'''%(len(A),json.dumps(T),json.dumps(pct(A,T)),json.dumps(U),json.dumps(pct(B,U))))
