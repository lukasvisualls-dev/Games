import json,pathlib,urllib.request,concurrent.futures
models=json.loads(pathlib.Path('games/battle-royale/weapon-assets-candidate.json').read_text())['models']
def inspect(m):
    out=dict(m)
    try:
        request=urllib.request.Request('https://api.sketchfab.com/v3/models/'+m['uid'],headers={'User-Agent':'FORTZONE asset license audit','Accept':'application/json'})
        with urllib.request.urlopen(request,timeout=20) as response:
            data=json.load(response)
        license=data.get('license')
        out.update(title=data.get('name'),downloadable=data.get('isDownloadable'),license=license,animationCount=data.get('animationCount'),status='metadata-inspected; original files not obtained')
    except Exception as e:
        out.update(status='metadata unavailable',error=str(e))
    return out
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    report=list(pool.map(inspect,models))
pathlib.Path('weapon-audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
for m in report: print(json.dumps(m,ensure_ascii=False))
