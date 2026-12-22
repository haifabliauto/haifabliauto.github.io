"""Adds "higher than X% of addresses" to site/places.js from the four outputs of calib.js. usage: rank.py <r0.json> ... <r3.json>"""
import json,sys
R=[r for f in sys.argv[1:] for r in json.load(open(f))]; assert len(R)==400
q=lambda k:(lambda v:[round(v[round(i*399/100)],2) for i in range(101)])(sorted(r[k] for r in R))
p='site/places.js'; P=json.loads(open(p).read()[14:-1].lstrip('=')); P['rank']=dict(transit=q('ai'),walk=q('walk'))
open(p,'w').write('window.PLACES='+json.dumps(P,ensure_ascii=False,separators=(',',':'))+';')
