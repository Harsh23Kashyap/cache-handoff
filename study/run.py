import csv,json,subprocess,sys
from pathlib import Path
out=Path(sys.argv[1] if len(sys.argv)>1 else 'results/first');out.mkdir(parents=True,exist_ok=True)
inputs=json.load(open('study/inputs.json'));records=[]
for case in inputs['cases']:
 arms={}
 for arm in ('retain','reset','lru'):
  name=f"{case['id']:03}-{arm}.csv";path=out/name
  command=['build/elastic-native','study/'+case['file'],str(case['initial']),str(case['final']),str(inputs['transition']),arm]
  with path.open('wb') as f, (out/(name+'.stderr')).open('wb') as err:
   result=subprocess.run(command,stdout=f,stderr=err)
  if result.returncode:
   (out/'failure.json').write_text(json.dumps(dict(case=case,arm=arm,command=command,returncode=result.returncode),indent=2)+'\n');raise RuntimeError('Native run failed; saved first partial output')
  rows=list(csv.DictReader(path.open()));assert len(rows)==4096
  hits=[int(r['hit']) for r in rows]
  arms[arm]=dict(file=name,pre_misses=2048-sum(hits[:2048]),post_misses=2048-sum(hits[2048:]),bins=[256-sum(hits[s:s+256]) for s in range(2048,4096,256)])
 records.append(dict(**case,arms=arms))
 print(f"{case['id']}/48",flush=True)
diffs=[r['arms']['retain']['post_misses']-r['arms']['reset']['post_misses'] for r in records]
summary=dict(cases=len(records),native_events=len(records)*3*4096,retain_vs_reset=dict(wins=sum(x<0 for x in diffs),ties=sum(x==0 for x in diffs),losses=sum(x>0 for x in diffs),total_miss_change=sum(diffs),mean_miss_change=sum(diffs)/len(diffs)),total_post_misses={arm:sum(r['arms'][arm]['post_misses'] for r in records) for arm in ('retain','reset','lru')})
(out/'records.json').write_text(json.dumps(records,indent=2)+'\n');(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
