import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/powerGrid','domain/powerRoute','domain/campaign','domain/outage','domain/progression','domain/encounter','application/expedition','application/sortie','infrastructure/profileCodec','domain/autoEquip']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
Math.random=rng
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const {Game,Bot,initial}=m,dt=1/60
const {mythicRoll,gearDrop,rating,awardMythic,checkpoint,settleSortie,give,consume,materials,encode,migrate}=m
const zero=()=>0
const mythics=s=>s.bag.filter(g=>g.rank===5)
for(const id of [-1,11,1.5,NaN])assert.equal(mythicRoll(25000,id,zero),undefined)
for(let id=0;id<=10;id++){
 const rate=id>=9?.03:.000001
 assert.equal(mythicRoll(9799,id,()=>assert.fail('ineligible roll')),undefined)
 assert.equal(mythicRoll(9800,id,zero),0)
 assert.notEqual(mythicRoll(9800,id,()=>rate-1e-12),undefined)
 assert.equal(mythicRoll(9800,id,()=>rate),undefined)
 assert.equal(mythicRoll(1e9,id,()=>rate+.00001),undefined)
}
// Deterministic equal-width sampling verifies both denominators, without Monte Carlo noise.
for(const [id,expect] of [[0,1],[8,1],[9,30000],[10,30000]]){
 let hits=0
 for(let i=0;i<1000000;i++)if(mythicRoll(9800,id,()=>(i+.5)/1000000)!==undefined)hits++
 assert.equal(hits,expect)
}
console.log('4,000,000 equally spaced rolls · normal/elite 1 each · boss/final 30,000 each')
const s=initial()
s.run.peak=9799;s.run.cycles=250
assert(m.output(s.run,rating(s))>9800)
assert.equal(mythicRoll(s.run.peak,10,zero),undefined)
s.run.peak=9800
assert(rating(s)<9800)
assert.equal(mythicRoll(s.run.peak,10,zero),0)
assert.equal(m.tier(9800),4)
Math.random=zero
for(const peak of [6200,9799,9800,1e8]){
 s.run.peak=peak
 gearDrop(s,true);gearDrop(s,false)
 m.loot(s,15,0,true);m.loot(s,15)
 m.accrue(s,43200)
 m.settleRewards(s,320,12,5,true,0,3000)
 assert(s.bag.every(g=>g.rank<=4))
}
// Drive both removal loops. A monster disappearing without a kill never grants a roll.
for(const peak of [9799,9800])for(const id of [0,8,9,10]){
 for(const roll of [0,.000001,.029999,.03]){
  const a=initial();a.run.peak=peak
  const g=new Game(a.up,()=>{},0,0,a)
  g.idle=true
  const e=new Bot(id,1);e.hp=0;e.max=100;e.x=160
  g.enemies.push(e)
  Math.random=()=>roll
  g.tick(dt,0,0)
  const count=Number(peak>=9800&&roll<(id>=9?.03:.000001))
  assert.equal(g.mythicDrops.length,count)
  if(id!==10){
   assert.equal(checkpoint(a,g),!!count)
   assert.equal(checkpoint(a,g),false)
   assert.equal(mythics(migrate(encode(a))).length,count)
  }
  const r=settleSortie(a,g)
  assert.equal(mythics(a).length,count)
  assert.equal(r.gains.items,a.bag.length)
  if(count){assert(r.gains.special[0].includes('신화'));assert.equal(r.gains.gear[0].rank,5);assert(r.gains.gear[0].lock)}
  assert.equal(settleSortie(a,g),undefined)
  assert.equal(checkpoint(a,g),false)
  assert.equal(mythics(a).length,count)
  if(id===8)continue
  const b=initial();b.run.peak=peak;b.run.cleared=b.run.best=id===10?29:id===9?4:0
  const f=m.encounter(b)
  assert.equal(f.g.enemies[0].id,id)
  f.g.enemies[0].hp=0
  const message=m.advance(b,dt)
  assert.equal(mythics(b).length,count)
  if(count){assert.match(message,/신화.*잠금/);assert(b.bag[0].lock)}
  m.advance(b,dt)
  assert.equal(mythics(b).length,count)
 }
}
Math.random=zero
const farm=initial()
farm.run.peak=9800;farm.run.best=80
const trip=new Game(farm.up,()=>{},0,0,farm)
trip.idle=true
trip.enemies=[new Bot(2,0),new Bot(9,0)]
trip.tick(dt,0,0);assert.equal(checkpoint(farm,trip),true)
assert.equal(mythics(farm).length,2)
assert.equal(farm.run.outage,null)
assert.equal(settleSortie(farm,trip).gains.gear.filter(v=>v.rank===5).length,2)
const bench=new Game(farm.up,()=>{},0,0,farm)
bench.target=500;bench.enemies=[new Bot(9,0)]
bench.tick(dt,0,0)
assert.equal(bench.mythicDrops.length,0)
Math.random=rng
console.log('Guest migration, thresholds, rewards, active kills, same-frame settlement, replay, benchmark isolation passed')
assert.equal(m.maxRank,8)
assert.equal(m.grades.length,m.colors.length)
assert.equal(m.grades.length,m.balance.gearCaps.length)
assert.equal(m.rules.fusion.length,m.maxRank)
assert(!("cores" in m.rules))
for(let rank=4;rank<m.maxRank;rank++){
 const b=initial()
 const stock=Array.from({length:m.rules.fusion[rank]},(_,i)=>give(b,i%6,rank))
 const saved=give(b,1,rank);saved.lock=true
 b.core=0
 assert(!consume(b,stock),'insufficient gold must preserve both pieces')
 b.gold=[1800,14800,94000,685000][rank-4]
 assert(!consume(b,stock.slice(1)));assert.equal(b.bag.length,stock.length+1)
 assert(consume(b,stock));assert.equal(b.gold,0);assert.equal(b.core,0)
 assert(b.bag.includes(saved))
 const out=b.bag[0];assert.equal(out,stock[0]);assert.equal(out.rank,rank+1)
 b.gold=b.alloy=500000;b.smith.scrolls[0]=5000
 const cap=m.balance.gearCaps[out.rank]
 for(let lv=out.lv+1;lv<=cap;lv++)assert(m.upgrade(b,out,lv));assert(!m.upgrade(b,out,cap+1))
 if(out.rank>5)assert.equal(m.itemStats(out).ascend,out.rank-5)
 if(out.rank===m.maxRank){assert.deepEqual(materials(b,out),[]);assert.equal(consume(b,[out]),false)}
}
const stock=initial();stock.core=100;stock.gold=1800
const first=give(stock,0,4)
for(let i=1;i<12;i++)give(stock,i%6,4)
const protectedGear=[give(stock,0,4),give(stock,0,4),give(stock,0,4),give(stock,0,4),give(stock,48,4),awardMythic(stock,1)]
protectedGear[0].lock=true;stock.load[0]=protectedGear[1].uid;protectedGear[2].lock=true;protectedGear[3].lock=true
const batch=m.planSet(stock,m.gear[first.id].set,5)
assert.equal(batch.pairs.length,1)
assert.equal(batch.pairs[0].base,protectedGear[1])
batch.pairs[0].material.lock=true
assert(!m.applySet(stock,batch));assert.equal(stock.core,100)
batch.pairs[0].material.lock=false
assert(m.applySet(stock,batch));assert(!m.applySet(stock,batch))
assert.equal(stock.core,100);assert.equal(mythics(stock).length,2)
assert(protectedGear.every(x=>stock.bag.includes(x)))
for(let i=0;i<220;i++)give(stock,i%48,i%9)
const packed=encode(stock)
assert(JSON.parse(packed).packed)
assert.deepEqual(migrate(packed).bag,stock.bag)
const older=initial()
give(older,0,5).lv=30;give(older,0,6).lv=35
older.version=4;delete older.smith
const inherited=migrate(encode(older))
assert.deepEqual(inherited.bag.map(x=>x.lv),[35,35])
assert.deepEqual([inherited.gold,inherited.alloy],[4650,465])
console.log('All grade costs, caps, locked items, batch exclusions, old +35 and large packed saves passed')

