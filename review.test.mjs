// Reproducible gameplay samples. Fixed movement and input are not human win rates.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal','domain/crewAccess','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/interrupted','application/claimGoals','infrastructure/profileCodec','domain/sortieBoss','domain/relics','application/betaShop','domain/weekly','domain/gearCatalog','domain/bossSkills','presentation/nextStep','domain/lootReport','domain/pilotGrowth','domain/clearTimes','application/smithing'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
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
 for(const [kills,wasPaid,can] of [[2999,false,false],[3000,false,true],[3499,false,true],[3500,false,true],[4320,false,true],[5000,true,false]]){
  const s=m.migrate(JSON.stringify({goals:{record:kills},ach:wasPaid?[1]:[]}))
  const bounty=()=>m.goals(s).find(v=>v.id===1)
  assert.equal(bounty().ready,can)
  m.claimGoals(s,[1])
  const count=s.bag.length
  assert.equal(count>0,can)
  m.claimGoals(s,[1])
  assert.equal(s.bag.length,count)
 }
 console.log('P1.02 New threshold 3000 and prior records 3499, 3500, 4320 and 5000, no second reward')
}

{
 const q=m.initial();q.smith.levels[2]=3
 for(let i=0;i<51000;i++){
  const g=m.give(q,i%72,4);g.fresh=i%7!==4;g.lock=i%19===2
 }
 q.load[0]=1;q.presets=[[],[3],[]];q.bag.splice(95,30);q.bag.reverse()
 const raw=m.encode(q),old=m.migrate(JSON.stringify({...q,packed:true,bag:q.bag.map(p=>[p.uid,p.id,p.rank,p.lv,+p.lock+2*(+p.fresh)])}))
 const restored=m.migrate(raw)
 assert.deepEqual(restored.bag,q.bag)
 assert.deepEqual(restored.bag,old.bag)
 assert.deepEqual(restored.load,q.load)
 assert(!('presets' in restored))
 assert(m.byteSize(raw)<m.cloudLimit)
 assert(m.capacityHint(m.cloudLimit).includes('저장'))
 const bad=JSON.parse(raw)
 bad.bag.stream=bad.bag.stream.slice(0,-4)
 assert.throws(()=>m.migrate(JSON.stringify(bad)))
 console.log('P1.04',q.bag.length,'gear at',m.byteSize(raw),'bytes, sparse reversed IDs, legacy outfits and flags')
}

{
 function timed(t,won=true){
  const s=m.initial(),g=new m.Game(s.up,()=>{},0,0,s)
  s.seconds=36000;s.boxSeconds=500
  Object.assign(g,{sortieId:'1-sample',t,won,elite:5,bossKills:5,kills:2300})
  const {gains}=m.settleSortie(s,g)
  assert.equal(s.best,t);assert.equal(s.seconds,36000+t)
  assert.equal(m.migrate(m.encode(s)).boxSeconds,won?1040:800)
  return gains
 }
 const fast=timed(301),late=timed(479),timeout=timed(480,false)
 assert.deepEqual(fast,late);assert(fast.items>timeout.items)
 assert.equal(m.migrate('{"seconds":897}').boxSeconds,897)
 console.log('Victory boxes 301s, 479s and timeout:',fast.items,late.items,timeout.items)
}



