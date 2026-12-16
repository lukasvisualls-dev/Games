# Run from a directory containing the MakeHuman CC0 source files:
# base.obj, male.target, female.target, weights.json (default_weights.mhw).
# Python dependencies: numpy, scipy. See game asset LICENSE.txt.
import json, numpy as np, math
from collections import defaultdict
from scipy.spatial.transform import Rotation
from scipy.sparse import coo_matrix
V=[]; groups=defaultdict(list); group=''
for line in open('base.obj'):
 p=line.split()
 if not p: continue
 if p[0]=='v': V.append([float(a) for a in p[1:4]])
 elif p[0]=='g': group=p[1]
 elif p[0]=='f':groups[group].append([int(a.split('/')[0])-1 for a in p[1:]])
V=np.array(V);weights=json.load(open('weights.json'))['weights']
W=np.zeros((len(V),5));handW=np.zeros(len(V))
for bone,entries in weights.items():
 if bone.endswith(('.L','.R')):
  side=1 if bone.endswith('.L') else 3
  if bone.startswith('upperarm'):channel=side
  elif bone.startswith(('lowerarm','wrist','finger','metacarpal')):channel=side+1
  else:channel=0
 else:channel=0
 for i,w in entries:
  W[i,channel]+=w
  if bone.startswith(('wrist','finger','metacarpal')):handW[i]+=w
W[W.sum(1)==0,0]=1;W/=W.sum(1)[:,None]
def avg(p,g):return p[list({i for f in groups[g] for i in f})].mean(0)
def norm(v):return v/(np.linalg.norm(v) or 1)
def align(v,w):
 a,b=norm(v),norm(w);c=np.clip(a@b,-1,1);axis=np.cross(a,b)
 if np.linalg.norm(axis)<1e-6:return np.eye(3) if c>0 else Rotation.from_rotvec(np.pi*norm(np.cross(a,[1,0,0]) if abs(a[0])<.8 else np.cross(a,[0,1,0]))).as_matrix()
 return Rotation.from_rotvec(norm(axis)*np.arccos(c)).as_matrix()
def calc_pose(p,j,mode):
 out=p*W[:,0,None]
 for k,side in [(1,1),(3,-1)]:
  shoulder,elbow,wrist=j[side];u=elbow-shoulder;l=wrist-elbow;a,b=np.linalg.norm(u),np.linalg.norm(l)
  if mode=='rest':E=shoulder+a*norm(np.array([side*.22,-.98,.02]));H=E+b*norm(np.array([side*.04,-.99,.10]))
  else:
   if mode=='world':H=np.array([side*.08,shoulder[1]-.25,.29 if side==1 else .46])
   else:H=np.array([side*.28,shoulder[1]+.32,.08])
   d=H-shoulder;dist=np.clip(np.linalg.norm(d),.09,a+b-.005);d=norm(d);H=shoulder+d*dist;x=(a*a-b*b+dist*dist)/(2*dist);r=np.sqrt(max(0,a*a-x*x))
   hint=np.array([side*.75,-.6,-.12]) if mode=='world' else np.array([side*.9,-.65,0]);E=shoulder+d*x+norm(hint-(hint@d)*d)*r
  Ru=align(u,E-shoulder);Rl=align(Ru@l,H-E)@Ru;X=(p-shoulder)@Ru.T+shoulder;Y=(p-elbow)@Rl.T+E
  out+=X*W[:,k,None]+Y*W[:,k+1,None]
 return out
def tri(f):return [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)]
triangles=np.array([t for f in groups['body'] for t in tri(f)],dtype=int)
def normals(p,tris=triangles):
 a,b,c=p[tris[:,0]],p[tris[:,1]],p[tris[:,2]];fn=np.cross(b-a,c-a);n=np.zeros_like(p)
 for z in range(3):np.add.at(n,tris[:,z],fn)
 return n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-10)
# Mesh adjacency for subtle cloth smoothing, preserving anatomical proportion.
edges=np.vstack([triangles[:,[0,1]],triangles[:,[1,2]],triangles[:,[2,0]]]);edges=np.unique(np.vstack([edges,edges[:,::-1]]),axis=0)
A=coo_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(len(V),len(V))).tocsr()
degrees=np.array(A.sum(1)).ravel();degrees[degrees==0]=1
def smooth(p,passes=5):
 q=p.copy()
 for _ in range(passes): q=q*.48+(A@q/ degrees[:,None])*.52
 return q
def dense_mesh(p,n,faces,colors=None):
 if len(faces)==0:return {"p":[],"n":[],"i":[]}
 used, inv=np.unique(np.array(faces).ravel(),return_inverse=True);d={"p":np.round(p[used],5).ravel().tolist(),"n":np.round(n[used],3).ravel().tolist(),"i":inv.tolist()}
 if colors is not None:d["c"]=np.round(colors[used],3).ravel().tolist()
 # UV on the avatar surface for procedural cloth weave and skin micro-bump.
 pp=p[used];d["uv"]=np.round(np.column_stack([np.arctan2(pp[:,0],pp[:,2])/(2*np.pi)+.5,pp[:,1]]),4).ravel().tolist()
 return d
