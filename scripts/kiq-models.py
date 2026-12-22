"""Use the same mesh export contract as the original cast, from distinct MIT files."""
from pathlib import Path
import sys,hashlib,subprocess,shutil,importlib.util,json
spec=importlib.util.spec_from_file_location("rocket",Path(__file__).with_name('import-operators.py'))
rocket=importlib.util.module_from_spec(spec)
spec.loader.exec_module(rocket)
rocket.actors={'kiqm':('Male_Adult_03','m004'),'kiqf':('Female_Adult_03','f003')}
if '--' in sys.argv:
    rocket.export()
else:
    from PIL import Image
    src,out=map(Path,sys.argv[-2:])
    out.mkdir(exist_ok=True,parents=True)
    lock=json.loads(Path(__file__).with_name('kiq-lock.json').read_text())
    for path,sha in lock['files'].items():
        f=src/Path(path).name
        assert hashlib.sha256(f.read_bytes()).hexdigest()==sha, path
    for name,(_,prefix) in rocket.actors.items():
        for part in ['head_color','head_normal','body_color','body_normal','opacity_color']:
            img=Image.open(src/(prefix+'_'+part+'.tga'))
            if part=='opacity_color':
                img.save(out/(name+'-hair.png'))
            else:
                img.convert('RGB').save(out/(name+'-'+part+'.jpg'),quality=97,subsampling=0,optimize=True)
    subprocess.run(['blender','-b','--factory-startup','-t','2','--python-exit-code','1','-P',__file__,'--',str(src.resolve()),str(out.resolve())],check=True)
    shutil.copyfile(Path(__file__).with_name('kiq-lock.json'),out/'kiq-lock.json')
