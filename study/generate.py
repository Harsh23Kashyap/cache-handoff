from pathlib import Path
import json, random, hashlib
out=Path('study/traces');out.mkdir(exist_ok=True);cases=[]
for initial in (64,128):
 for direction in ('shrink','grow'):
  final=initial//2 if direction=='shrink' else initial*2
  for family in ('stable','replace-hotset','scan-burst'):
   for replicate in range(4):
    seed=initial*10000+(direction=='grow')*1000+('stable','replace-hotset','scan-burst').index(family)*100+replicate
    rng=random.Random(seed);requests=[]
    for step in range(4096):
     hot_offset=10000 if family=='replace-hotset' and step>=2048 else 0
     if family=='scan-burst' and 2048<=step<2560:obj=20000+step
     elif rng.random()<.85:obj=hot_offset+rng.randrange(max(4,initial//2))
     else:obj=30000+step
     requests.append(obj)
    name=f'traces/{len(cases)+1:03}.txt';body=('\n'.join(map(str,requests))+'\n').encode();Path('study',name).write_bytes(body)
    cases.append(dict(id=len(cases)+1,initial=initial,final=final,direction=direction,family=family,seed=seed,file=name,sha256=hashlib.sha256(body).hexdigest()))
Path('study/inputs.json').write_text(json.dumps(dict(transition=2048,requests=4096,cases=cases),indent=2)+'\n')
