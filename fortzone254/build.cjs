const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
const dir=__dirname,source=process.argv[2],web=process.argv[3];
if(!source||!web)throw Error('node build.cjs <Anime Pilot source> <game web>');
fs.cpSync(path.join(source,'src'),path.join(dir,'upstream/src'),{recursive:true});
fs.cpSync(path.join(source,'models'),path.join(dir,'upstream/models'),{recursive:true});
let toon=path.join(dir,'upstream/src/player/toon.ts'),s=fs.readFileSync(toon,'utf8');
// Clay native skinned meshes are transformed before the shader. Three.js r149 requires its own skin chunks.
s=s.replaceAll('#include <colorspace_fragment>','#include <encodings_fragment>');
 
s=s.replaceAll('vec4 at = modelMatrix * vec4(position, 1.0);', '#include <skinbase_vertex>\n    vec3 transformed = position;\n    #include <skinning_vertex>\n    vec4 at = modelMatrix * vec4(transformed, 1.0);');
s=s.replaceAll('vec4(normal, 0.0)', 'vec4(objectNormal, 0.0)');
s=s.replaceAll('#include <skinbase_vertex>','#include <skinbase_vertex>\n    vec3 objectNormal = normal;\n    #include <skinnormal_vertex>');
 
s=s.replace('    vPaint = color; vArt = uv;', '    vPaint = vec4(color); vArt = uv;');
s=s.replace('    vPaint = color;','    vPaint = vec4(color);');
s=s.replace('    #include <shadowmap_vertex>','    vec4 worldPosition = at;\n    #include <shadowmap_vertex>');

s=s.replaceAll('lights: true,','lights: true, vertexColors: true,');
s=s.replace('side: BackSide,','side: BackSide, vertexColors:true,');
s=s.replaceAll('vertexShader: `\n','vertexShader: `\n#include <common>\n#include <skinning_pars_vertex>\n');
s=s.replace('const vertex = (head: string, bend: string): string => `\n#include <common>','const vertex = (head: string, bend: string): string => `\n#include <common>\n#include <skinning_pars_vertex>');
// The original "ink" shader is shared; copy per mesh so other actors cannot dispose its material.
s=s.replace('mesh.name === "Face" ? faceInk : mesh.name === "Hair" ? hairInk : ink;', '(mesh.name === "Face" ? faceInk : mesh.name === "Hair" ? hairInk : ink).clone();');
s=s.replace('line.frustumCulled = false;', 'line.frustumCulled = false; line.userData.sharedBattleGeometry = true;');
s=s.replace('mesh.material = paint;', 'mesh.material = paint; if ((paint as any).lights) { (paint as any).uniforms = Object.assign((paint as any).uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.lights)); }');
s=s.replace('#include <shadowmap_pars_fragment>','#include <packing>\n#include <shadowmap_pars_fragment>');
fs.writeFileSync(toon,s);
const world=path.join(dir,"upstream/src/world/light.ts");fs.writeFileSync(world,fs.readFileSync(world,"utf8").replace("    for (int i = 0; i < NUM_POINT_LIGHTS;", "#if NUM_POINT_LIGHTS > 0\n    for (int i = 0; i < NUM_POINT_LIGHTS;").replace("    return sum /","#endif\n    return sum /"));
const hair=path.join(dir,"upstream/src/player/paint/hair.ts");fs.writeFileSync(hair,fs.readFileSync(hair,"utf8").replaceAll("patch(","pilotPatch("));
const look=path.join(dir,'upstream/src/player/look.ts');let l=fs.readFileSync(look,'utf8').replace('t.colorSpace = SRGBColorSpace;', '(t as any).encoding = (window as any).THREE.sRGBEncoding;');fs.writeFileSync(look,l);
// This is a build-time adapter, never a replacement animation library.
esbuild.buildSync({entryPoints:[path.join(dir,'pilot-adapter.ts')],bundle:true,format:'iife',target:'es2020',alias:{three:path.join(dir,'three-shim.js'),clay:path.join(dir,'clay-shim.js')},outfile:path.join(web,'anime-pilot.js')});
const out=path.join(web,'assets/anime-pilot');fs.mkdirSync(out,{recursive:true});fs.cpSync(path.join(source,'assets/textures'),path.join(out,'textures'),{recursive:true});fs.copyFileSync(path.join(source,'LICENSE'),path.join(out,'LICENSE.txt'));