def average_color(p,eye,sex):
 base=np.array([.74,.50,.37]) if sex=='male' else np.array([.80,.58,.47]);color=np.tile(base,(len(p),1));y=p[:,1];x=p[:,0];z=p[:,2];ey=eye[1]
 cheek=np.exp(-((np.abs(x)-eye[0]*1.6)/.029)**2-((y-(ey-.028))/.023)**2-((z-eye[2])/.04)**2);color+=cheek[:,None]*np.array([.04,-.035,-.027])
 lip=np.exp(-(x/.026)**4-((y-(ey-.075))/.0085)**2-((z-(eye[2]+.014))/.027)**2);color+=lip[:,None]*np.array([.055,-.13,-.10])
 return np.clip(color,0,1)
def intersect_fields(fields):
 # Clip mesh polygons against continuous anatomical boundaries, not face centers.
 # New shared vertices interpolate original pose, normal and material interpolation.
 N=len(V);F=fields.tolist();pairs=[];cache={};regions=defaultdict(list);garments=defaultdict(list)
 def cut(a,b,k):
  key=(min(a,b),max(a,b),k)
  if key in cache:return cache[key]
  va,vb=F[a][k],F[b][k];t=float(np.clip(va/(va-vb),0,1)) if va!=vb else .5
  if t<1e-7:return a
  if t>1-1e-7:return b
  c=len(F);F.append([x+(y-x)*t for x,y in zip(F[a],F[b])]);F[c][k]=0;cache[key]=c;pairs.append((a,b,t));return c
 def split(poly,k):
  yes=[];no=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   va,vb=F[a][k],F[b][k];ia=va>=0;ib=vb>=0
   if ia:yes.append(a)
   else:no.append(a)
   if ia!=ib:
    m=cut(a,b,k);yes.append(m);no.append(m)
  # Discard degenerate triangles after clipping.
  def clean(l):
   l=[a for i,a in enumerate(l) if i==0 or a!=l[i-1]]
   if len(l)>1 and l[0]==l[-1]:l.pop()
   return l if len(set(l))>=3 else []
  return clean(yes),clean(no)
 for tr in triangles.tolist():
  work=[(tr,'skin',0)]
  for k in range(fields.shape[1]):
   next_work=[]
   for poly,category,mask in work:
    yes,no=split(poly,k)
    if no:next_work.append((no,category,mask))
    if yes:
     if k<3:next_work.append((yes,['briefs','bra','scalp'][k],mask))
     else:next_work.append((yes,category,mask|(1<<(k-3))))
   work=next_work
  for poly,category,mask in work:
   ts=tri(poly);regions[category+':'+str(mask)].extend(ts)
   for i,name in enumerate(['shirt','pants','gloves','boots']):
    if mask&(1<<i):garments[name].extend(ts)
 return pairs,regions,garments
def extend(a,pairs):
 out=np.empty((len(a)+len(pairs),a.shape[1]));out[:len(a)]=a
 for i,(x,y,t) in enumerate(pairs):out[len(a)+i]=out[x]*(1-t)+out[y]*t
 return out
BONES=['hips','spine','neck','head']+[side+part for side in ['L','R'] for part in ['thigh','calf','foot','upper','fore','hand']]
BONES += [f'{side}finger{digit}-{segment}' for side in ['L','R'] for digit in range(1,6) for segment in range(1,4)]
SW=np.zeros((len(V),len(BONES)))
for bone,entries in weights.items():
 side=bone[-1] if bone.endswith(('.L','.R')) else ''
 if bone.startswith(('upperleg',)): key=side+'thigh'
 elif bone.startswith('lowerleg'):key=side+'calf'
 elif bone.startswith(('foot','toe')):key=side+'foot'
 elif bone.startswith('upperarm'):key=side+'upper'
 elif bone.startswith('lowerarm'):key=side+'fore'
 elif bone.startswith('finger'):key=side+bone.split('.')[0]
 elif bone.startswith(('wrist','metacarpal')):key=side+'hand'
 elif bone.startswith(('root','pelvis')):key='hips'
 elif bone.startswith(('spine','breast','clavicle','shoulder')):key='spine'
 elif bone.startswith('neck'):key='neck'
 else:key='head'
 for i,w in entries: SW[i,BONES.index(key)]+=w
