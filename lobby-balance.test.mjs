import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const modules=['game','meta','domain/campaign','domain/encounter','domain/gearCatalog','domain/routeSpecs',
 'domain/outage','domain/progression','application/expedition','presentation/nextStep']
const code=await build({stdin:{contents:modules.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=0
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,dt=1/60
function profile(d,n,h=0){
 const s=m.initial()
 Object.assign(s.run,{difficulty:d,cleared:n-1,best:d*m.endStage+n-1,pilot:h})
 return s
}
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-7,actual+' != '+expected)
const stage=(d,n)=>m.sector(profile(d,n).run)

// Pin all three lobby milestones to the new health curve. Chapter bosses
// should keep growing more dangerous even as the rebirth curve takes effect.
assert.equal(stage(0,1).required,500)
assert.deepEqual([30,150,300].map(n=>m.bossMaxHp(stage(0,n))),[4079,363827,9034075])
assert.equal(stage(0,150).bossDamage,1.4514)
assert.equal(stage(0,300).bossDamage,1.728665)
close(stage(0,240).bossDamage,1.0477428541781284)
let last=0
for(let n=30;n<=300;n+=30){
 const here=stage(0,n),threat=m.bossMaxHp(here)*here.bossDamage
 assert(threat>last,'chapter pressure fell at '+n)
 last=threat
}
for(let d=0;d<m.difficulties.length;d++){
 const target=stage(d,300)
 if(d)assert(target.required>stage(d-1,300).required)
 const {run}=profile(d,299)
 const next=m.routeSpecs(run)
 assert(m.recordOutage(run,m.targetFor(run),3,'cut'))
 const saved=m.routeSpecs(run)
 assert.equal(saved.required,next.required)
 assert(saved.bossTarget<next.bossTarget)
 run.cleared++;run.best++
 const live=m.routeSpecs(run)
 assert.equal(live.required,saved.bossTarget)
 assert.equal(live.cuts,3)
}
assert.equal(stage(4,300).required,2216829)

// No boost from the bag, other difficulties, regular enemies, or manual play.
// Use actual fusion in a live boss encounter with one slot of a different set.
const s=profile(4,300)
const base=m.give(s,m.regular[0][0],5),material=m.give(s,m.regular[1][0],5)
s.load[0]=base.uid
m.give(s,m.regular[2][0],8)
const f=m.encounter(s),c=f.g.circuit,e=f.g.enemies[0]
f.g.hp=f.g.max*.55;e.hp=e.max*.6
const hit=()=>{
 const bot={id:10,x:f.g.x,y:0,hp:1000,readyAt:0}
 c.deal(bot,100)
 return 1000-bot.hp
}
const first=hit()
assert.equal(c.equipmentPower,0)
s.gold=14800
assert(m.fuseOne(s,[base,material]))
for(let i=0;i<4;i++)m.refreshEquipment(s)
assert.equal(m.encounter(s),f)
close(hit(),first*1.06*1.05/1.045)
close(f.g.hp/f.g.max,.55)
close(e.hp/e.max,.6)
for(let j=1;j<8;j++)s.load[j]=m.give(s,m.regular[j][j],6+j%3).uid
m.refreshEquipment(s)
assert.deepEqual(m.bossGearBonus(f.stage.difficulty,m.wornPieces(s)),{count:8,damage:48,guard:20})
assert.equal(c.equipmentPower,48)
const snapshot=m.status(s).power
for(const [d,n] of [[3,300],[4,299]]){
 const copy={...s,run:profile(d,n).run}
 assert.equal(m.encounter(copy).g.circuit.equipmentPower,0)
 assert.equal(m.status(copy).power,snapshot)
}
const manual=new m.Game(s.up,()=>{},0,0,s)
assert.equal(manual.circuit.equipmentPower,m.fieldPower(s))
assert.equal(manual.circuit.incoming,1)
s.load.fill(0)
m.refreshEquipment(s)
assert.equal(c.equipmentPower,0)
close(f.g.hp/f.g.max,.55)
close(e.hp/e.max,.6)

function firstStrike(num){
 seed=11111
 const p=profile(4,300)
 for(let j=0;j<8;j++)p.load[j]=m.give(p,m.regular[j][j],j<num?6:5).uid
 const fight=m.encounter(p)
 let strike
 fight.g.circuit.hurt=n=>{strike??=n}
 for(let i=0;i<600&&!strike;i++)fight.tick(dt)
 assert(strike>0)
 return strike
}
close(firstStrike(1),firstStrike(0)*.975)
close(firstStrike(8),firstStrike(0)*.8)

// Check the next action after three failed retries with all three cuts.
const stuck=profile(4,300)
stuck.load[0]=m.give(stuck,0,6).uid
m.recordOutage(stuck.run,m.targetFor(stuck.run),3,'live')
for(const [won,action] of [[false,'power'],[true,'gear']]){
 m.recordChapter(stuck,m.chapterIndex(stuck),3,won)
 const fight=m.encounter(stuck)
 fight.failures=3;fight.lowestHp=40
 const advice=m.nextStep(stuck,fight)
 assert.equal(advice.action,action)
 if(won)assert.match(advice.hint,/1\/8/)
}

// Independent seeds and mixed sets, at a fixed level without chapter support.
// Paired at the new mixed-route frontier (Lv.44, ~860 training).
// Keep the former Lv.52 case as a clear-time test when wins saturate.
function trials(plus,cuts,level=44,training=860){
 let count=0,seconds=0
 for(const h of [0,1,2])for(const set of [0,1,2,3,4,5,6,7,8,null])for(let i=0;i<8;i++){
  seed=41331+i
  const a=profile(0,240,h)
  a.run.xp=(level-1)**2*100;a.armory.levels[h]=15;a.crew[h].lv=20;a.up=Array(10).fill(training)
  for(let j=0;j<8;j++){
   const g=m.give(a,m.regular[set??j][j],4)
   g.lv=a.smith.levels[j]=plus;a.load[j]=g.uid
  }
  if(cuts)assert(m.recordOutage(a.run,m.targetFor(a.run),cuts,'solo'))
  const fight=m.encounter(a)
  for(let t=0;t<=fight.timeLimit*60&&!fight.retry;t++)if(fight.tick(dt)){count++;seconds+=fight.g.t;break}
 }
 return {count,seconds}
}
const [bare,partial,outage,trained]=[trials(0,0),trials(12,0),trials(12,3),trials(15,0)].map(x=>x.count)
console.log('Easy 8-30, Lv.44, 240 runs per build',{bare,partial,outage,trained})
if(!process.argv.includes('--functional')){
 assert(bare<partial&&partial<trained&&partial<outage)
 // At least three quarters of these matched builds can clear with cuts.
 // A weak build can still fail. Keep the assisted lift at 15 points or more.
 assert(bare<24&&trained>180&&outage>=180&&outage>=partial+36&&outage<240)
 const strong=trials(12,0,52,1200),assisted=trials(12,3,52,1200),upgraded=trials(15,0,52,1200)
 assert.equal(Math.min(strong.count,assisted.count,upgraded.count),240)
 assert(assisted.seconds<strong.seconds*.9&&upgraded.seconds<strong.seconds)
}
