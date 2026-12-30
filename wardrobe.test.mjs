import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const modules=['meta','domain/campaign','domain/gearCatalog','domain/autoEquip','domain/progression','infrastructure/profileCodec']
const code=await build({stdin:{contents:modules.map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs'})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
assert.equal(m.gear.length,82)
assert.equal(m.regular.length,9)
assert.equal(m.models.flat(2).length,82)
assert.equal(new Set(m.gear.map(d=>d.name)).size,82)
const random=new Set(m.regular.flat())
assert.equal(random.size,72)
for(const [id,d] of m.gear.entries()){
 assert.equal(d.id,id)
 assert(m.models[d.set][d.slot].includes(id))
}
const s=m.initial()
for(const [i,row] of m.regular.entries()){
 for(const channel of ['auto','sortie']){
  const t=m.initial()
  for(let j=0;j<8;j++){
   const id=row[j],d=m.gear[id]
   assert.equal(d.set,i);assert.equal(d.slot,j)
   t.load[j]=m.give(t,id,(i+j)%9).uid
   assert.equal(m.activeSet(m.setsOn(t)),j===7?i:-1)
   const expected=m.calc(m.initial(),0,channel)
   for(const g of t.bag)m.add(expected,m.itemStats(g))
   if(j===7){
    m.add(expected,m.sets[i].effect)
    if(channel==='sortie'&&m.sets[i].field)m.add(expected,m.sets[i].field)
   }
   assert.deepEqual(m.calc(t,0,channel),expected)
  }
  t.load[0]=m.give(t,m.regular[(i+1)%9][0],8).uid
  assert.equal(m.activeSet(m.setsOn(t)),-1)
 }
 s.run.best=m.gates.gear[i]
 assert.equal(m.itemPool(s),i+1)
 const r=m.initial();r.seconds=m.gates.gearSeconds[i];assert.equal(m.itemPool(r),i+1)
 const n=8*(i+1)*2,bag=new Set(Array.from({length:n},(_,j)=>m.gearFromRoll(r,(j+.5)/n)))
 assert.deepEqual(bag,new Set(m.models.slice(0,i+1).flat(2)))
 assert(bag.has(m.gearFromRoll(r,1)))
}
s.smith.levels=s.smith.levels.map((_,k)=>k)
for(let i=0;i<82;i++){
 m.give(s,i,i%9)
 if(i===57){
  s.load=m.regular[0].map(id=>id+1)
  s.bag[24].lock=true
  const old=m.migrate(m.encode(s))
  assert.deepEqual(old.bag,s.bag);assert.deepEqual(old.load,s.load);assert(!('presets' in old))
 }
}
for(let h=0;h<3;h++)for(let k=0;k<9;k++){
 s.run.pilot=h;s.load=m.regular[k].map(id=>id+1)
 const {current,swap}=m.compareItems(s,h)
 for(const g of s.bag){
  const test=s.load.slice();test[m.gear[g.id].slot]=g.uid
  assert.equal(swap(g),m.measure(s,h,test).power-current.power)
 }
 const view={...m.defaultView(),sort:4,hideWorn:true}
 for(const reverse of [true,false]){
  const sorted=m.arrange(s,{...view,reverse},()=>true,swap)
  assert.equal(sorted.length,74)
  sorted.slice(1).forEach((g,i)=>assert(reverse?swap(sorted[i])<=swap(g):swap(sorted[i])>=swap(g)))
 }
}
for(let n=0;n<9;n++){
 const p=m.initial(),h=n%3
 p.run.pilot=h
 const choices=m.regular[n].map((id,j)=>[m.give(p,id,(n+j)%9),m.give(p,m.regular[(n+1)%9][j],(n+j*2)%9)])
 const table=Array.from({length:256},(_,mask)=>m.measure(p,h,choices.map((pair,j)=>pair[(mask>>j)&1].uid)))
 for(const aim of ['power','sortie']){
  const result=m.equipPlan(p,h,aim).best,key=aim==='power'?'power':'damage'
  assert.equal(result[key],Math.max(...table.map(t=>t[key])))
 }
}
for(const d of m.gear.filter(g=>!random.has(g.id))){
 const p=m.initial()
 p.smith.levels[d.slot]=5
 const a=m.give(p,d.id,1),b=m.give(p,m.regular[d.set][d.slot],1)
 const reject=list=>{const before=m.encode(p);assert(!m.consume(p,list));assert.equal(m.encode(p),before)}
 reject([a,a]);reject([{...a},b])
 a.lock=true;reject([a,b]);a.lock=false
 b.lock=true;reject([a,b]);b.lock=false
 p.load[d.slot]=b.uid;reject([a,b]);p.load[d.slot]=a.uid
 assert(m.consume(p,[a,b]));assert.equal(p.bag[0],a)
 assert.deepEqual([a.id,a.rank,a.lv,p.load[d.slot]],[d.id,2,5,a.uid])
 assert.deepEqual([p.core,p.gold,p.alloy],[0,0,0])
 reject([a,b])
}
console.log('82 gear, 9 full sets, 2214 swaps, 2304 loadouts, migration and model fusion passed')