SW[SW.sum(1)==0,3]=1;SW/=SW.sum(1)[:,None]
import base64,gzip,pathlib
def packed(a,dtype):return base64.b64encode(np.array(a,dtype=dtype).tobytes()).decode()
def make(sex):
 p=V.copy()
 for l in open(sex+'.target'):
  s=l.split()
  if s and s[0].isdigit():p[int(s[0])]+=np.array(list(map(float,s[1:4])))
 basefloor=p[np.unique(triangles),1].min();p=(p-np.array([0,basefloor,.10]))*.109
 j={}
 for side,label in [(1,'l'),(-1,'r')]:j[side]=[avg(p,'joint-'+label+'-'+i) for i in ['shoulder','elbow','hand']]
 eyes=[avg(p,'helper-'+label+'-eye') for label in ['l','r']];head=avg(p,'joint-head');height=p[np.unique(triangles),1].max();ey=eyes[0]
 h=p[:,1]/height;x=np.abs(p[:,0]);z=p[:,2];arm=W[:,1:].sum(1)
 def mi(*arr):return np.minimum.reduce(arr)
 def ma(*arr):return np.maximum.reduce(arr)
 # briefs cover all pelvic anatomy; female sports brief has curved leg openings.
 lo=.435+(.052*np.clip(x/.145,0,1) if sex=='female' else np.zeros_like(x))
 brief=ma(mi(h-lo,.555-h,.27-arm),mi(h-(.420 if sex=='female' else .408),.555-h,(.036 if sex=='female' else .071)-x,.21-arm))
 if sex=='female':
  braBand=mi(h-.664,.777-h,.36-arm)
  strap=mi(h-.75,.84-h,.025-np.abs(x-.092),.29-arm)
  bra=ma(braBand,strap)
 else:bra=np.full(len(p),-1.)
 scalp=mi(p[:,1]-(ey[1]+.060-np.clip((ey[2]-z)/.14,0,1)*.07),h-.865)
 shirt=ma(mi(h-.518,.831-h,.39-arm),mi(arm-.38,.47-handW))
 pants=mi(h-.10,.544-h,.27-arm)
 gloves=mi(handW-.45,arm-.35)
 boots=mi(.116-h,.15-arm)
 fields=np.column_stack([brief,bra,scalp,shirt,pants,gloves,boots]);pairs,regions,garments=intersect_fields(fields)
 colors=extend(average_color(p,ey,sex),pairs)
 # Retain original continuous body topology and weights, not a static pose.
 M=extend(SW,pairs)
 def layer(q,faces,colors=None,eye=False):
  used,inv=np.unique(np.array(faces).ravel(),return_inverse=True)
  ww=M[used].copy()
  if eye:ww[:]=0;ww[:,3]=1
  idx=np.argsort(-ww,axis=1)[:,:4];w=np.take_along_axis(ww,idx,axis=1);w/=w.sum(1)[:,None]
  pp=q[used]; d={"p":packed(np.round(pp*10000),'<i2'),"i":packed(inv,'<u2'),"b":packed(idx,'u1'),"w":packed(np.round(w*255),'u1')}
  if colors is not None:d["c"]=packed(np.round(colors[used]*255),'u1')
  return d
 posExt=extend(p,pairs);layers={}
 for name,faces in regions.items():
  if faces:layers['body:'+name]=layer(posExt,faces,colors if name.startswith('skin') else None)
 sm=smooth(p,5);smN=normals(sm)
 for name,faces in garments.items():
  offset={'shirt':.017,'pants':.014,'gloves':.005,'boots':.016}[name]
  ph=p[:,1]*76+np.abs(p[:,0])*30
  folds=(.0025*np.sin(ph)+.0013*np.sin(ph*.61)) if name in ['shirt','pants'] else np.zeros(len(p))
  q=(sm if name in ['shirt','pants','boots'] else p)+smN*(offset+folds)[:,None]
  layers['garment:'+name]=layer(extend(q,pairs),faces)
 for label in ['l','r']:
  tr=np.array([t for f in groups['helper-'+label+'-eye'] for t in tri(f)],dtype=int);layers['eye:'+label]=layer(posExt,tr,eye=True)
 joints={k:avg(p,g).round(5).tolist() for k,g in [('hips','joint-pelvis'),('spine','joint-spine-1'),('neck','joint-neck'),('head','joint-head')]}
 for side in ['L','R']:
  for k,g in [('thigh','upper-leg'),('calf','knee'),('foot','ankle'),('upper','shoulder'),('fore','elbow'),('hand','hand')]:joints[side+k]=avg(p,'joint-'+side.lower()+'-'+g).round(5).tolist()
  for digit in range(1,6):
   for segment in range(1,5):joints[f'{side}finger{digit}-{segment}']=avg(p,f'joint-{side.lower()}-finger-{digit}-{segment}').round(5).tolist()
 return {"height":float(height),"head":head.round(5).tolist(),"eyes":[e.round(5).tolist() for e in eyes],"joints":joints,"bones":BONES,"layers":layers}

folder=pathlib.Path(__file__).resolve().parents[1]/'games/battle-royale/assets/fortzone-human'
folder.mkdir(parents=True,exist_ok=True)
manifest={'rigVersion':2,'boneCount':46}
for sex in ['male','female']:
 d=make(sex);raw=gzip.compress(json.dumps(d,separators=(',',':')).encode(),compresslevel=9,mtime=0)
 names=[]
 for n,i in enumerate(range(0,len(raw),48000)):
  name=f'{sex}-{n}.bin';(folder/name).write_bytes(raw[i:i+48000]);names.append(name)
 manifest[sex]=names
 print(sex,len(raw),len(names))
(folder/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')))
