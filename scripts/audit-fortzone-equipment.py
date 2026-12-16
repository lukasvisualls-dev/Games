import concurrent.futures,json,pathlib,urllib.request
models=json.loads(pathlib.Path('games/battle-royale/realism-assets-candidate.json').read_text())['pendingManual']
def inspect(m):
    out=dict(m)
    try:
        req=urllib.request.Request('https://api.sketchfab.com/v3/models/'+m['uid'],headers={'User-Agent':'FORTZONE equipment audit','Accept':'application/json'})
        with urllib.request.urlopen(req,timeout=20) as response:
            data=json.load(response)
        license=data.get('license') or {}
        downloadable=bool(data.get('isDownloadable'))
        out.update(title=data.get('name'),author=(data.get('user') or {}).get('displayName'),license=license,downloadable=downloadable,faceCount=data.get('faceCount'),status='awaiting-authorized-file' if downloadable and license.get('slug') in ('by','cc0') else 'blocked-license-or-download')
    except Exception as e:
        out.update(status='metadata-unavailable',error=str(e))
    return out
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    report=list(pool.map(inspect,models))
pathlib.Path('equipment-audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
for m in report: print(json.dumps(m,ensure_ascii=False))
if any(m['status']=='metadata-unavailable' for m in report):raise SystemExit(1)