{
 const battle=(enhance,train)=>{
  seed=12
  const s=m.initial(),piece=m.give(s,0)
  s.load[0]=piece.uid;s.run.cleared=s.run.best=14;s.run.xp=10000
  s.gold=100;s.alloy=10;s.smith.scrolls[0]=1
  const f=m.encounter(s)
  if(enhance)assert(m.upgrade(s,piece,1))
  if(train)s.up[0]+=10
  m.refreshEquipment(s)
  for(let j=0;j<1860&&!f.retry&&s.run.best===14;j++)m.simulate(s,1/60)
  assert.equal(s.run.best,15)
  return +f.g.t.toFixed(2)
 }
 const a=battle(false,false),b=battle(true,false),c=battle(false,true)
 assert(b<a&&c<a);console.log('Lobby 1-15, no upgrade, one gear level, ten attack steps',a,b,c)
}
{
 const s=m.initial();s.run.cleared=s.run.best=14
 for(let j=0;j<3000&&m.encounter(s).failures<3;j++)m.simulate(s,.1)
 const f=m.encounter(s)
 assert.equal(f.failures,3);assert(f.lowestHp>0&&f.lowestHp<100)
 const advice=m.nextStep(s,f)
 assert.match(advice.title,/3패 · 최저/);assert.equal(advice.action,'power')
 s.gold=100;f.lowestHp=5
 assert.equal(m.nextStep(s,f).action,'train')
 m.give(s,0)
 assert.equal(m.nextStep(s,f).action,'gear')
 s.run.cleared=9;assert.equal(m.encounter(s).failures,0)
}
{
 const s=m.initial(),more=()=>m.goals(s).filter(t=>t.ready&&t.id>=100&&t.id<200)
 for(const [best,count] of [[300,0],[301,1],[449,1],[450,2],[600,3],[1200,9],[1499,11],[1500,12]]){
  s.run.best=best;assert.equal(more().length,count)
 }
 const ids=more().map(t=>t.id)
 m.claimGoals(s,ids)
 s.run.cycles++;s.run.cleared=0
 const r=m.migrate(m.encode(s)),before=r.gold
 m.claimGoals(r,ids);assert.equal(r.gold,before);assert(m.goals(r).filter(t=>t.id>=100&&t.id<200).every(t=>t.paid))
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
 assert.match(msg,/42분 적용.*구역 유지.*골드 \+554.*다이아 \+42.*레드다이아 \+2.*EXP \+4200.*장비 14개/)
 assert.deepEqual([s.gold,s.alloy,s.core,s.bag.length,s.run.cleared],[554,42,2,14,5])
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
  game.seek(30);game.wave()
  Object.assign(game,{t,won,test})
  return m.settleSortie(s,game)
 }
 assert.equal(run(381).bestTime.ms,81000)
 assert.equal(run(413).bestTime,undefined)
 assert.equal(run(325,false).bestTime,undefined);assert.equal(run(540,false).bestTime,undefined)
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
const {slotCostFactor:factors,fusionGold}=JSON.parse((await import('node:fs')).readFileSync('src/data/economy.json','utf8')).gear
assert.equal(costs.levelCosts.length,45)
for(let rank=0;rank<m.grades.length;rank++){
 const s=m.initial(),g=m.give(s,0,rank),cap=m.balance.gearCaps[rank]
 s.gold=10000000;s.alloy=100000;s.armory.parts=92;s.core=0;s.smith.scrolls[0]=9999
 const other=m.give(s,1),unrelated=m.give(s,6)
 for(let t=1;t<=cap;t++){
  const c=m.upgradeCost(g,t),{gold:base,blue,scrolls}=costs.levelCosts[t-1]
  const gold=Math.round(base*factors[m.balance.gearCaps.findIndex(level=>t<=level)])
  assert.deepEqual(c,{gold,alloy:blue,scrolls})
  assert(gold>0&&blue>0&&scrolls>0)
  const before=[s.gold,s.alloy,s.smith.scrolls[0]]
  assert(m.upgrade(s,g,t));assert.equal(s.core,0)
  assert.equal(other.lv,t);assert.equal(unrelated.lv,0)
  assert.deepEqual([s.gold,s.alloy,s.smith.scrolls[0]],[before[0]-gold,before[1]-blue,before[2]-scrolls])
 }
 for(const n of [NaN,Infinity,cap+1,-1,1.5,cap,cap-1])assert(!m.upgrade(s,g,n))
 assert(m.upgrade(s,g,0))
 assert.deepEqual([s.gold,s.alloy,s.core,s.armory.parts,s.smith.scrolls[0]],[10000000,100000,0,92,9999])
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
 s.load[0]=g.uid
 const no=[m.give(s,7,rank),m.give(s,0,rank+1),m.give(s,1,rank),m.give(s,2,rank)]
 no[2].lock=true;no[3].lock=true
 const rejected=list=>{const before=JSON.stringify(s);assert(!m.consume(s,list));assert.equal(JSON.stringify(s),before)}
 for(const x of [g,...no,{...material}])rejected([g,x])
 rejected([g]);rejected([g,material,no[1]]);rejected([material,g])
 const choose=[g,material]
 assert.deepEqual(m.fusionQuote(s,choose),{rank:rank+1,lv:5})
 if(fusionGold[rank]){s.gold=fusionGold[rank]-1;rejected(choose)}
 s.gold=fusionGold[rank]
 assert(m.consume(s,choose))
 assert.deepEqual([s.gold,s.alloy,s.core,s.armory.parts],[0,0,0,0])
 assert.deepEqual(s.bag,[g,...no]);assert.equal(s.load[0],g.uid)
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
 const base=m.give(s,0)
 s.load[0]=base.uid
 const lock=m.give(s,0,6),preset=m.give(s,1),unrelated=m.give(s,7)
 lock.lock=true;preset.lock=true
 for(let i=1;i<2**m.maxRank;i++)m.give(s,1)
 for(let r=0;r<m.maxRank;r++){
  const plan=m.planSet(s,0,m.maxRank),pairs=plan.pairs
  const originals=new Map(s.bag.map(g=>[g.uid,g.rank]))
  assert.equal(pairs.length,2**(m.maxRank-1-r))
  assert.equal(new Set(pairs.flatMap(p=>[p.base.uid,p.material.uid])).size,2*pairs.length)
  assert.equal(pairs[0].base,base)
  const totalCost=fusionGold[r]*pairs.length
  if(totalCost){s.gold=totalCost-1;const before=JSON.stringify(s);assert(!m.applySet(s,plan));assert.equal(JSON.stringify(s),before)}
  s.gold=totalCost
  assert(m.applySet(s,plan))
  assert.equal(s.gold,0)
  assert(!m.applySet(s,plan))
  for(const g of s.bag)assert(g.rank-originals.get(g.uid)<=1)
  assert.equal(base.rank,r+1);assert.equal(base.lv,4)
  assert.equal(s.weekly.unlocked,base.rank===m.maxRank)
 }
 assert.equal(m.planSet(s,0,m.maxRank).ready,1)
 assert.deepEqual(s.bag,[base,lock,preset,unrelated])
 assert.equal(lock.rank,6);assert.equal(preset.rank,0)
}
{
 for(const packed of [false,true]){
  const s=m.initial()
  s.version=4;delete s.smith
  s.bag=Array.from({length:packed?403:3},(_,i)=>({uid:i+1,id:i%3,rank:4,lv:[2,5,3][i]||0,lock:false,fresh:false}))
  s.next=s.bag.length+1;s.load[0]=1;s.presets=[[],[3],[]];s.gold=2;s.alloy=4
  const t=m.migrate(m.encode(s))
  assert.deepEqual([t.version,t.gold,t.alloy,t.smith.levels[0]],[7,92,13,5])
  assert(t.bag.every(x=>x.lv===5))
  assert(t.bag[2].lock&&!('presets' in t))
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
 const plan=m.planSet(s,0,1)
 assert.equal(plan.pairs.length,2);assert(m.applySet(s,plan))
 assert.deepEqual(s.bag.map(x=>m.gear[x.id].slot).sort(),[0,1,2,3])
 const g=s.bag.find(x=>x.rank===1&&m.gear[x.id].slot===0)
 assert(m.consume(s,[g,m.give(s,48,1)]))
 assert.equal(g.rank,2)
}
{
 const s=m.initial()
 const target=m.give(s,0,2),other=[m.give(s,7,4),m.give(s,7,4)]
 const low=Array.from({length:4},()=>m.give(s,1))
 const plan=m.planSet(s,0,3)
 assert.equal(plan.pairs.length,2);assert(plan.pairs.every(p=>!p.goal))
 low[0].lock=true
 assert(!m.applySet(s,plan));low[0].lock=false
 const before=JSON.stringify(s)
 assert(!m.applySet(s,{...plan,goals:[1,-1,-1,-1,-1,-1,-1,-1]}))
 assert(!m.applySet(s,{...plan,ranks:plan.ranks.map(()=>2)}))
 assert(!m.applySet(s,{...plan,pairs:[]}))
 assert.equal(m.commitSmithing(s,()=>false,()=>m.applySet(s,plan)&&{message:'batch'}).result,undefined)
 assert.equal(JSON.stringify(s),before)
 assert(low.every(g=>s.bag.includes(g)))
 assert(m.applySet(s,plan));assert.equal(target.rank,2)
 assert(m.applySet(s,m.planSet(s,0,3)));assert.equal(target.rank,2)
 assert(m.applySet(s,m.planSet(s,0,3)));assert.equal(target.rank,3)
 assert.deepEqual(s.bag,[target,...other]);assert.equal(m.planSet(s,0,3).pairs.length,0)
 s.fusionSet=0;s.fusionRank=3;s.autoFuse=true
 const restored=m.migrate(m.encode(s))
 assert.deepEqual([restored.fusionSet,restored.fusionRank,restored.autoFuse],[0,3,undefined])
}
{
 const s=m.initial()
 const left=m.give(s,48),right=m.give(s,7,2)
 m.give(s,0);m.give(s,6,2);m.give(s,6,3)
 // Missing model 12 must not consume the two eligible-looking alternatives.
 const shelf=[m.give(s,13),m.give(s,14)]
 const goals=s.fusionGoals=[48,7,12,-1,-1,-1,-1,-1]
 const ranks=s.fusionRanks=[1,4,2,8,8,8,8,8]
 const clone=m.migrate(m.encode(s))
 assert.deepEqual(clone.fusionGoals,goals);assert.deepEqual(clone.fusionRanks,ranks)
 assert(!m.validGoals([7,48,12,-1,-1,-1,-1,-1]))
 assert(!m.validTargetRanks([1,4,2,8,8,8,8,9]))
 const run=opts=>m.planSet(s,goals,8,{ranks,...opts})
 const full=run()
 assert.deepEqual([full.total,full.ready,full.pairs.length],[3,0,2])
 const omit=m.pairIds(full.pairs.filter(p=>p.base===left))
 const reduced=run({omit})
 assert.equal(reduced.pairs.length,1)
 assert(!m.applySet(s,reduced))
 assert(m.applySet(s,reduced,{omit}))
 assert.deepEqual([left.rank,right.rank,left.fresh,right.fresh],[0,3,true,false])
 assert.equal(run({kept:omit}).pairs.length,1)
 s.gold=fusionGold[3]
 assert(m.applySet(s,run()))
 assert.equal(s.gold,0)
 assert.deepEqual([left.rank,right.rank,run().ready,run().pairs.length],[1,4,2,0])
 assert(shelf.every(g=>s.bag.includes(g)))
 const last=m.give(s,12)
 assert.equal(run().pairs[0].base,last)
}
{
 const s=m.initial(),stack=Array.from({length:4},()=>m.give(s,0))
 const before=JSON.stringify(s)
 m.commitSmithing(s,()=>false,()=>m.dismantle(s,stack)&&{message:'split'})
 assert.equal(JSON.stringify(s),before)
 m.commitSmithing(s,()=>false,()=>m.consume(s,stack.slice(0,2))&&{message:'single'})
 assert.equal(JSON.stringify(s),before)
 s.gold=100;s.alloy=30;s.smith.scrolls[0]=10
 const paid=JSON.stringify(s)
 m.commitSmithing(s,()=>false,()=>m.upgrade(s,stack[0],1)&&{message:'upgrade'})
 assert.equal(JSON.stringify(s),paid)
}
console.log('All slot caps, 8 two-item fusion tiers, exact currencies, stale batches, transfers, v4 & packed migration passed')
