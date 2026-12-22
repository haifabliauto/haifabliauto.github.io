"""Adds a version to each script link in site/index.html, so browsers never mix old and new files. Run on GitHub just before publishing."""
import hashlib,pathlib,re
site=pathlib.Path(__file__).resolve().parent.parent/'site'; page=site/'index.html'
new,n=re.subn(r'src="(\w+\.js)(?:\?v=\w+)?"',lambda m:f'src="{m[1]}?v={hashlib.sha256((site/m[1]).read_bytes()).hexdigest()[:10]}"',page.read_text(encoding='utf-8'))
assert n==5,n
page.write_text(new,encoding='utf-8'); print('stamped',n)
