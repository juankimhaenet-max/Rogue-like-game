// Reproducible gameplay samples. Fixed movement and input are not human win rates.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal','domain/crewAccess','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/interrupted','application/claimGoals','infrastructure/profileCodec','domain/sortieBoss','domain/relics','application/betaShop','domain/weekly','domain/gearCatalog','domain/bossSkills','presentation/nextStep','domain/lootReport','domain/pilotGrowth','domain/clearTimes'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports


{
 const s=m.initial(),g=new m.Game(s.up,()=>{},0,0,s)
 Object.assign(g,{kills:718,gold:32,elite:1,bossKills:1,t:125.25,relayCount:1})
 g.mythicDrops.push({id:4});assert(m.checkpoint(s,g));assert(m.rememberRun(s,g))
 const raw=m.encode(s),b=m.migrate(raw),before=JSON.parse(raw).interrupted
 const normal=m.settleSortie(s,g),back=m.recoverRun(b)
 assert.deepEqual(normal.gains,back.gains)
 assert.deepEqual(b.bag,s.bag)
 assert.equal(b.bag.filter(g=>g.rank===m.mythicRank).length,1)
 assert.equal(b.wins,0)
 assert.equal(b.runs,1)
 assert(!b.interrupted)
 b.interrupted=before
 assert.equal(m.recoverRun(b),undefined)
 assert.equal(m.settleSortie(b,g),undefined)
 assert(!m.rememberRun(b,g))
 for(const data of [{hero:5},{index:20},{t:2e6},{boss:-1},{gold:1e9},{presented:[-1]},{learned:[null]}]){
  const q=m.migrate(raw)
  Object.assign(q.interrupted,data)
  assert(!m.recoverRun(q))
  assert.equal(q.runs,0)
 }
 console.log('P1.01 Recovery matches settlement including secured drops, once only')
}

{
 for(const [kills,wasPaid,can] of [[3499,false,false],[3500,false,true],[4320,false,true],[5000,true,false]]){
  const s=m.migrate(JSON.stringify({goals:{record:kills},ach:wasPaid?[1]:[]}))
  const bounty=()=>m.goals(s).find(v=>v.id===1)
  assert.equal(bounty().ready,can)
  m.claimGoals(s,[1])
  const count=s.bag.length
  assert.equal(count>0,can)
  m.claimGoals(s,[1])
  assert.equal(s.bag.length,count)
 }
 console.log('P1.02 Existing records 3499, 3500, 4320 and 5000, no second reward')
}

{
 const q=m.initial();q.smith.levels[2]=3
 for(let i=0;i<51000;i++){
  const g=m.give(q,i%72,4);g.fresh=i%7!==4;g.lock=i%19===2
 }
 q.load[0]=1;q.presets[1]=q.load.slice();q.bag.splice(95,30);q.bag.reverse()
 const raw=m.encode(q),old=m.migrate(JSON.stringify({...q,packed:true,bag:q.bag.map(p=>[p.uid,p.id,p.rank,p.lv,+p.lock+2*(+p.fresh)])}))
 const restored=m.migrate(raw)
 assert.deepEqual(restored.bag,q.bag)
 assert.deepEqual(restored.bag,old.bag)
 assert.deepEqual(restored.load,q.load)
 assert.deepEqual(restored.presets,q.presets)
 assert(m.byteSize(raw)<m.cloudLimit)
 assert(m.capacityHint(m.cloudLimit).includes('저장'))
 const bad=JSON.parse(raw)
 bad.bag.stream=bad.bag.stream.slice(0,-4)
 assert.throws(()=>m.migrate(JSON.stringify(bad)))
 console.log('P1.04',q.bag.length,'gear at',m.byteSize(raw),'bytes, sparse reversed IDs, presets and legacy flags')
}

{
 function timed(t,won=true){
  const s=m.initial(),g=new m.Game(s.up,()=>{},0,0,s)
  s.seconds=36000;s.boxSeconds=500
  Object.assign(g,{sortieId:'1-sample',t,won,elite:5,bossKills:5,kills:2300})
  const {gains}=m.settleSortie(s,g)
  assert.equal(s.best,t);assert.equal(s.seconds,36000+t)
  assert.equal(m.migrate(m.encode(s)).boxSeconds,won?920:800)
  return gains
 }
 const fast=timed(301),late=timed(419),timeout=timed(420,false)
 assert.deepEqual(fast,late);assert(fast.items>timeout.items)
 assert.equal(m.migrate('{"seconds":897}').boxSeconds,897)
 console.log('Victory boxes 301s, 419s and timeout:',fast.items,late.items,timeout.items)
}



