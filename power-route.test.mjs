import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/powerGrid','domain/powerRoute','domain/campaign','domain/outage','domain/encounter','application/expedition','application/sortie','infrastructure/profileCodec','domain/autoEquip']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
Math.random=rng
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const {Game,Bot,initial}=m,dt=1/60
const {PowerRoute,RunPower,routing,settleSortie}=m,origin={x:0,y:0}
// Touch navigation at base speed, including a delayed reaction, on both orientations.
for(const direction of [-1,1])for(let slot=0;slot<3;slot++)for(const key of ['attack','shield']){
 for(const delay of [0,.4,1.5,3,5,6.5]){
  const r=new PowerRoute(slot,origin,10,direction),p={...origin}
  assert(!r.update(r.start-.1,p))
  let result
  for(let i=0;i<routing.seconds*60;i++){
   if(i>=delay*60){
    const node=r.returning?r.center:r[key]
    const x=node.x-p.x,y=node.y-p.y,d=Math.hypot(x,y)
    if(d){p.x+=x/d*195*dt;p.y+=y/d*195*dt}
   }
   result=r.update(r.start+i*dt,p)
   if(result===key)break
  }
  assert.equal(result,key)
 }
}
const wall=new PowerRoute(2,origin,10,1)
assert.equal(wall.update(wall.start,{x:0,y:160}),'blocked')
assert.equal(wall.update(wall.start+.2,wall.attack),undefined)
assert.equal(wall.update(wall.start+.6,origin),'retry')
assert.equal(wall.update(wall.start+1,wall.shield),'shield')
const missed=new RunPower()
missed.open(0,origin,0,1)
assert.equal(missed.advance(missed.route.until,missed.route.attack),'expired')
assert.equal(missed.count,0);assert.equal(missed.route,undefined)
const stats=new Game([],()=>{})
const bot=new Bot(9,5);bot.hp=bot.max=1000
for(let slot=0;slot<3;slot++){
 stats.power.open(slot,stats,stats.t,1)
 const r=stats.power.route
 stats.t=r.start
 const point=slot===0?r.shield:r.attack
 stats.x=point.x;stats.y=point.y
 stats.updateRelay(dt);stats.updateRelay(dt)
 assert.equal(stats.power.count,slot+1)
}
assert(stats.power.armed)
assert.equal(stats.power.guard,12);assert.equal(stats.power.boost,16)
assert.equal(stats.circuit.shield,stats.max*.12)
stats.spawn(8);assert.equal(stats.circuit.shield,stats.max*.12)
stats.spawn(9);assert.equal(stats.circuit.shield,stats.max*.24)
for(const id of [0,8,9,10]){
 bot.x=stats.x;bot.y=stats.y;bot.id=id;bot.hp=1000
 stats.circuit.deal(bot,100)
 assert.equal(bot.hp,id<9?900:884)
}
stats.power.checkFinish(origin,{...origin,id:9,hp:1,max:100});assert(!stats.power.finish)
stats.power.checkFinish(origin,{...origin,id:10,hp:15.1,max:100});assert(!stats.power.finish)
stats.power.checkFinish(origin,{...origin,id:10,hp:15,max:100});assert(stats.power.finish)
const empty=new RunPower()
empty.checkFinish(origin,{...origin,id:10,hp:1,max:100});assert(!empty.finish)
console.log('72 route paths, grace period, expiry, cumulative bonuses, hit targets and final threshold passed')

// Real full-length fights. No invulnerability, no fast-forward, no injected damage.
const times=[]
for(let chapter=0;chapter<10;chapter++){
 seed=42
 const s=initial(),hero=chapter%3
 s.characters=m.heroes.map(x=>x.name);s.crew[hero]={lv:15,star:4,awake:1}
 s.seconds=4000
 s.vault.forEach((v,i)=>v.copies=[9,10,2,6,2,7,10,6,2,0,0,0][i])
 Object.assign(s.run,{pilot:hero,difficulty:4,cleared:chapter*30+29,best:1200+chapter*30+29})
 for(let k=0;k<8;k++){
  const piece=m.give(s,k*6+(k+1)%6,8)
  piece.lv=45;s.load[k]=piece.uid
 }
 const g=new Game(s.up,()=>{},hero,0,s)
 let offered=false
 for(let frame=0;frame<(g.timeLimit+1)*60&&!g.won&&!g.timedOut&&g.hp>0;frame++){
  let dx=Math.cos(.6*g.t),dy=Math.sin(.6*g.t)
  const r=g.relay,out=g.power.route
  if(r&&g.t>=r.start-1){
   dx=r.escape?200:r.x-g.x;dy=r.escape?0:r.y-g.y
   if(dx*dx+dy*dy<144)dx=dy=0
  }else if(g.power.finish){
   assert.equal(g.boss.id,10);assert(g.boss.hp/g.boss.max<=.15);offered=true
   dx=g.power.finish.x-g.x;dy=g.power.finish.y-g.y
  }else if(g.duel?.task&&g.t>=g.duel.task.started+.38){
   const node=g.duel.task.marker
   dx=node.x-g.x;dy=node.y-g.y
   if(dx*dx+dy*dy<144)dx=dy=0
  }else if(out&&g.t>=out.start){
   const target=out.returning?out.center:out.slot?out.shield:out.attack
   dx=target.x-g.x;dy=target.y-g.y
  }
  g.tick(dt,dx,dy)
  if(g.choices.length)g.choose(g.choices[0])
 }
 assert(!g.god&&g.won&&offered&&g.power.fired,'Chapter '+(chapter+1)+' survived until '+g.t)
 assert.equal(g.power.count,3);assert.equal(g.relayCount,3)
 assert(settleSortie(s,g));assert.equal(s.run.outage.count,3)
 const f=new m.Encounter(s)
 assert.equal(f.g.enemies[0].max,Math.round(f.baseHp*.82))
 assert.equal(f.g.power.count,0)
 assert.equal(f.g.circuit.shield,0)
 times.push(+g.t.toFixed(1))
}
console.log('All 10 AGI chapters · 30 circuits · 10 shutdowns · idle HP -18% only · seconds',times)
