import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/powerGrid','domain/powerRoute','domain/campaign','domain/outage','domain/encounter','application/expedition','application/sortie','infrastructure/profileCodec','domain/autoEquip','domain/relics','domain/pilotGrowth','domain/progression','domain/serverTrace','domain/growthMilestones','application/relicDraw','application/betaShop']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
Math.random=rng
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const {Game,Bot,initial}=m,dt=1/60
const run=s=>new Game(s.up,()=>{},s.run.pilot,0,s)
const reload=s=>m.migrate(m.encode(s))
// Boss damage from gear stacks once with the independent sortie bonus.
// The last bag piece contributes another 5% in either mode.
{
 const t=initial()
 for(let j=0;j<8;j++)t.load[j]=m.give(t,58+j,0).uid
 for(const campaign of [false,true]){
  const g=new Game([],()=>{},0,0,t,campaign),a=g.circuit
  assert.equal(a.v.boss,23)
  a.v.hunter=7
  for(const id of [0,8,9]){
   const e={id,x:g.x,y:g.y,readyAt:0,hp:1000}
   a.deal(e,100)
   assert.equal(e.hp,id<8?900:campaign?877:870)
  }
 }
 t.load[2]=0;assert.equal(run(t).circuit.v.boss,5)
}
const story=(best=0)=>{
 const s=initial()
 s.run.best=best;s.run.cleared=best%300;s.run.difficulty=Math.floor(best/300)
 return s
}
for(let i=0;i<50;i++){
 const floor=i*30
 const s=story(floor),t=m.chapterTask(s)
 assert.equal(t.index,i)
 assert.equal(m.fieldShield(s),0)
 assert.equal(t.ready,false)
 assert.equal(m.encounter(s).timeLimit,45)
 const best=t.needed
 assert.equal(m.recordChapter(s,i,best-1,false),best>1)
 assert.equal(m.chapterTask(s).ready,false)
 assert(m.recordChapter(s,i,best,false))
 assert.equal(m.chapterTask(s).ready,!t.boss)
 if(t.boss){
  assert(m.recordChapter(s,i,0,true))
  assert.equal(m.chapterTask(s).mark.cuts,best)
 }
 assert.equal(m.recordChapter(s,i,1,false),false)
 assert.equal(m.recordChapter(s,i+1,3,true),false)
 const p=reload(s)
 assert(m.chapterTask(p).ready)
 const e=m.encounter(p)
 assert.equal(e.timeLimit,51)
 assert.equal(e.g.circuit.incoming,.85)
 assert.equal(run(p).circuit.incoming,1)
 for(const n of [0,4,5,14,15,24,25,29]){
  p.run.best=floor+n
  const battle=run(p),bonus=5*Number(n>=5)+5*Number(n>=15)+5*Number(n>=25)
  assert.equal(battle.entryShield,bonus)
  assert.equal(battle.circuit.shield,battle.max*bonus/100)
 }
 if(i<49){
  p.run.best=floor+30
  assert(m.travel(p.run,Math.floor((i+1)/10),(floor+30)%300+1))
  assert(!m.chapterTask(p).ready)
  assert.equal(m.fieldShield(p),0)
  assert.equal(m.encounter(p).timeLimit,45)
  assert(m.travel(p.run,s.run.difficulty,s.run.cleared+1))
  assert(m.chapterTask(p).ready)
 }
}
// Check live boss clocks as well as the displayed values. A very large
// enemy isolates timeout from kills, and the hero cannot lose HP here.
for(const d of [0,4])for(const zone of [5,30])for(const help of [false,true]){
 const s=story(d*300+zone-1)
 if(help)assert(m.recordChapter(s,m.chapterIndex(s),3,true))
 const f=m.encounter(s),limit=help?51:45
 assert(f.stage.boss)
 assert.equal(f.timeLimit,limit)
 f.g.circuit.hurt=()=>{}
 f.g.enemies[0].hp=f.g.enemies[0].max=1e16
 for(let frame=0;frame<limit*60-1;frame++){
  assert(!f.tick(dt));assert.equal(f.retry,0)
 }
 f.tick(dt)
 assert.equal(f.lastFailure,'time')
 assert(s.run.stuck&&f.retry===3)
}
// Use the production scheduler here. A raw tick alone does not exercise
// bonus combat steps, the replay multiplier or a partial charge.
for(const help of [false,true])for(const mode of ['normal','boost','switch','replay']){
 const s=story(29),r=s.run
 if(help)assert(m.recordChapter(s,m.chapterIndex(s),3,true))
 if(mode==='replay'){r.best=30;r.cycles=12}
 if(mode==='boost'||mode==='replay')r.rush=200
 const f=m.encounter(s),limit=help?51:45,ends=[]
 f.g.circuit.hurt=()=>{}
 f.g.enemies[0].hp=f.g.enemies[0].max=1e16
 const step=delta=>m.advance(s,delta,end=>ends.push(end))
 const near=(a,b)=>assert(Math.abs(a-b)<1e-7,mode+' '+a+' != '+b)
 const speed=mode==='replay'?8:mode==='boost'?3:1
 // A subframe, a normal frame and a slower frame total exactly 0.1 s.
 for(let i=0;i<limit*10-1;i++){
  if(mode==='switch'&&i===30)r.rush=7.25
  step(1/120);step(dt);step(.075)
  near(r.attempt,(i+1)/10)
  assert.equal(f.secondsLeft,Math.ceil(limit-(i+1)/10))
  assert.equal(f.retry,0)
 }
 assert.deepEqual(ends,[])
 step(.15) // Only the last 100 ms may run or consume charge.
 near(f.g.t,limit*speed+(mode==='switch'?7.25:0))
 near(r.rush,mode==='replay'?200:mode==='boost'?200-limit*2:0)
 near(r.attempt,limit)
 assert.equal(f.secondsLeft,0)
 assert.deepEqual(ends,['time'])
 const remaining=r.rush
 for(let i=0;i<180;i++)step(dt)
 const next=m.encounter(s)
 assert.notEqual(next,f)
 assert.equal(next.secondsLeft,limit)
 assert.equal(r.attempt,0)
 assert.equal(r.rush,remaining)
 assert.deepEqual(ends,['time'])
}
// The last allowed combat frame must be played before timeout. A longer
// frame cannot let an otherwise late hit through or pay two rewards.
for(const late of [false,true]){
 const s=story(4),f=m.encounter(s),ends=[]
 s.run.rush=200;f.g.circuit.hurt=()=>{}
 f.g.enemies[0].hp=f.g.enemies[0].max=1e16
 let frames=0
 f.g.circuit.update=()=>{
  if(++frames===45*60*3+Number(late))f.g.enemies[0].hp=0
 }
 for(let i=0;i<450;i++)m.advance(s,.1,end=>ends.push(end))
 assert.equal(frames,45*60*3)
 assert.deepEqual(ends,[late?'time':'clear'])
 assert.equal(s.run.best,late?4:5)
}
console.log('Boss deadline passed at 45/51 real seconds, including boosts, replay, last hits and retries')
// Earning a checkpoint must not depend on completing a full five-minute run.
{
 const s=story(14),f=m.encounter(s),g=run(s)
 assert.equal(f.g.enemies[0].max,f.baseHp)
 g.relayCount=1
 assert(m.checkpoint(s,g))
 assert(!m.checkpoint(s,g))
 const p=reload(s),e=m.encounter(p)
 assert(m.chapterTask(p).ready)
 assert.equal(e.cuts,1)
 assert.equal(e.g.enemies[0].max,Math.round(e.baseHp*.94))
 e.g.enemies[0].hp=0
 assert(m.simulate(p,dt))
 assert.equal(p.run.outage,null)
 assert.equal(m.encounter(p).g.circuit.incoming,.85)
 assert.equal(run(p).entryShield,10)
 assert.equal(m.byGrade.length,12)
 assert.equal(m.totalOwned(p),0)
}
for(const route of ['idle','manual']){
 for(const [i,gate] of m.gates.gear.entries()){
  const s=initial()
  if(route==='idle')s.run.best=gate
  else s.seconds=m.gates.gearSeconds[i]
  assert.equal(m.itemPool(s),i+1)
  const all=new Set(),n=8*(i+1)*10
  // Test ten equally spaced rolls inside each slot and family bucket.
  const seen=Array(i+1).fill(0),rare=seen.slice()
  s.run.peak=9800
  for(let j=0;j<n;j++){
   const roll=(j+.5)/n,d=m.gear[m.gearFromRoll(s,roll)]
   assert.equal(d.slot,Math.floor(j*8/n))
   assert(d.set<=i)
   all.add(d.id);seen[d.set]++
   const coins=[0,roll],gearId=m.mythicGear(s,9,()=>coins.shift())
   assert.equal(m.gear[gearId].slot,d.slot)
   rare[m.gear[gearId].set]++
  }
  assert.deepEqual(all,new Set(m.gear.filter(d=>d.set<=i).map(d=>d.id)))
  assert(seen.every(n=>n===80))
  assert.deepEqual(rare,seen)
 }
 const ready=initial()
 if(route==='idle')ready.run.best=300
 else ready.seconds=3600
 assert.equal(m.totalOwned(reload(ready)),0)
 assert.equal(m.byGrade.length,12)
 assert(!m.drawRelics(ready,1,()=>true))
}
{
 const s=initial();s.core=3;s.gold=999
 const pair=[m.give(s,0),m.give(s,48)]
 assert(!m.consume(s,pair,0))
 assert(!m.canInvest(s)&&!m.talent(s,0))
 s.seconds=120;s.runs=1
 assert(m.consume(s,pair));assert.equal(pair[0].rank,1)
 assert(m.talent(s,0))
 assert.equal(s.tree[0],1)
 assert.notDeepEqual(m.calc(s,0,'sortie'),m.calc(s,0))
}
{
 const s=story(14);s.run.xp=1000
 const field=run(s).circuit.v,auto=m.calc(s,0)
 s.core=200
 assert(m.redeem(s,'ticket-red-1'))
 assert.equal(s.core,0)
 assert.equal(s.relicTickets,1)
 assert.deepEqual(run(s).circuit.v,field)
 const [drop]=m.drawRelics(s,1,()=>true,()=>0)
 assert.equal(drop.level,1)
 assert.equal(run(s).circuit.v.hp,field.hp+m.relics[0].step)
 assert.equal(m.calc(s,0).hp,auto.hp+m.relics[0].step)
 const next=reload(s)
 assert.deepEqual(next.vault,s.vault)
 assert.deepEqual(next.relicLog,s.relicLog)
 assert.equal(next.relicTickets,0)
 assert(!m.drawRelics(next,1,()=>true))
 assert.deepEqual(run(next).circuit.v,run(s).circuit.v)
}
{
 const s=initial(),g=run(s)
 g.t=125
 const gained=m.settleSortie(s,g).gains.systems
 assert.deepEqual(gained,['전투 특성','장비 '+m.sets[1].name])
 const next=run(s)
 next.t=5
 assert.deepEqual(m.settleSortie(s,next).gains.systems,[])
 s.run.best=3
 assert.equal(m.stageReward(s,2),'해금 · 고유 무기 강화')
 s.run.best=5
 s.crew[0].lv=3
 const tag=m.stageReward(s,4)
 assert(tag.includes('복붙 연타')&&tag.includes('보호막 +5%'))
 assert(!tag.includes('유물')&&!tag.includes('여름'))
 assert.equal(m.stageReward(s,5),'')
}
{
 const s=initial()
 s.run.best=300;s.alloy=3;s.core=2
 assert(!m.redeem(s,'ticket-red-1'))
 assert.equal(s.alloy,3)
 assert.equal(s.core,2)
 assert(m.redeem(s,'ticket-cash-10'))
 assert.equal(s.relicTickets,10)
 assert.equal(s.core,2)
 const before=m.encode(s)
 assert(!m.drawRelics(s,10,()=>false))
 assert.equal(m.encode(s),before)
 const prizes=m.drawRelics(s,10,()=>true,()=>.999)
 assert.equal(prizes.at(-1).level,4)
 assert.equal(run(s).circuit.v.relicEncore,m.statGain(11,4))
 assert.equal(m.calc(s,0).relicEncore,m.statGain(11,4))
 assert.equal(reload(s).vault[11].copies,10)
}
// Prediction is fixed before impact. Escape stuns ordinary enemies only.
for(let tier=0;tier<5;tier++){
 const s=story(tier*300),g=run(s)
 g.t=m.traceRules.start
 g.trace.update(g,195,0,false)
 assert.equal(!!g.trace.mark,tier>=2)
 if(!g.trace.mark)continue
 const {x,y,impact}=g.trace.mark
 assert(x>g.x&&Number.isFinite(x)&&y===g.y)
 const enemy=id=>Object.assign(new Bot(id,0),{x,y,hp:10,stop:0})
 const units=[enemy(0),enemy(8),enemy(10)]
 g.enemies=units
 g.t=impact-.01
 g.trace.update(g,-195,0,false)
 assert.equal(g.trace.mark.x,x)
 g.t=impact
 g.trace.update(g,-195,0,false)
 assert.deepEqual([g.trace.fired,g.trace.avoided,g.trace.stunned],[1,1,1])
 assert.deepEqual(units.map(e=>e.stop),[impact+m.traceRules.stun,0,0])
 const hit=run(s)
 hit.t=m.traceRules.start
 hit.trace.update(hit,0,0,false)
 hit.t=hit.trace.mark.impact
 const hp=hit.hp
 hit.trace.update(hit,0,0,false)
 assert(hit.hp<hp&&hit.hp>=hp*(1-m.traceRules.limit))
 hit.inv=0
 hit.trace.update(hit,0,0,false)
 assert.equal(hit.circuit.contacts,1)
 assert.equal(hit.trace.disruptedUntil,hit.t+m.traceRules.disrupt[tier])
 const low=hit.hp
 hit.circuit.heal(10)
 assert(Math.abs(hit.hp-low-2)<.001)
 hit.trace.disruptedUntil=0
 hit.circuit.heal(10)
 assert(Math.abs(hit.hp-low-12)<.001)
 const guarded=run(s)
 guarded.t=m.traceRules.start
 guarded.circuit.protect(guarded.max*.45)
 guarded.trace.update(guarded,0,0,false)
 guarded.t=guarded.trace.mark.impact
 guarded.trace.update(guarded,0,0,false)
 assert.equal(guarded.trace.disruptedUntil,0)
 assert.equal(guarded.hp,guarded.max)
 hit.t=hit.trace.next
 hit.trace.update(hit,0,0,false)
 hit.trace.update(hit,0,0,false)
 assert(hit.trace.mark)
 hit.trace.update(hit,0,0,true)
 assert(!hit.trace.mark)
 hit.seek(30)
 hit.trace.update(hit,0,0,false)
 assert(!hit.trace.mark)
}
{
 const g=run(story(1200))
 g.auto=true;g.god=true
 for(let i=0;i<17*60;i++)g.tick(dt,Math.cos(.6*g.t),Math.sin(.6*g.t))
 assert.equal(g.trace.fired,1)
 assert.equal(g.trace.avoided,0)
}
console.log('PASS · 50 chapters × both directions, one-use and permanent effects, alternative gates, independent decks, quotes and payment')