{
 const battle=(enhance,train)=>{
  seed=12
  const s=m.initial(),piece=m.give(s,0)
  s.load[0]=piece.uid;s.run.cleared=s.run.best=14;s.run.xp=1300
  s.gold=100;s.alloy=10;s.smith.scrolls[0]=1
  const f=m.encounter(s)
  if(enhance)assert(m.upgrade(s,piece,1))
  if(train)s.up[0]++
  m.refreshEquipment(s)
  for(let j=0;j<1860&&!f.retry&&s.run.best===14;j++)m.simulate(s,1/60)
  assert.equal(s.run.best,15)
  return +f.g.t.toFixed(2)
 }
 const a=battle(false,false),b=battle(true,false),c=battle(false,true)
 assert(b<a&&c<a);console.log('Lobby 1-15, no upgrade, one gear level, attack training',a,b,c)
}
{
 const s=m.initial();s.run.cleared=s.run.best=14
 for(let j=0;j<3000&&m.encounter(s).failures<3;j++)m.simulate(s,.1)
 const f=m.encounter(s)
 assert.equal(f.failures,3);assert(f.lowestHp>0&&f.lowestHp<100)
 const advice=m.nextStep(s,m.goals(s),f)
 assert.match(advice.title,/3패 · 최저/);assert.equal(advice.action,'power')
 s.gold=100;f.lowestHp=5
 assert.equal(m.nextStep(s,m.goals(s),f).action,'train')
 m.give(s,0)
 assert.equal(m.nextStep(s,m.goals(s),f).action,'gear')
 s.run.cleared=9;assert.equal(m.encounter(s).failures,0)
}
{
 const s=m.initial(),more=()=>m.goals(s).filter(t=>t.ready&&t.id>=100)
 for(const [best,count] of [[300,0],[301,1],[449,1],[450,2],[600,3],[1200,9],[1499,11],[1500,12]]){
  s.run.best=best;assert.equal(more().length,count)
 }
 const ids=more().map(t=>t.id)
 m.claimGoals(s,ids)
 s.run.cycles++;s.run.cleared=0
 const r=m.migrate(m.encode(s)),before=r.gold
 m.claimGoals(r,ids);assert.equal(r.gold,before);assert(m.goals(r).filter(t=>t.id>=100).every(t=>t.paid))
 console.log('Third setback coaching, 12 difficulty milestones and no repeat after rebirth')
}

{
 const s=m.initial()
 for(const row of m.regular)for(const id of row)m.give(s,id,4).lv=19
 const pick=aim=>m.equipPlan(s,0,aim).best
 const basic=pick('power'),boss=pick('boss'),defense=pick('survival')
 assert(boss.boss>basic.boss&&defense.survival>basic.survival)
 assert.equal(s.load.filter(Boolean).length,0)
 for(const [aim,p] of [['boss',boss],['survival',defense]]){
  s.load=p.load.slice()
  assert.equal(pick(aim)[aim],p[aim])
 }
 console.log('Power, boss damage and survival',basic.set,boss.set,defense.set)
}

{
 const s=m.initial(),now=Date.UTC(2026,11,30)
 s.run.last=now-3600000;s.run.cleared=s.run.best=5
 const msg=m.resume(s,now)
 assert.match(msg,/42분 적용.*구역 유지.*골드 \+504.*다이아 \+42.*레드다이아 \+2.*EXP \+4200.*장비 14개/)
 assert.deepEqual([s.gold,s.alloy,s.core,s.bag.length,s.run.cleared],[504,42,2,14,5])
 assert.equal(m.resume(s,now),'')
 const more=m.resume(s,now+86400000)
 assert.match(more,/504분 적용/)
 console.log('Away receipt and cap verified')
}

