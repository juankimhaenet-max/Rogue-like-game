import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/game';export * from './src/meta';export * from './src/domain/encounter';export * from './src/application/expedition';export * from './src/presentation/monsters'",resolveDir:process.cwd()},external:['./render'],bundle:true,write:false,format:'cjs'})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
for(let i=0;i<3;i++){
 const s=m.initial();s.run.pilot=i
 const f=m.encounter(s)
 const events=[]
 for(let t=0;t<60*70&&!s.run.cleared;t++)m.advance(s,1/60,end=>events.push([end,s.run.best,s.run.xp,s.gold]))
 assert.equal(s.run.cleared,1)
 assert.deepEqual(events,[['clear',1,s.run.xp,s.gold]])
 assert(s.run.xp>=40&&s.gold>=8)
 console.log(i,s.run.cleared,f.g.kills,f.g.t.toFixed(1),f.g.hp)
}
for(let h=0;h<3;h++)for(const lv of [1,3,6,10,15,20]){
 const s=m.initial();s.run.pilot=h;s.crew[h].lv=lv;s.run.best=180;s.run.cleared=4
 const f=m.encounter(s)
 assert(f.g.circuit.rank.every(n=>!n))
 f.g.enemies[0].hp=f.g.enemies[0].max=1e9;f.g.god=true
 for(let j=0;j<810;j++)f.tick(1/60)
 for(let i=1;i<6;i++)assert.equal(Number.isFinite(f.auto.last[i]),lv>=[1,3,6,10,15,20][i])
 assert(Number.isFinite(f.g.hp)&&f.g.enemies.every(e=>Number.isFinite(e.hp)))
}
const p=m.initial()
p.run.cleared=4
const f=m.encounter(p)
f.g.god=true;f.g.levels.fill(0);f.g.circuit.pulse=Infinity
p.run.peak=1e10
const ends=[]
assert.equal(f.timeLimit,45)
for(let i=0;i<f.timeLimit*60+10;i++)m.advance(p,1/60,end=>ends.push(end))
assert.equal(p.run.cleared,4)
assert(f.retry>0)
assert.equal(f.g.enemies[0].hp,f.g.enemies[0].max)
assert.deepEqual(ends,['time'])
m.advance(p,3,end=>ends.push(end))
m.encounter(p).g.hp=0
for(let i=0;i<140;i++)m.advance(p,1/60,end=>ends.push(end))
assert.deepEqual(ends,['time','hp'])
const replay=m.initial()
replay.run.best=180
for(let i=0;i<1200&&!replay.run.cleared;i++)m.advance(replay,1/60,end=>ends.push(end))
assert.equal(replay.run.best,180)
assert.equal(replay.run.cleared,1)
replay.run.cleared=replay.run.best=300
for(let i=0;i<60;i++)m.advance(replay,1/60,end=>ends.push(end))
assert.deepEqual(ends,['time','hp','clear'])
console.log('One settlement per clear, replay, timeout and defeat, none during retry or after difficulty end')
const g=m.initial()
g.run.pilot=2;g.run.weapon=2;g.load[0]=m.give(g,56,4).uid
const gun=m.encounter(g).g
assert(!gun.levels[0]&&gun.levels[2]===3&&!gun.levels[5]&&gun.circuit.v.cold)
assert.equal(new Set(m.names.flatMap((_,i)=>[m.sprite(i,false,'red'),m.sprite(i,true,'red')])).size,20)
console.log('Skills, no damage timeout, equipped gear and 20 sprites OK')
for(const [hero,expected] of [[0,[130,100,100,100]],[1,[100,130,100,100]],[2,[0,100,130,130]]]){
 const s=m.initial();s.run.pilot=hero;s.run.weapon=0
 const game=m.encounter(s).g
 const target=game.enemies[0]
 for(const [i,kind] of ['melee','ranged','magic','area'].entries()){
  target.hp=1000
  game.circuit.hit(target,100,kind)
  assert.equal(1000-target.hp,expected[i])
 }
 if(hero===2){
  assert.equal(game.levels[0],0)
  assert(game.levels[2])
  for(const id of [28,33])assert.equal(game.circuit.take(id,true),false)
  for(let i=0;i<100;i++){
   game.choices=[];game.lv=2;game.reward()
   assert(!game.choices.includes(0))
  }
  target.hp=1000;game.circuit.blast(target,50,100,0)
  assert.equal(target.hp,870)
 }
}
console.log('Trait damage and melee restrictions passed')

for(let pilot=0;pilot<3;pilot++){
 const s=m.initial();s.run.pilot=pilot
 const f=m.encounter(s),enemy=f.g.enemies[0]
 for(let j=0;j<25;j++)f.tick(1/60)
 assert(f.running&&f.g.x>80)
 assert.equal(enemy.hp,enemy.max)
 assert.equal(f.g.shots.length,0)
 for(let j=0;j<100&&f.struck<0;j++)f.tick(1/60)
 assert(f.struck>0&&!f.running)
 assert(enemy.x-f.g.x<=f.reach+.01)
 if(pilot)assert(enemy.x-f.g.x>150)
}

{
 const s=m.initial()
 m.accrue(s,3000)
 assert(!('skills' in s.run||'trainingTarget' in s.run))
 assert(m.encounter(s).g.circuit.rank.every(n=>!n))
 const manual=new m.Game(s.up,()=>{},0,0,s)
 manual.circuit.take(0)
 assert.equal(new m.Game(s.up,()=>{},0,0,s).circuit.rank[0],0)
 assert.deepEqual(m.migrate(JSON.stringify(s)).armory,s.armory)
}
