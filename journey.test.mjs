import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/powerGrid','domain/powerRoute','domain/campaign','domain/outage','domain/encounter','application/expedition','application/sortie','infrastructure/profileCodec','domain/autoEquip','domain/relics','domain/pilotGrowth','domain/progression','domain/serverTrace','domain/growthMilestones','presentation/relicText']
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
 assert.equal(m.encounter(s).timeLimit,30)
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
 assert.equal(e.timeLimit,36)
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
  assert.equal(m.encounter(p).timeLimit,30)
  assert(m.travel(p.run,s.run.difficulty,s.run.cleared+1))
  assert(m.chapterTask(p).ready)
 }
}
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
 assert.equal(m.relicOpen(p,0),true)
 assert.equal(m.relicOpen(p,3),false)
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
   assert(!m.craft.some(r=>r.out===d.id))
   all.add(d.id);seen[d.set]++
   const coins=[0,roll],gearId=m.mythicGear(s,9,()=>coins.shift())
   assert.equal(m.gear[gearId].slot,d.slot)
   rare[m.gear[gearId].set]++
  }
  assert.equal(all.size,8*(i+1))
  assert(seen.every(n=>n===80))
  assert.deepEqual(rare,seen)
 }
 for(const [i,gate] of m.gates.relics.entries()){
  const s=initial(),id=i*3
  s.alloy=10
  if(route==='idle')s.run.best=gate-1
  else s.seconds=m.gates.relicSeconds[i]-1
  assert(!m.relic(s,id,'lv'))
  assert.equal(s.alloy,10)
  if(route==='idle')s.run.best++
  else s.seconds++
  assert(m.relic(s,id,'lv'))
  assert.equal(reload(s).vault[id].lv,1)
 }
}
{
 const s=initial();s.core=3;s.gold=999
 for(const id of m.craft[0].input)m.give(s,id)
 assert(!m.canCraft(s)&&!m.consume(s,m.parts(s,0),0))
 assert(!m.canInvest(s)&&!m.talent(s,0))
 s.seconds=120;s.runs=1
 assert(m.consume(s,m.parts(s,0),0))
 assert(m.talent(s,0))
 assert.equal(s.tree[0],1)
 assert.notDeepEqual(m.calc(s,0,'sortie'),m.calc(s,0))
}
{
 const s=story(14);s.run.xp=1000
 const before=run(s).circuit.v
 s.gold=40000;s.alloy=4000;s.core=100;s.run.best=290
 for(let i=0;i<30;i++){
  assert(m.relic(s,i,'lv'))
  assert(!m.relic(s,i,'restoreEquip'))
  assert(m.relic(s,i,'max'))
  assert.equal(s.vault[i].lv,5)
  assert(!m.relic(s,i,'max'))
  assert(!/undefined|NaN/.test(m.relicText(i,4,1,5)))
 }
 assert.deepEqual(run(s).circuit.v,before,'passive collection leaked into the field')
 assert(m.setRelics(s,'auto',[0,1,2]))
 const baseline=structuredClone(m.calc(s,0))
 assert(m.calc(s,0).fire)
 assert(!run(s).circuit.v.fire)
 assert(m.setRelics(s,'sortie',[19,20,9]))
 assert.equal(run(s).circuit.v.hunter,14*1.4+10)
 assert.equal(run(s).circuit.v.boss,undefined)
 assert.deepEqual(m.calc(s,0),baseline)
 for(const invalid of [[1,1],[5,6,7,8],[49],[-1],[1.5]])assert(!m.setRelics(s,'sortie',invalid))
 assert.deepEqual(reload(s).fieldRelics,[19,20,9])
 assert.deepEqual(reload(s).active,[0,1,2])
 for(let i=0;i<3;i++)assert.equal(m.suggest(s,i).ids.length,3)
}
{
 const s=initial();s.seconds=60;s.alloy=3
 assert(m.relic(s,0,'restoreEquip','sortie'))
 assert.deepEqual(s.fieldRelics,[0])
 assert.deepEqual(s.active,[])
 s.gold=90;s.alloy=12
 assert.deepEqual(m.relicQuote(s,0,true),{target:3,gold:90,blue:12,can:true})
 assert(m.relic(s,0,'max'))
 assert.equal(s.vault[0].lv,3)
 assert.equal(s.alloy+s.gold,0)
 assert(!m.relic(s,0,'max'))
}
{
 const s=initial(),g=run(s)
 g.t=125
 const gained=m.settleSortie(s,g).gains.systems
 assert.deepEqual(gained,['전투 특성','장비 조립','유물 불꽃 축제','장비 '+m.sets[1].name])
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
 s.run.best=300;s.alloy=3
 for(const id of [3,4,6])s.vault[id].lv=1
 s.active=[3,4,6]
 s.fieldRelics=[4]
 assert.equal(m.suggest(s,2).ids.length,3)
 assert.equal(m.suggest(s,2).filled,3)
 assert(!m.relic(s,10,'restoreEquip','auto',1))
 assert.equal(s.alloy,3)
 assert(m.relic(s,10,'restoreEquip','auto',4))
 assert.deepEqual(s.active,[3,10,6])
 assert.deepEqual(s.fieldRelics,[4])
 assert.equal(s.alloy,0)
 assert(!m.relic(s,12,'restoreEquip','auto',3))
 assert.deepEqual(s.active,[3,10,6])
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