{
 for(const lv of [1,3])for(const best of [0,5]){
  const s=m.initial()
  s.crew[0].lv=lv;s.run.best=best
  const on=lv>=3&&best>=5
  assert.equal(m.autoOpen(s,0,1,3),on)
  assert.equal(m.unlockedCount(s),on?2:1)
 }
 const s=m.initial()
 m.redeem(s,'starter');const original=s.beta.pace.beforeTrial
 assert(!original.trial)
 s.run.best=5;m.redeem(s,'supplies');m.redeem(s,'collect')
 assert(s.beta.pace.firstPass.pass)
 assert.deepEqual(m.migrate(m.encode(s)).beta.pace.beforeTrial,original)
 console.log('Four unlock states and personal beta progress saved')
}
{
 const s=m.initial(),row=m.regular[0]
 for(let i=0;i<row.length-1;i++)m.give(s,row[i],1)
 const known=new Set(s.seen),p=m.give(s,row.at(-1),3)
 const report=m.lootReport(s,0,[p],known)
 assert.deepEqual(report.discovered,[p.id])
 assert.deepEqual(report.outfits,[0]);assert.equal(report.better.length,1)
 const existing=new Set(s.seen)
 const next=m.give(s,p.id)
 const repeat=m.lootReport(s,0,[next],existing)
 assert.equal(repeat.discovered.length,0)
 assert.equal(repeat.outfits.length,0)
}
{
 const s=m.initial()
 s.smith.levels[0]=8;const g=m.give(s,0,3);s.load[0]=g.uid
 const run=(t,won=true,test=false)=>{
  const game=new m.Game(s.up,()=>{},0,0,s)
  Object.assign(game,{t,won,test})
  return m.settleSortie(s,game)
 }
 assert.equal(run(381).bestTime.ms,81000)
 assert.equal(run(413).bestTime,undefined)
 assert.equal(run(325,false).bestTime,undefined);assert.equal(run(420,false).bestTime,undefined)
 assert.equal(run(330,true,true).bestTime,undefined)
 assert.equal(run(353.5).bestTime.average,1)
 s.run.difficulty=1;s.run.best=300
 assert.equal(run(405).bestTime.ms,105000)
 assert.deepEqual(m.migrate(m.encode(s)).times,{0:{ms:53500,average:1,hero:0},10:{ms:105000,average:1,hero:0}})
 assert.equal(Object.keys(m.restoreTimes({0:{ms:-100,average:1,hero:0}})).length,0)
 console.log('New loot, first full set and fastest wins by difficulty, failed/test excluded')
}



