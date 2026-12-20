import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'battle-package'),src=fs.readFileSync(path.join(root,'fortzone-settings.js'),'utf8'),db=new Map();
const context=vm.createContext({localStorage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}});
vm.runInContext(src+'\nthis.settings=FortzoneSettings',context);
const s=context.settings;
assert.equal(s.categories.length,7);assert.equal(Object.keys(s.schema).length,31);
for(const [id,def] of Object.entries(s.schema)){assert.equal(s.get(id),def[2]);if(Array.isArray(def[3])){s.set(id,def[3].at(-1));assert.equal(s.get(id),def[3].at(-1));s.set(id,'invalid');assert.equal(s.get(id),def[2]);}else{s.set(id,99999);assert.equal(s.get(id),def[4]);s.set(id,-99999);assert.equal(s.get(id),def[3]);s.set(id,NaN);assert.equal(s.get(id),def[2]);}}
s.set('fpp',97);s.set('horizontal',150);s.set('shots',40);s.reset('camera');assert.equal(s.get('fpp'),75);assert.equal(s.get('horizontal'),150);assert.equal(s.get('shots'),40);assert.equal(JSON.parse(db.get('fz-settings-154')).shots,40);
console.log('PASS 31 new settings, bounds, persistence, category reset and seven categories (legacy controls retained separately)');
