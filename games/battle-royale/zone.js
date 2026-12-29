// zone.js — a tempestade 3D: parede cilíndrica roxa que encolhe em fases

class Zone {
  constructor(scene) {
    this.x = 0;
    this.z = 0;
    this.radius = HALF_WORLD*Math.SQRT2+15;

    // 5 safes: a primeira fecha bem devagar e cada uma seguinte fecha mais
    // rápido; a última fecha POR COMPLETO (raio 0 = tempestade toma tudo)
    this.phases = [
      { wait: 45, shrink: 50, radius: 240, dps: 1 },
      { wait: 30, shrink: 35, radius: 150, dps: 2 },
      { wait: 22, shrink: 26, radius: 90,  dps: 4 },
      { wait: 18, shrink: 18, radius: 45,  dps: 7 },
      { wait: 14, shrink: 12, radius: 0,   dps: 12 },
    ];
    if(activeMapId!=='classic')for(const p of this.phases){p.radius*=WORLD_SIZE/800;p.wait*=Math.sqrt(WORLD_SIZE/800);p.shrink*=Math.sqrt(WORLD_SIZE/800);}
    this.phaseIndex = 0;
    this.state = 'waiting'; // 'waiting' | 'shrinking' | 'done'
    this.timer = this.phases[0].wait;
    this.duration = 0;

    this.computeNextTarget();

    // parede da tempestade (cilindro translúcido, raio 1 escalado)
    // Parede de energia: visível de perto, discreta no horizonte.
    this.wallMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 420, 96, 1, true),
      new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,
        uniforms:{clock:FZ2Render.windClock,noiseMap:{value:FZ2Render.noiseTexture()},ring:{value:1},near:{value:0}},
        vertexShader:'varying vec3 w;varying vec2 u;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:`uniform float clock,ring;uniform sampler2D noiseMap;varying vec3 w;varying vec2 u;
        void main(){float d=distance(cameraPosition,w),arc=u.x*6.2832*ring;
         float a=texture2D(noiseMap,vec2(arc*.011+clock*.02,w.y*.016-clock*.035)).g,b=texture2D(noiseMap,vec2(arc*.037-clock*.03,w.y*.05+clock*.02)).r;
         float line=smoothstep(.70,.88,a*.75+b*.4),grid=smoothstep(.93,1.,abs(fract(arc*.05)*2.-1.))*.35+smoothstep(.93,1.,abs(fract(w.y*.05)*2.-1.))*.25;
         float up=smoothstep(130.,8.,w.y),k=(.055+.34*line*smoothstep(260.,25.,d)+grid*.30*smoothstep(150.,15.,d)+.16*smoothstep(26.,0.,abs(w.y-cameraPosition.y+1.)))*up*smoothstep(2200.,30.,d);
         gl_FragColor=vec4(mix(vec3(.08,.32,.95),vec3(.45,.85,1.6),line),clamp(k,0.,.62));}`
      })
    );
    this.wallMesh.frustumCulled = false;
    scene.add(this.wallMesh);

    // Draw only the local arc, using terrain heights rather than roofs/scans.
    // A duplicated closing loop permits one contiguous draw range across angle zero.
    const ringGeo = new THREE.BufferGeometry();
    this.targetRing = new THREE.Line(ringGeo, new THREE.ShaderMaterial({
      uniforms:{viewer:{value:new THREE.Vector2()}},
      vertexShader:'varying vec2 groundXZ; void main(){groundXZ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform vec2 viewer; varying vec2 groundXZ; void main(){float a=1.0-smoothstep(85.0,100.0,distance(groundXZ,viewer));if(a<=0.0)discard;gl_FragColor=vec4(1.0,1.0,1.0,a);}',
      transparent:true,depthTest:true,depthWrite:false
    }));
    this.targetRing.frustumCulled=false;
    this.targetRing.visible=false;
    this.ringKey='';
    scene.add(this.targetRing);

    this.updateMeshes();
  }

  get dps() {
    const i = Math.min(this.phaseIndex, this.phases.length - 1);
    return this.phases[i].dps;
  }

  // sorteia o próximo círculo, sempre contido no atual
  computeNextTarget() {
    const phase = this.phases[this.phaseIndex];
    const maxOffset = Math.max(0, this.radius - phase.radius);
    const angle = Math.random() * Math.PI * 2;
    const d = Math.random() * maxOffset * 0.8;
    this.targetX = this.x + Math.cos(angle) * d;
    this.targetZ = this.z + Math.sin(angle) * d;
    this.targetRadius = phase.radius;
  }

  update(dt) {
    if (this.state === 'done') return;
    this.timer -= dt;
    const phase = this.phases[this.phaseIndex];

    if (this.state === 'waiting') {
      if (this.timer <= 0) {
        this.state = 'shrinking';
        this.timer = phase.shrink;
        this.duration = phase.shrink;
        this.startX = this.x;
        this.startZ = this.z;
        this.startRadius = this.radius;
      }
    } else if (this.state === 'shrinking') {
      const t = Math.min(1, Math.max(0, 1 - this.timer / this.duration));
      this.x = this.startX + (this.targetX - this.startX) * t;
      this.z = this.startZ + (this.targetZ - this.startZ) * t;
      this.radius = this.startRadius + (this.targetRadius - this.startRadius) * t;

      if (this.timer <= 0) {
        this.x = this.targetX;
        this.z = this.targetZ;
        this.radius = this.targetRadius;
        this.phaseIndex++;
        if (this.phaseIndex >= this.phases.length) {
          this.state = 'done';
        } else {
          this.state = 'waiting';
          this.timer = this.phases[this.phaseIndex].wait;
          this.computeNextTarget();
        }
      }
    }
  }

  // sincroniza as malhas 3D com o estado lógico
  updateMeshes() {
    this.wallMesh.scale.set(Math.max(.01,this.radius), 1, Math.max(.01,this.radius));
    this.wallMesh.position.set(this.x, 190, this.z);this.wallMesh.material.uniforms.ring.value=this.radius;
    this.wallMesh.visible=!(game?.training||game?.customRules?.storm===false);

  }

  updateTargetRing(viewer, enabled=true) {
    const ring=this.targetRing, r=this.targetRadius;
    const d=viewer?Math.hypot(viewer.x-this.targetX,viewer.z-this.targetZ):Infinity;
    ring.visible=!!viewer&&enabled&&this.state!=='done'&&r>0&&Number.isFinite(d)&&Math.abs(d-r)<100;
    if(!ring.visible)return;
    const key=[this.targetX,this.targetZ,r,activeMapId].join(':');
    if(key!==this.ringKey){
      this.ringKey=key;
      // At most 1.25m between samples: avoids long chords cutting over terrain.
      const n=this.ringCount=Math.max(48,Math.ceil(2*Math.PI*r/1.25));
      const positions=new Float32Array((2*n+1)*3);
      for(let i=0;i<n;i++){
        const a=i/n*Math.PI*2,x=this.targetX+Math.cos(a)*r,z=this.targetZ+Math.sin(a)*r;
        const y=activeMapId==='classic'?Math.max(-.6,terrainHeight(x,z)):Math.max(0,arenaGroundBase(x,z));
        positions[i*3]=x;positions[i*3+1]=y+.12;positions[i*3+2]=z;
      }
      positions.set(positions.subarray(0,n*3),n*3);positions.set(positions.subarray(0,3),2*n*3);
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
      ring.geometry.dispose();ring.geometry=geo;
    }
    ring.material.uniforms.viewer.value.set(viewer.x,viewer.z);
    const n=this.ringCount;
    if(d+r<100||d<.0001){ring.geometry.setDrawRange(0,n+1);return;}
    const angle=Math.atan2(viewer.z-this.targetZ,viewer.x-this.targetX);
    const half=Math.acos(Math.max(-1,Math.min(1,(d*d+r*r-10000)/(2*d*r))));
    const units=n/(Math.PI*2),start=Math.floor((angle-half)*units)-1,end=Math.ceil((angle+half)*units)+1;
    ring.geometry.setDrawRange(((start%n)+n)%n,Math.min(n+1,end-start+1));
  }

  contains(x, z) {
    const dx = x - this.x;
    const dz = z - this.z;
    return dx * dx + dz * dz <= this.radius * this.radius;
  }

  statusText() {
    if (this.state === 'waiting') return `Zona ${this.phaseIndex + 1}/5 · fecha em ${Math.floor(Math.ceil(this.timer)/60)}:${String(Math.ceil(this.timer)%60).padStart(2,'0')}`;
    if (this.state === 'shrinking') return 'A zona está fechando';
    return 'Zona final fechada';
  }
}

