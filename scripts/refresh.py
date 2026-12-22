"""Download the current national timetable and rebuild site/data.js. Run from the project folder: python3 scripts/refresh.py
The old file is replaced only if the new one passes the checks. Needs about 1.5 GB of free disk space, no extra packages."""
import json,os,pathlib,re,subprocess,sys,tempfile,urllib.request,zipfile
URL='https://gtfs.mot.gov.il/gtfsfiles/israel-public-transportation.zip'
FILES=['stops','trips','calendar','routes','agency','stop_times']
here=pathlib.Path(__file__).parent; root=here.parent; live=root/'site/data.js'
load=lambda p:json.loads(p.read_text(encoding='utf-8')[len('window.DATA='):-1])
def run(name,*a): subprocess.run([sys.executable,'-I',str(here/name),*map(str,a)],check=True)
with tempfile.TemporaryDirectory() as t:
    t=pathlib.Path(t); z=t/'gtfs.zip'
    if len(sys.argv)>1: z=pathlib.Path(sys.argv[1])          # use a file already on disk
    else:
        with urllib.request.urlopen(urllib.request.Request(URL,headers={'User-Agent':'haifa-car-free'}),timeout=120) as r, open(z,'wb') as f:
            while b:=r.read(1<<20): f.write(b)
    with zipfile.ZipFile(z) as a:
        feed='%04d%02d%02d'%a.getinfo('stop_times.txt').date_time[:3]
        for n in FILES: a.extract(n+'.txt',t/'gtfs')
    run('filter.py',t/'gtfs'); new=t/'data.js'; run('build.py',t/'gtfs',root/'data/osm',new,feed)
    a,b=load(live),load(new)
    app=(root/'site/app.js').read_text(encoding='utf-8'); codes=set(re.findall(r"code\('(\d+)'\)",app)); have={s[5] for s in b['stops']}
    problems=[]
    if a['nx']!=b['nx'] or a['ny']!=b['ny']: problems.append('walking network changed: run places.py too, or places.js will not match')
    for k in('stops','trips'):
        if not .7<len(b[k])/len(a[k])<1.4: problems.append(f'{k}: {len(a[k])} before, {len(b[k])} now')
    for i in range(3):
        n=[sum(x[3]>>i&1 for x in d['trips']) for d in(a,b)]
        if not .6<n[1]/n[0]<1.6: problems.append(f'day {i}: {n[0]} trips before, {n[1]} now')
    if codes-have: problems.append(f'default places lost their stop: {sorted(codes-have)}')
    if problems: sys.exit('Not updated. '+'; '.join(problems))
    live.write_bytes(new.read_bytes()); print('updated: feed',feed,'days',b['days'],'until',b['until'])
