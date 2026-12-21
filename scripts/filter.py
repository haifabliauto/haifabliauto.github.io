"""Cut the national GTFS down to the Haifa area. usage: filter.py <gtfs_dir>"""
import sys,csv,os,collections,datetime as dt
from multiprocessing import Pool
G=sys.argv[1]
S,W,N,E=32.74,34.94,32.86,35.09
def rows(f): return csv.DictReader(open(f'{G}/{f}.txt',encoding='utf-8-sig',newline=''))
def scan(a):
    s,e,ids=a; out=[]
    with open(f'{G}/stop_times.txt','rb') as f:
        f.seek(s)
        if s: f.readline()
        while f.tell()<=e:
            ls=f.readlines(1<<24)
            if not ls: break
            pos=f.tell()
            if pos>e:   # trim lines that start after e (the next worker owns them)
                p=pos-sum(map(len,ls)); keep=[]
                for l in ls:
                    if p>e: break
                    keep.append(l); p+=len(l)
                ls=keep
                out+=[l for l in ls if l.split(b',',4)[3] in ids]; break
            out+=[l for l in ls if l.split(b',',4)[3] in ids]
    return b''.join(out)
if __name__=='__main__':
    ids={r['stop_id'].encode() for r in rows('stops') if S<float(r['stop_lat'])<N and W<float(r['stop_lon'])<E}
    n=os.path.getsize(f'{G}/stop_times.txt'); k=6; b=[n*i//k for i in range(k+1)]
    with Pool(k) as p, open(f'{G}/st_haifa.txt','wb') as o:
        for x in p.imap(scan,[(b[i],b[i+1]-(i<k-1),ids) for i in range(k)]): o.write(x)
    trips=collections.Counter(); tot=0
    for l in open(f'{G}/st_haifa.txt'):
        trips[l.split(',',1)[0]]+=1; tot+=1
    cal={r['service_id']:r for r in rows('calendar')}
    R={r['route_id']:r for r in rows('routes')}; A={r['agency_id']:r['agency_name'] for r in rows('agency')}
    print('stops',len(ids),'stop_times',tot,'trips',len(trips))
    T=[r for r in rows('trips') if trips[r['trip_id']]>1]
    D=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']
    d=dt.date(2026,12,20)
    for i in range(40):
        x=d+dt.timedelta(i); ymd=x.strftime('%Y%m%d'); c=collections.Counter()
        for t in T:
            q=cal[t['service_id']]
            if q[D[x.weekday()]]=='1' and q['start_date']<=ymd<=q['end_date']: c[R[t['route_id']]['route_type']]+=1
        print(x,D[x.weekday()][:3],sum(c.values()),dict(c))
    print(collections.Counter((A[R[t['route_id']]['agency_id']],R[t['route_id']]['route_type']) for t in T).most_common(20))
