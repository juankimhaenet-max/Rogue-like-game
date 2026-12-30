import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const files=['meta','domain/encounter','presentation/laneMotion']
const bundle=await build({stdin:{contents:files.map(name=>"export * from './src/"+name+"'").join(';'),resolveDir:process.cwd()},external:['./render'],bundle:true,write:false,format:'cjs'})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,()=>({}))
const {Encounter,initial,laneMotion}=mod.exports
const dt=1/60
function fight(pilot,weapon=-1,stage=4){
 const s=initial()
 Object.assign(s.run,{pilot,weapon,cleared:stage})
 return new Encounter(s)
}
// The opening special often shares a tick with a basic attack. It needs one unambiguous pose,
// and the next two attacks should swing in opposite directions without changing the combat clock.
for(const [hero,first,next,third,hp] of [[0,71,104,137,740.6],[1,53,84,115,784.19],[2,47,97,147,736.62]]){
 const f=fight(hero),g=f.g
 for(let i=1;i<first;i++)f.tick(dt)
 assert(!f.strike)
 f.tick(dt)
 assert.equal(f.strike?.weapon,hero,'The first attack must identify the tool that actually struck')
 assert.equal(f.strike.at,g.signature.burstAt)
 assert.equal(f.strike.special,true)
 assert.equal(f.strike.target,g.enemies[0].x)
 assert(Math.abs(g.enemies[0].hp-hp)<.01)
 const wind=f.strike
 for(let i=first;i<next-1;i++)f.tick(dt)
 assert.equal(f.strike,wind,'paint splatter and delayed echoes must not retrigger the actor')
 f.tick(dt)
 const second=f.strike
 assert.equal(second.at,g.t)
 assert(!second.special)
 for(let i=next;i<third;i++)f.tick(dt)
 assert.equal(f.strike.at,g.t)
 assert.notEqual(f.strike.reverse,second.reverse)
}
for(const [hero,weapon] of [[0,3],[1,4],[2,3],[2,5]]){
 const f=fight(hero,weapon)
 for(let i=0;i<130&&!f.strike;i++)f.tick(dt)
 assert.equal(f.strike?.weapon,hero,'a signature should take precedence over a simultaneous equipped weapon')
 for(let i=0;i<320&&f.strike.special;i++)f.tick(dt)
 assert.equal(f.strike.weapon,weapon,'the following attack must use the equipped weapon')
}
for(const weapon of [3,4,5]){
 const f=fight(1,weapon)
 for(let i=0;i<180&&!f.g.fx.some(effect=>effect.blast);i++)f.tick(dt)
 assert.equal(f.g.fx.filter(effect=>effect.blast).length,1,'one readable lane impact per area weapon')
 assert.equal(f.g.fx.find(effect=>effect.blast).tool,weapon,'even a mine consumed on placement must leave a weapon-specific impact')
 assert(f.g.enemies[0].hp<f.g.enemies[0].max)
}
// Fire and venom tick every simulation frame. They must not obscure the simultaneous
// weapon impact or continuously restart the monster's white contact flash.
{
 const f=fight(2),bot=f.g.enemies[0]
 f.g.circuit.v.fire=25
 bot.burn=2;bot.heat=2
 const hp=bot.hp
 for(let i=0;i<24;i++)f.tick(dt)
 assert(f.numbers.length>0&&f.numbers.length<=2,'continuous damage should share a readout')
 assert(Math.abs(f.numbers.reduce((n,hit)=>n+hit.value,0)-(hp-bot.hp))<.001)
 assert(f.motion.get(bot).hit<0,'damage over time is not a fresh weapon impact')
}
// Braking from a sprint should keep the instrument on the same side of the body
// until the swing actually starts, even when an enemy is defeated in one blow.
for(const hero of [0,1,2]){
 const f=fight(hero,hero,0)
 const hand=({pose:p})=>[p[4]+50*Math.cos(p[6]),p[5]+50*Math.sin(p[6])]
 let prev
 let braked=false,attacked=false
 for(let i=0;i<100;i++){
  f.tick(dt)
  const pose=laneMotion(f,f.g.x,false)
  if(prev?.motion==='run'&&pose.motion==='windup'){
   const [x,y]=hand(prev),[a,b]=hand(pose)
   assert(Math.hypot(x-a,y-b)<25,'unintended tool snap at the end of the run')
   braked=true
  }
  if(pose.motion==='strike')attacked=true
  prev=pose
 }
 assert(braked&&attacked)
}
console.log('Timings, handoffs, two-beat combos, area impacts, continuous damage and braking passed')
