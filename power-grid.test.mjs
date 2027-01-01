import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const entries=['domain/powerGrid','game','meta','domain/campaign','domain/encounter','application/sortie']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const {Game,Bot,PowerRelay,grid,rules,initial}=mod.exports
const dt=1/60,origin={x:0,y:0}
assert.equal(grid.stations.length,rules.chapters.length)
assert.equal(new Set(grid.stations.map(s=>s.kind)).size,10)
const times=[]
for(let chapter=0;chapter<10;chapter++){
 let longest=0
 for(let slot=0;slot<3;slot++)for(let n=1;n<=30;n++){
  const r=new PowerRelay(chapter,slot,origin,chapter*30+n)
  const p={x:0,y:0}
  assert.equal(r.update(r.start-1,r,1),undefined)
  assert.equal(r.held+r.step,0)
  let cleared=false
  for(let f=0;f<18*60;f++){
   const t=r.start+f*dt
   // React 0.4 s after activation, then follow the visible target at base speed.
   if(f>24){
    const dx=r.escape?200:r.x-p.x,dy=r.escape?0:r.y-p.y
    const d=Math.hypot(dx,dy)
    if(d>12){p.x+=dx/d*195*dt;p.y+=dy/d*195*dt}
   }
   const result=r.update(t,p,dt)
   if(result==='complete'){cleared=true;longest=Math.max(longest,t-r.start);break}
  }
  assert(cleared,chapter+' '+slot+' '+n+' '+r.hint)
 }
 times.push(longest.toFixed(2))
}
const rail=new PowerRelay(1,0,origin,31)
rail.update(45,rail.nodes[1],.1);assert.equal(rail.step,0)
const trap=new PowerRelay(8,0,origin,241)
trap.update(45,trap.nodes.find(n=>n.state==='fake'),1.2)
assert.equal(trap.held,0);assert(trap.falseSignal>0)
const orbit=new PowerRelay(7,0,origin,211)
orbit.update(45,orbit,.75);orbit.update(47,{x:1000,y:1000},1)
assert.equal(orbit.held,.75)
const g=new Game(initial().up,()=>{})
g.t=34.95;g.updateRelay(dt);assert(!g.relay)
g.t=35;g.updateRelay(dt);assert(g.relay)
g.t=63;g.updateRelay(dt);assert(!g.relay);assert.equal(g.gold,0)
g.t=135;g.updateRelay(dt)
g.x=g.relay.x;g.y=g.relay.y;g.hp=40
const e=new Bot(0,1),boss=new Bot(9,1),far=new Bot(1,1)
for(const unit of [e,boss,far]){unit.x=g.x+5;unit.y=g.y;unit.hp=500}
far.x+=300
g.enemies=[e,boss,far]
g.hostile=[{x:g.x,y:g.y},{x:far.x,y:g.y}]
g.updateRelay(1)
assert.equal(g.gold,35);assert.equal(g.hp,40+g.max*.2)
assert.equal(g.relayCount,1);assert.equal(g.hostile.length,1)
assert(e.x>g.x+100&&e.stop>g.t)
assert.equal(boss.x,g.x+5);assert.equal(boss.hp,500);assert.equal(far.x,g.x+305)
g.seek(13);g.t=135;g.updateRelay(dt);assert(!g.relay)
g.t=225;g.updateRelay(dt);assert(g.relay)
g.t=300;g.updateRelay(dt);assert(!g.relay)
const campaign=new Game(initial().up,()=>{},0,0,initial(),true)
campaign.t=45;campaign.updateRelay(dt);assert(!campaign.relay)
console.log('900 paths at base speed, longest per chapter (s)',times.join(', '),'· preview, expiry, fake, order, knockback, replay and idle isolation OK')

// Play a complete Easy sortie in each district with an endgame equipment fixture and no invulnerability.
for(let chapter=0;chapter<10;chapter++){
 const s=initial(),cuts=[],hero=chapter%3
 s.run.cleared=s.run.best=chapter*30+29
 // The ten districts test attainable post-progression builds, without idle boosts.
 s.seconds=4000;s.crew[hero].lv=20
 s.vault.forEach((v,i)=>v.copies=[6,6,1,2,1,1,6,1,1,0,0,0][i])
 for(let k=0;k<8;k++){
  const piece=mod.exports.give(s,k*6+(k+1)%6,5)
  piece.lv=26;s.load[k]=piece.uid
 }
 const session=new Game(s.up,()=>{},hero,0,s)
 session.auto=true
 let boss=false
 for(let j=0;j<60*900&&session.hp>0&&!session.timedOut&&!session.won;j++){
  const r=session.relay
  let x=Math.cos(.6*session.t),y=Math.sin(.6*session.t)
  if(r&&session.t>=r.start-1){
   x=r.escape?200:r.x-session.x;y=r.escape?0:r.y-session.y
   if(x*x+y*y<144)x=y=0
  }
  session.tick(dt,x,y)
  if(session.relayCount>cuts.length)cuts.push(+session.t.toFixed(2))
  if(session.boss?.id===10)boss=true
 }
 assert(boss&&session.won&&session.kills>=3000&&session.t>session.duel.started&&session.t<session.duel.started+180)
 assert.equal(cuts.length,grid.times.length)
 cuts.forEach((t,i)=>assert(t>=grid.times[i]&&t<=grid.times[i]+grid.duration))
 assert(mod.exports.settleSortie(s,session))
 const f=mod.exports.encounter(s)
 assert.equal(f.g.enemies[0].max,Math.round(f.baseHp*.82))
 assert.equal(f.cuts,3)
 console.log('CH',chapter+1,'cut at',cuts,'boss down',session.t.toFixed(2),'idle HP',f.baseHp,'→',f.g.enemies[0].max)
}
