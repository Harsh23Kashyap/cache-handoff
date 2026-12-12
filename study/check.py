import csv,json,hashlib,sys
from collections import OrderedDict
from pathlib import Path
out=Path(sys.argv[1] if len(sys.argv)>1 else 'results/first');inputs=json.load(open('study/inputs.json'));records=json.load((out/'records.json').open());checks=0
assert len(records)==48
for case,saved in zip(inputs['cases'],records,strict=True):
 body=Path('study',case['file']).read_bytes();assert hashlib.sha256(body).hexdigest()==case['sha256'];trace=list(map(int,body.splitlines()))
 for arm in ('retain','reset','lru'):
  hits=[];lru=OrderedDict()
  for i,row in enumerate(csv.DictReader((out/saved['arms'][arm]['file']).open())):
   r={k:int(v) for k,v in row.items()};cap=case['initial'] if i<2048 else case['final'];assert r['step']==i and r['id']==trace[i] and r['capacity']==cap
   assert r['hit'] in (0,1) and r['hit']==r['before_present'];assert 0<=r['resident']<=cap;assert r['resident']==r['filter']+r['core']+r['staging'];assert 0<=r['ghost']<=cap
   if arm=='lru':
    while len(lru)>cap:lru.popitem(last=False)
    expected=int(trace[i] in lru);assert expected==r['hit'];lru.pop(trace[i],None);lru[trace[i]]=True
    while len(lru)>cap:lru.popitem(last=False)
    assert len(lru)==r['resident']
   else:assert 1<=r['guard']<=7
   hits.append(r['hit']);checks+=1
  assert len(hits)==4096
  a=saved['arms'][arm];assert a['pre_misses']==2048-sum(hits[:2048]);assert a['post_misses']==2048-sum(hits[2048:]);assert a['bins']==[256-sum(hits[s:s+256]) for s in range(2048,4096,256)]
 assert saved['arms']['retain']['pre_misses']==saved['arms']['reset']['pre_misses']
diffs=[r['arms']['retain']['post_misses']-r['arms']['reset']['post_misses'] for r in records]
s=json.load((out/'summary.json').open());assert s['native_events']==checks;assert s['retain_vs_reset']==dict(wins=sum(x<0 for x in diffs),ties=sum(x==0 for x in diffs),losses=sum(x>0 for x in diffs),total_miss_change=sum(diffs),mean_miss_change=sum(diffs)/48)
assert s['total_post_misses']=={a:sum(r['arms'][a]['post_misses'] for r in records) for a in ('retain','reset','lru')}
print(json.dumps(dict(native_events_checked=checks,independent_lru_requests=48*4096,passed=True)))
