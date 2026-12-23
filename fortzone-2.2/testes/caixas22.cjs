const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');process.chdir(__dirname+'/../jogo');
const elements={};const node=()=>({hidden:false,innerHTML:'',style:{},options:[],prepend(){},append(){},addEventListener(){}});
const memory=new Map([['fz2_progresso',JSON.stringify({v:1,xp:1000,creditos:0,total:{partida:5}})]]);
const ctx={console,assert,document:{createElement:node,querySelector:node,getElementById:id=>elements[id]??=node()},localStorage:{getItem:id=>memory.get(id),setItem:(id,v)=>memory.set(id,v)},clearTimeout(){},setTimeout(){},addEventListener(){},OperatorKit:{models:{}}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync('arena-content.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('fz2-progress.js','utf8'),ctx);
vm.runInContext(`assert.equal(FZ2Progress.crates(),5);assert.equal(FZ2Progress.unlocked('expedicao22'),false);
for(const id of FZ2Progress.crateIds){assert.ok(FZ2Progress.claimCrate());assert.ok(FZ2Progress.unlocked(id));}
assert.equal(FZ2Progress.claimCrate(),'150 créditos');assert.equal(FZ2Progress.claimCrate(),null);assert.equal(FZ2Progress.crates(),0);
assert.equal(JSON.parse(localStorage.getItem('fz2_progresso')).caixaSkins.length,4);console.log('OK · caixas por partida, skins únicas, crédito após coleção, persistência e limite');`,ctx);