// Simulate a price paid before a later tuning change. Refund the receipt,
 // including any post-change purchase, exactly once.
{
 const s=m.initial(),g=m.give(s,0)
 s.gold=100;s.alloy=30;s.smith.scrolls[0]=30
 assert(m.upgrade(s,g,1))
 s.smith.paid[0]={gold:12,alloy:3,scrolls:4}
 const t=m.migrate(m.encode(s))
 assert(m.upgrade(t,t.bag[0],2));assert(m.upgrade(t,t.bag[0],0))
 assert.deepEqual([t.gold,t.alloy,t.smith.scrolls[0]],[102,31,33])
 assert.deepEqual(t.smith.paid[0],{gold:0,alloy:0,scrolls:0})
}
// Every wearable upgrade uses three exact resources, never red or weapon parts.
const costs=JSON.parse((await import('node:fs')).readFileSync('src/data/forge.json','utf8'))
assert.equal(costs.levelCosts.length,45)
for(let rank=0;rank<m.grades.length;rank++){
 const s=m.initial(),g=m.give(s,0,rank),cap=m.balance.gearCaps[rank]
 s.gold=100000;s.alloy=100000;s.armory.parts=92;s.core=0;s.smith.scrolls[0]=9999
 const other=m.give(s,1),unrelated=m.give(s,6)
 for(let t=1;t<=cap;t++){
  const c=m.upgradeCost(g,t),{gold,blue,scrolls}=costs.levelCosts[t-1]
  assert.deepEqual(c,{gold,alloy:blue,scrolls})
  assert(gold>0&&blue>0&&scrolls>0)
  const before=[s.gold,s.alloy,s.smith.scrolls[0]]
  assert(m.upgrade(s,g,t));assert.equal(s.core,0)
  assert.equal(other.lv,t);assert.equal(unrelated.lv,0)
  assert.deepEqual([s.gold,s.alloy,s.smith.scrolls[0]],[before[0]-gold,before[1]-blue,before[2]-scrolls])
 }
 for(const n of [NaN,Infinity,cap+1,-1,1.5,cap,cap-1])assert(!m.upgrade(s,g,n))
 assert(m.upgrade(s,g,0))
 assert.deepEqual([s.gold,s.alloy,s.core,s.armory.parts,s.smith.scrolls[0]],[100000,100000,0,92,9999])
 s.core=5000;s.smith.scrolls[1]=999
 for(const [gold,blue,scroll] of [[9,2,1],[10,1,1],[10,2,0]]){
  s.gold=gold;s.alloy=blue;s.smith.scrolls[0]=scroll
  const before=JSON.stringify(s)
  assert(!m.upgrade(s,g,1));assert.equal(JSON.stringify(s),before)
 }
}
for(let rank=0;rank<m.maxRank;rank++){
 const s=m.initial()
 assert.equal(m.rules.fusion[rank],2)
 s.smith.levels[0]=5
 const g=m.give(s,0,rank),material=m.give(s,1,rank)
 s.load[0]=g.uid;s.presets[0]=[g.uid]
 const no=[m.give(s,7,rank),m.give(s,0,rank+1),m.give(s,1,rank),m.give(s,2,rank)]
 no[2].lock=true;s.presets[1]=[no[3].uid]
 const rejected=list=>{const before=JSON.stringify(s);assert(!m.consume(s,list));assert.equal(JSON.stringify(s),before)}
 for(const x of [g,...no,{...material}])rejected([g,x])
 rejected([g]);rejected([g,material,no[1]]);rejected([material,g])
 const choose=[g,material]
 assert.deepEqual(m.fusionQuote(s,choose),{rank:rank+1,lv:5})
 assert(m.consume(s,choose))
 assert.deepEqual([s.gold,s.alloy,s.core,s.armory.parts],[0,0,0,0])
 assert.deepEqual(s.bag,[g,...no]);assert.equal(s.load[0],g.uid);assert.equal(s.presets[0][0],g.uid)
 assert.equal(g.id,0);assert.equal(g.rank,rank+1);assert.equal(g.lv,5)
 rejected(choose)
 const copy=m.migrate(m.encode(s))
 assert.deepEqual(copy.bag,s.bag);assert.equal(copy.weekly.unlocked,rank===m.maxRank-1)
 assert.equal(m.scrollYield(rank+1),2*m.scrollYield(rank))
 assert.equal(m.salvageGold(rank+1),2*m.salvageGold(rank))
}
{
 const s=m.initial()
 s.smith.levels[0]=4
 for(let i=0;i<36;i++)m.give(s,0)
 const a=m.give(s,0),b=m.give(s,0),c=m.give(s,0),d=m.give(s,0)
 a.lock=true;s.presets[0]=[b.uid];s.load[0]=c.uid;d.lock=true
 for(let i=0;i<4;i++)m.give(s,48)
 const approved=m.rapidPlan(s)
 assert.equal(approved.total,31);assert.deepEqual(approved.results,[{id:0,rank:2,count:1},{id:0,rank:3,count:4}])
 s.bag[0].lock=true
 const before=JSON.stringify(s)
 assert.equal(m.bulk(s,approved),0);assert.equal(JSON.stringify(s),before)
 s.bag[0].lock=false;assert.equal(m.bulk(s,approved),31)
 assert.equal(m.bulk(s,approved),0);assert.equal(s.bag.length,13)
 assert([a,b,c,d].every(x=>s.bag.includes(x)))
 assert.equal(s.bag.at(-1).rank,3);assert.equal(s.bag.at(-1).id,0);assert.equal(s.bag.at(-1).lv,4)
}
{
 for(const packed of [false,true]){
  const s=m.initial()
  s.version=4;delete s.smith
  s.bag=Array.from({length:packed?403:3},(_,i)=>({uid:i+1,id:i%3,rank:4,lv:[2,5,3][i]||0,lock:false,fresh:false}))
  s.next=s.bag.length+1;s.load[0]=1;s.presets[1]=[3];s.gold=2;s.alloy=4
  const t=m.migrate(m.encode(s))
  assert.deepEqual([t.version,t.gold,t.alloy,t.smith.levels[0]],[5,92,13,5])
  assert(t.bag.every(x=>x.lv===5))
  assert.deepEqual(t.smith.credit,{gold:90,blue:9})
  assert.deepEqual(m.migrate(m.encode(t)),t)
  const [a,b]=t.bag
  assert(m.dismantle(t,[b]))
  assert.deepEqual([t.smith.scrolls[0],t.gold,t.alloy],[32,172,13])
  t.gold+=100;t.alloy+=100
  assert(m.upgrade(t,a,6));assert.equal(m.give(t,1).lv,6)
  assert(m.upgrade(t,a,0));assert.deepEqual([t.smith.scrolls[0],t.gold,t.alloy],[32,422,128])
  assert(!m.upgrade(t,a,0));assert.deepEqual(m.migrate(m.encode(t)),t)
 }
 for(const bad of [null,{}, {...m.initial().smith,scrolls:[-1]}, {...m.initial().smith,levels:Array(8).fill(46)}])
  assert.throws(()=>m.migrate(JSON.stringify({version:5,smith:bad})))
}
{
 const s=m.initial()
 for(const k of [0,1,6,7,12,18])m.give(s,k)
 assert.equal(m.rapidPlan(s).total,0)
 const plan=m.rapidPlan(s,true)
 assert.equal(plan.total,2);assert.equal(m.bulk(s,plan),2)
 assert.deepEqual(s.bag.map(x=>m.gear[x.id].slot).sort(),[0,1,2,3])
 const g=s.bag.find(x=>x.rank===1&&m.gear[x.id].slot===0)
 assert(m.consume(s,[g,m.give(s,48,1)]))
 assert.equal(g.rank,2)
}
console.log('All slot caps, 8 two-item fusion tiers, exact currencies, stale batches, transfers, v4 & packed migration passed')
