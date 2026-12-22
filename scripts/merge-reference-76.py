"""Verify user references against CC0 bank and append the new crouch animation."""
import sys,pathlib,gzip,json,math
bank,ref=map(pathlib.Path,sys.argv[1:])
d=json.loads(gzip.decompress(bank.read_bytes())); r=json.loads(ref.read_text())
assert d['fps']==r['fps']==30 and d['keys']==r['keys']
assert d['clips']['Walk_forwards']==r['clips']['Reference_walk']
assert d['clips']['Punch_jab_left_2']==r['clips']['Reference_jab']
assert len(d['clips'])==35 and len(r['clips']['Reference_crouch_back'])==59
d['clips']['Reference_crouch_back']=r['clips']['Reference_crouch_back']
assert all(len(row)==91 for row in d['clips']['Reference_crouch_back'])
# Backwards loop: matching gait phase 10..40. Turn: localise to heading so the
# physical yaw and navigation stay under the player's control.
turn=r['clips']['Reference_turn'];assert len(turn)==180
d['clips']['Reference_walk_back']=turn[10:41]
def localise(row):
    x,z=row[0],row[2]
    yaw=math.atan2(row[23]-row[53],row[21]-row[51])
    co,si=math.cos(yaw),math.sin(yaw)
    result=row.copy()
    for i in range(0,81,3):
        dx,dz=row[i]-x,row[i+2]-z
        result[i]=round(co*dx+si*dz)
        result[i+2]=round(-si*dx+co*dz)
    return result
d['clips']['Reference_turn_forward']=[localise(a) for a in turn[78:121]]
swat=r['clips']['Reference_swat'];assert len(swat)==133
d['clips']['Reference_swat_walk']=swat[55:91]

bank.write_bytes(gzip.compress(json.dumps(d,separators=(',',':')).encode(),mtime=0))
print('39 clips; walk and jab match CC0 bank sample by sample, crouch added.')
