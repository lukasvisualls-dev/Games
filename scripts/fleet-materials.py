"""Source for the FORTZONE fleet's tileable weathered enamel. No downloaded data."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(66217)
n=2048
def noise(k):
    a=rng.normal(size=(k,k)).astype('f')
    a=np.pad(a,1,mode='wrap')
    size=n+2*n//k
    return np.array(Image.fromarray(a).resize((size,size),Image.Resampling.BICUBIC))[n//k:-n//k,n//k:-n//k]
def byte(x):return np.clip(x,0,255).astype('uint8')
dust=noise(8)*3+noise(32)*3+noise(256)*2
grain=noise(1024)
scratches=Image.new("L",(n,n));draw=ImageDraw.Draw(scratches)
for i in range(1900):
    x,y=rng.integers(2,n-50,2)
    draw.line((x,y,x+rng.integers(2,42),y+rng.integers(-2,6)),int(rng.integers(4,66)))
wear=np.array(scratches).astype('f')+np.maximum(0,dust+grain*3-7)*3
coat=Image.fromarray(byte(240+dust+grain*2-wear)).resize((4096,4096),Image.Resampling.BICUBIC)
coat.save(out/'enamel.jpg',quality=86)
Image.fromarray(byte(192+dust*3+grain*7+wear)).save(out/'abrasion.jpg',quality=85)
y,x=np.gradient(grain*3-wear)
Image.fromarray(np.stack([byte(128-x),byte(128+y),byte(255-(x*x+y*y)/254)],-1)).save(out/'relief.jpg',quality=90,subsampling=0)