// A legitimate endgame loadout, without god mode, debug stats or max-level training.
function grown(h,rank,level){
 const s=initial()
 Object.assign(s.run,{pilot:h,difficulty:4,cleared:299,best:1499,xp:(level-1)**2*100,cycles:2})
 s.armory.levels[h]=30
 // Matched late-game builds. No legendary relic required for this sweep.
 s.vault.forEach((v,i)=>v.copies=[9,10,2,6,2,7,10,6,2,0,0,0][i])
 s.crew[h]={lv:20,star:3,awake:0};s.characters=m.heroes.map(x=>x.name)
 for(let i=0;i<s.load.length;i++){
  const g=give(s,i*6,rank)
  g.lv=s.smith.levels[i]=m.balance.gearCaps[rank];s.load[i]=g.uid
 }
 return s
}
function tryBoss(s){
 const f=new m.Encounter(s)
 for(let i=0;i<=f.timeLimit*60&&!f.retry;i++)if(f.tick(dt))return true
 return false
}
const results=[]
for(const pilot of [0,1,2]){
 // Frontier accounts now arrive around 6,200 training. Keep the old
 // investment level as an additional no-regression point below.
 const test=(rank,cuts,level=0,assisted=false,training=6200)=>{
  let wins=0
  for(let run=0;run<60;run++){
   seed=6501+run
   const a=grown(pilot,rank,level||300+run*5)
   a.up=[12000,12000,8200,6400,9400,6200,5000,7200,6500,5200].map(n=>Math.min(n,training))
   if(cuts)assert(m.recordOutage(a.run,m.targetFor(a.run),cuts,'test'))
   if(assisted)assert(m.recordChapter(a,m.chapterIndex(a),cuts,true))
   if(tryBoss(a))wins++
  }
  return wins
 }
 const transcend=test(6,0),outage=test(6,3),assisted=test(6,3,0,true),immortal=test(7,0),eternal=test(8,0),cut=test(8,3)
 const mature=test(8,0,600,false,7800),undertrained=test(8,0,450,false,40)
 for(const n of [transcend,outage,assisted,immortal,eternal,cut,mature])assert(Number.isInteger(n)&&n>=0&&n<=60)
 if(!process.argv.includes('--functional')){
  assert(transcend<immortal&&immortal<eternal,'higher fusion tiers should still matter')
  assert(transcend<outage&&outage<assisted,'each support layer should matter')
  assert(eternal>=transcend);assert(cut>=eternal)
  assert.equal(mature,60)
  assert(test(8,0,0,false,6900)>=eternal)
  assert(test(6,3,0,true,6900)>=assisted)
  assert.equal(undertrained,0,'gear alone cannot skip training at the final server')
 }
 results.push({pilot,transcend,outage,assisted,immortal,eternal,cut,mature,undertrained})
}
console.log('AGI 10-30, 60 matched seeds per hero across Lv.300–595 / training 6200 (mature Lv.600, undertrained Lv.450 / training 40)',results)
