from pathlib import Path
import csv,json,hashlib
records=json.load(open('results/first/records.json'));index=[]
for r in records:
 arms={}
 for arm in ('retain','reset','lru'):
  rows=[{k:int(v) for k,v in row.items()} for row in csv.DictReader(open('results/first/'+r['arms'][arm]['file']))]
  arms[arm]=dict(summary=r['arms'][arm],events=[[e[k] for k in ('id','hit','resident','filter','staging','core','ghost','guard')] for e in rows])
 data=dict(case=r,arms=arms,columns=['id','hit','resident','filter','staging','core','ghost','guard']);body=(json.dumps(data,separators=(',',':'))+'\n').encode();name=f"cases/{r['id']:03}.json";Path('website',name).write_bytes(body)
 index.append(dict(id=r['id'],initial=r['initial'],final=r['final'],family=r['family'],file=name,sha256=hashlib.sha256(body).hexdigest(),difference=r['arms']['retain']['post_misses']-r['arms']['reset']['post_misses']))
Path('website/index.json').write_text(json.dumps(dict(cases=index,summary=json.load(open('results/first/summary.json'))),separators=(',',':'))+'\n')
