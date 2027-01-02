import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const files=['meta','game','domain/encounter','domain/crewAccess','domain/pilotGrowth','domain/progression','domain/summons','domain/relics','application/summon','application/expedition','infrastructure/profileCodec']
const bundled=await build({stdin:{contents:files.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',bundled.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const ready=()=>({...m.initial(),core:100000,alloy:100,gold:10000})
const reload=s=>m.migrate(m.encode(s))
const draw=(s,key,r,n=1)=>m.summon(s,key,n,()=>true,typeof r==='number'?()=>r:r)
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b)
const {crew,skill,gear}=m.drawConfig
assert.equal(crew.chances.reduce((a,b)=>a+b),100)
assert.equal(crew.chances.length,m.heroes.length)
assert.equal(gear.ranks.reduce((a,b)=>a+b.chance,0),100)
assert.equal(m.moveCatalog.length,18)
assert.deepEqual(m.emptyDraws(),reload({...ready(),draws:undefined}).draws)
for(const value of [-1,.5,11,null,'1']){
 const s=ready();s.draws.levels[0]=value
 assert.throws(()=>reload(s),/스킬/)
}
for(const key of m.pools){
 const s=ready(),batch=key==='shared'?3:10
 let saves=0
 const before=m.encode(s),fail=()=>{saves++;s.run.peak=12345;return false}
 for(const n of [-1,0,1.5,2,9,11,NaN])assert(!m.summon(s,key,n,fail))
 for(const r of [-1,1,NaN,Infinity,undefined]){
  let i=0
  assert(!m.summon(s,key,batch,fail,()=>++i===batch-1?r:0))
 }
 assert.equal(saves,0)
 assert(!m.summon(s,key,batch,fail,()=>.99))
 assert.equal(saves,1)
 assert.equal(m.encode(s),before)
 assert.throws(()=>m.summon(s,key,batch,()=>{throw Error('no storage')},()=>.99))
 assert.equal(m.encode(s),before)
 s.core=m.drawConfig[key].price*batch-1
 assert(!draw(s,key,0,batch));s.core++
 const r=m.summon(s,key,batch,()=>{saves++;return true},()=>0)
 assert.equal(saves,2);assert.equal(r.items.length,batch)
 assert.equal(s.core,r.items.reduce((n,x)=>n+x.refund,0))
 assert.equal(s.draws.history[key].length,1)
 assert.deepEqual(reload(s).draws,s.draws)
 assert.deepEqual(reload(s).crew,s.crew)
 assert.equal(reload(s).core,s.core)
}
// NEW belongs to the first copy, not all identical draws in a batch.
for(const r of [0,.054]){
 const s=ready(),items=draw(s,'skill',r,10).items
 assert.equal(!!items[0].overclock,r>0)
 assert.deepEqual(items.map(p=>m.firstSkillPull('skill',p)),[true,...Array(9).fill(false)])
 assert.deepEqual(reload(s).draws.unread.skill,[0])
 assert(m.reviewSkills(s,'skill',0,()=>true))
 const capped=draw(s,'skill',0).items[0]
 assert(!m.firstSkillPull('skill',capped))
 assert.deepEqual(reload(s).draws.unread.skill,[])
}
{
 const s=ready()
 draw(s,'skill',0)
 draw(s,'shared',0)
 assert.deepEqual(reload(s).draws.unread,{skill:[0],shared:[0]})
 assert(m.reviewSkills(s,'skill','all',()=>true))
 draw(s,'skill',.054)
 assert.deepEqual(reload(s).draws.unread,{skill:[],shared:[0]})
 assert(m.reviewSkills(s,'shared','all',()=>true))
 assert.deepEqual(reload(s).draws.unread,{skill:[],shared:[]})
 assert.equal(s.unseen.length,1)
}
const tierSamples=[0,.65,.9]
for(const [h,r] of tierSamples.entries()){
 const s=ready(),v=draw(s,'crew',r).items[0]
 assert.equal(v.id,h);assert.equal(v.level,h?1:2)
 assert.equal(s.crew[h].lv,[1,3,6][h])
 assert(s.characters.includes(m.heroes[h].name))
 assert.equal(s.run.best,0);assert.equal(s.run.pilot,0)
 s.run.pilot=h;assert.equal(reload(s).run.pilot,h)
 assert(!m.train(s,h,'star'))
 const a=draw(s,'crew',r,10)
 assert.equal(a.items.filter(p=>!!p.refund).length,10-(crew.maxStars-v.level))
 assert.equal(s.crew[h].star,crew.maxStars)
 assert.equal(draw(s,'crew',r).items[0].refund,crew.refund)
}
{
 const s=ready()
 for(const r of tierSamples)draw(s,'crew',r,10)
 const before=m.encode(s)
 assert(!draw(s,'crew',.5));assert.equal(before,m.encode(s))
 assert(s.characters.every(c=>m.heroes.some(h=>h.name===c)))
}
for(const [h,required] of [[1,150],[2,300]]){
 for(const capped of [false,true]){
  const s=ready()
  draw(s,'crew',tierSamples[h],capped?10:1)
  s.run.best=s.run.cleared=required-1;s.run.xp=1440000
  s.up=Array(10).fill(2450);s.crew[0].lv=20;s.armory.levels[0]=24;s.smith.levels.fill(20)
  for(let k=0;k<8;k++){const g=m.give(s,k*6,5);s.load[k]=g.uid}
  const before=s.core
  let note=''
  for(let i=0;i<30*60&&s.run.best<required;i++)note=m.advance(s,1/60)
  assert.equal(s.run.best,required)
  assert(note.includes(m.heroes[h].name+(capped?' 레드다이아 +100':' ★2 승성')),note)
  assert.equal(s.characters.filter(n=>n===m.heroes[h].name).length,1)
  assert.equal(s.crew[h].star,capped?7:2)
  assert.equal(s.core,before+1+(capped?crew.refund:0))
  const copy=reload(s)
  assert.equal(m.rating(copy),m.rating(s))
  assert.equal(copy.crew[h].star,s.crew[h].star)
  assert.equal(copy.core,s.core)
  copy.run.cleared=required-1
  for(let i=0;i<30*60&&copy.run.cleared<required;i++)m.advance(copy,1/60)
  assert.equal(copy.run.cleared,required)
  assert.equal(copy.core,s.core);assert.equal(copy.crew[h].star,s.crew[h].star)
 }
}
console.log('PASS · atomic draws and rollback, both recruitment routes, first clear, replay, caps and refunds')
{
 const s=ready()
 for(const [i,v] of m.moveCatalog.entries()){
  const r=draw(s,'skill',(i+.5)/18,10)
  assert.deepEqual(r.items.map(p=>p.level),[1,2,3,4,5,6,7,8,9,10])
  assert.equal(m.moveMultiplier(s,v.hero,v.slot),i===0?1.7:1)
  if(i!==17)assert.equal(draw(s,'skill',(i+.5)/18).items[0].refund,skill.refund)
 }
 const original=s.core
 assert(!draw(s,'skill',0));assert.equal(s.core,original)
 assert.equal(reload(s).draws.history.skill.length,20)
 assert.deepEqual(s.known,[]);assert(!s.tree.some(Boolean))
 s.crew[1].lv=20;s.run.best=60
 assert.equal(m.moveMultiplier(s,1,2),1)
 draw(s,'crew',.7)
 assert.equal(m.moveMultiplier(s,1,2),1.7)
 assert.equal(m.moveMultiplier(s,1,5),1)
 s.run.best=180;assert.equal(m.moveMultiplier(reload(s),1,5),1.7)
}
function cast(h,slot,upgraded,manual=false){
 const s=ready()
 if(h)draw(s,'crew',tierSamples[h])
 s.run.best=180;s.run.pilot=h;s.crew[h].lv=20
 const peak=m.rating(s),power=m.pilotRating(s)
 if(upgraded){
  draw(s,'skill',(m.skillId(h,slot)+.5)/18,10)
  assert(m.pilotRating(s)>power)
  assert.equal(m.rating(s),peak)
 }
 const f=m.encounter(s),g=manual?new m.Game(s.up,()=>{},h,0,s):f.g
 const target=new m.Bot(0,0)
 target.x=g.x+18;target.y=g.y;target.hp=target.max=1e7;g.enemies=[target]
 const hits=[]
 g.circuit.hit=(_enemy,n)=>hits.push(n)
 g.t=10
 if(slot===0){
  g.cd.fill(100);g.signature.armed=true
  g.signature.update(g,1/60,target,true,0,()=>1)
  for(let i=0;i<50;i++){g.t+=1/60;g.signature.advance(g,1/60)}
 }else{
  f.auto.last.fill(100);f.auto.last[slot]=-Infinity
  f.auto.update(target)
  assert.equal(f.auto.latest.slot,slot)
  for(let i=0;i<50;i++){g.t+=1/60;f.auto.update()}
 }
 assert(hits.length>0,h+'/'+slot+' did not hit')
 return hits.reduce((a,b)=>a+b)
}
for(let hero=0;hero<3;hero++){
 for(let slot=0;slot<6;slot++)close(cast(hero,slot,true)/cast(hero,slot,false),1.70)
 close(cast(hero,0,true,true),cast(hero,0,false,true))
}
console.log('PASS · actual damage for all 18 lobby skills, stage/owner gates, manual signatures and base power unchanged')
for(const [r,rank] of [[0,2],[.749999,2],[.75,3],[.9699,3],[.97,4],[1-Number.EPSILON,4]]){
 const s=ready();s.smith.levels.fill(3)
 const item=draw(s,'gear',r).items[0]
 assert.equal(item.level,rank)
 const g=s.bag[0]
 assert.deepEqual(g,{id:item.id,rank,lv:3,uid:item.uid,lock:false,fresh:true})
 assert.deepEqual(s.seen,[item.id]);assert(!s.load.some(Boolean))
 assert.deepEqual(reload(s).bag,s.bag)
}
{
 const s=ready()
 assert.equal(m.equipmentOdds(s).length,10)
 const start=m.equipmentOdds(s)
 for(let i=0;i<21;i++)draw(s,'gear',.123,10)
 assert.equal(s.bag.length,210)
 assert(s.bag.every(x=>start.some(g=>g.id===x.id)))
 assert.equal(new Set(s.bag.map(g=>g.uid)).size,210)
 assert.deepEqual(reload(s).bag,s.bag)
 assert.equal(reload(s).draws.history.gear.length,20)
 s.run.best=300
 assert.equal(m.equipmentOdds(s).length,m.gear.length)
 for(const stage of m.gates.gear){
  s.run.best=stage
  const options=m.equipmentOdds(s),counts=new Map()
  close(options.reduce((n,x)=>n+x.share,0),1)
  const total=8*m.itemPool(s)*120
  for(let i=0;i<total;i++){
   const id=m.gearFromRoll(s,(i+.5)/total)
   counts.set(id,(counts.get(id)||0)+1)
  }
  for(const item of options)close(counts.get(item.id)/total,item.share)
 }
 const bad=ready();bad.next=Number.MAX_SAFE_INTEGER-1
 assert(!draw(bad,'gear',0,10));assert.equal(bad.bag.length,0)
}
console.log('PASS · all grade boundaries, public equipment odds at each pool expansion, unique IDs, packed inventory and reload')
