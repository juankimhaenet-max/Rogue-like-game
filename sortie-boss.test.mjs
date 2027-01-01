import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/arsenal','domain/sortieBoss','domain/bossSkills','domain/campaign','presentation/bossReadiness'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports

const close=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y)
const enter=(s,campaign=false,weekly)=>new m.Game(s.up,()=>{},0,0,s,campaign,weekly)
function spawn(g,id){
 g.spawn(id,id===10?30:5)
 const b=g.enemies.at(-1)
 b.x=g.x+50;b.y=g.y;b.readyAt=0
 return b
}
function damage(g,b){
 const before=b.hp
 g.circuit.deal(b,100)
 return before-b.hp
}
for(let d=0;d<5;d++)for(let chapter=0;chapter<10;chapter++){
 const s=m.initial()
 Object.assign(s.run,{difficulty:d,cleared:(chapter+1)*m.rules.length-1})
 s.run.best=m.position(s.run)
 const {health,recommended}=m.bossRules(s)
 assert(health>=1&&recommended>=0&&recommended<=45)
 const bosses=[],minis=[]
 for(const lv of [0,recommended,45]){
  for(let k=0;k<8;k++){
   const piece=m.give(s,k*6,8)
   piece.lv=lv;s.load[k]=piece.uid
  }
  const g=enter(s),r=g.finalRules
  assert.equal(r.recommended,recommended)
  assert.equal(r.average,lv)
  close(r.percent,lv<=5?lv*8:40+(lv-5)*2)
  const b=spawn(g,10),mini=spawn(g,9)
  bosses.push(b.max);minis.push(mini.max)
  assert.equal(mini.guardian.leadEvery,0)
  // Same incoming 100 damage, including all other multiplicative effects.
  close(damage(g,b),damage(g,mini)*(1+r.percent/100))
  for(const piece of s.bag)piece.lv=0
  assert.equal(g.finalRules.average,lv,'mid-fight bag edits must not affect the snapshot')
 }
 assert.equal(new Set(bosses).size,1)
 assert.equal(new Set(minis).size,1)
 const idle=enter(s,true),weekly=enter(s,false,{config:{threat:2}})
 for(const g of [idle,weekly]){
  assert.equal(g.finalRules,undefined)
  assert.equal(spawn(g,10).guardian.leadEvery,0)
  assert.equal(m.bossDebrief(g),'')
 }
}
{
 const s=m.initial(),piece=m.give(s,0,1)
 piece.lv=6
 assert.deepEqual(m.bossLoadout(s),{average:0,percent:0})
 s.load[0]=piece.uid
 assert.deepEqual(m.bossLoadout(s),{average:.75,percent:5.25})
 const g=enter(s)
 assert.equal(g.finalRules.recommended,0)
 assert.equal(g.finalRules.leadEvery,3)
 g.seek(30);g.tick(1/60,0,0)
 assert.equal(g.boss.id,10)
 assert.equal(g.timeLimit-g.duel.started,180)
 assert.equal(m.bossDebrief(g),'')
 g.boss.hp=.117*g.boss.max;g.t=g.timeLimit
 assert.match(m.bossDebrief(g),/12% 남음/)
 g.won=true
 assert.equal(m.bossDebrief(g),'')
}
{
 // A hit can activate the backup battery and delete the rest of the
 // salvo. Never skip distant bullets or splice an already-replaced array.
 const g=enter(m.initial())
 g.wave=()=>{};g.idle=true;g.inv=0;g.hp=.33*g.max
 g.circuit.shield=0;g.circuit.v.reserve=18;g.circuit.v.evade=0
 g.circuit.evo.add(m.evolution.backup)
 const shot=x=>({x:x+g.x,y:g.y,vx:60,vy:0,ttl:5})
 const far=shot(270)
 g.hostile=[shot(0),far,shot(-2),shot(78),shot(1)]
 g.tick(1/60,0,0)
 assert.equal(g.circuit.contacts,1)
 assert(g.circuit.shield>0&&g.hp>.3*g.max)
 assert.deepEqual(g.hostile,[far])
 close(far.x,g.x+271)
}
{
 const b={x:0,y:0,hp:100,max:100,id:10}
 const p={x:100,y:0},v={x:0,y:195},brain=new m.GuardianBrain(1,3,99)
 const tick=t=>brain.tick(b,p,v,t,true,()=>{},()=>{})
 brain.index=2;tick(1)
 const c=brain.cast,mark=c.strikes.at(-1)
 assert(c.led&&!mark.tracking&&mark.shape==='disc')
 assert.match(m.dodgeHint(c,1.1),/방향 전환/)
 const saved={x:mark.x,y:mark.y}
 assert(m.within(mark,c.wind,{x:100,y:195*c.wind}))
 assert(!m.within(mark,c.wind,{x:100,y:-195*c.wind}))
 p.y=-70;tick(1.35)
 assert.deepEqual({x:mark.x,y:mark.y},saved)
 for(const id of [9,10])for(const v of [{x:0,y:0},{x:0,y:165}]){
  const a=m.choreography(8,1,{...b,id},p,v,1,104)
  assert.equal(a.led,id===10&&v.y>0)
 }
}
// An unpainted hit, recoat and expired pigment against identical targets.
for(const id of [9,10]){
 const s=m.initial(),g=new m.Game([],()=>{},1,0,s)
 const target=spawn(g,id)
 g.circuit.v.crit=0
 const hit=()=>{
  const before=target.hp
  g.shots.push({x:target.x,y:target.y,a:0,life:.1,left:1,hits:new Set(),ink:1,damage:20})
  g.signature.advance(g,1/60)
  return before-target.hp
 }
 const raw=hit()
 assert(raw>0)
 close(hit(),raw*(id===10?1+g.finalRules.recoat/100:1))
 g.t=3;close(hit(),raw)
}
console.log('50 stage targets, damage, mode isolation, warnings and battery salvo OK')

for(const [tier,cuts,t,exposed] of [[1,2,361,false],[2,1,361,false],[2,2,359,false],[2,2,361,true],[3,2,361,true],[4,3,361,true]]){
 const s=m.initial();s.run.difficulty=tier
 const g=enter(s);g.seek(30);g.tick(1/60,0,0)
 const b=g.boss,brain=b.guardian
 b.x=g.x+50;b.y=g.y;b.readyAt=0
 g.t=t;g.relayCount=cuts
 brain.cast=m.choreography(0,0,b,g,{x:0,y:0},t-6)
 brain.next=t+10
 g.tick(1/60,0,0)
 assert.equal(g.openings,Number(exposed))
 const amount=damage(g,b)
 g.t+=6
 assert.equal(g.counterBonus,0)
 const base=damage(g,b)
 close(amount,base*(exposed?1+g.finalRules.opening.bonus/100:1))
}
