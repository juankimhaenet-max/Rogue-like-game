import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const entry=['game','meta','domain/traits','domain/encounter','infrastructure/profileCodec'].map(name=>"export * from './src/"+name+"'").join(';')
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},external:['./render'],bundle:true,write:false,format:'cjs'})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,()=>({}))
const {Game,Bot,initial,migrate,encode,heroes,items,Encounter,weaponOf}=mod.exports
const crew=['키온','틴트','리프']
assert.deepEqual(heroes.map(h=>h.name),crew)
assert.deepEqual(heroes.map(h=>h.job),['개발자','디자이너','작곡가'])
assert.deepEqual(items.slice(0,3).map(w=>w.name),['엔터 키보드','스플래시 붓','스타 기타'])
for(const names of [['라온','세라','노크'],['민수','지우','소미'],crew]){
 const p=initial()
 p.crew[2].star=4
 p.run.pilot=1;p.run.weapon=4;p.characters=names
 delete p.run.primary
 const save=migrate(encode(p))
 assert.deepEqual(save.characters,crew)
 assert.equal(save.crew[2].star,4)
 assert.equal(save.run.pilot,1)
 assert.deepEqual(save.run.primary,[-1,4,-1])
 assert.equal(weaponOf(save),4)
 assert.deepEqual(migrate(encode(save)).characters,crew)
}
assert.deepEqual(migrate('{"characters":["민수","지우"]}').characters,crew.slice(0,2))
assert.equal(migrate('{"characters":["민수"],"run":{"pilot":2}}').run.pilot,0)
const dt=1/60
function sortie(h){
 const s=initial()
 s.run.pilot=h;s.run.weapon=4;s.run.skills=[8];s.run.research[8]=250
 const g=new Game(s.up,()=>{},h,0,s)
 assert.equal(g.circuit.rank[8],0,'field research leaked into sortie')
 assert.equal(g.levels[h],1,'each sortie starts on the signature weapon')
 assert.equal(g.levels[4],0)
 g.circuit.v.crit=0
 return g
}
function enemy(g,x,y=0){
 const bot=Object.assign(new Bot(0,0),{x,y,hp:10000,max:10000})
 g.enemies.push(bot)
 return bot
}
const advance=(g,frames)=>{for(let i=0;i<frames;i++){g.t+=dt;g.signature.advance(g,dt)}}
const lost=e=>e.max-e.hp
{
 const g=sortie(0),front=enemy(g,78),flank=enemy(g,70,63),rear=enemy(g,-90),far=enemy(g,194)
 g.attack(dt,front)
 assert(lost(front)>0&&lost(flank)===lost(front))
 assert.equal(lost(rear)+lost(far),0)
 assert.equal(g.shots.length,0)
 assert.equal(g.signature.casts[0].kind,'smash')
 const dmg=lost(front)
 g.attack(dt,front)
 assert.equal(lost(front),dmg,'weapon ignored cooldown')
 g.signature.armed=true
 g.attack(dt,far)
 assert(g.signature.armed)
 g.attack(dt,front)
 assert(lost(rear)>0&&!lost(far))
 const first=lost(rear)
 g.t=1;g.signature.armed=true;g.attack(dt,front)
 assert.equal(lost(rear),first,'stale pulse fired early')
 g.t=g.circuit.pulseInterval+.01;g.attack(dt,front)
 assert(lost(rear)>first)
 g.cd[0]=0;g.levels[0]=3
 const hp=front.hp
 g.attack(dt,front)
 assert(hp-front.hp>dmg)
 g.cd[0]=0;g.evolutions.add(0)
 const previous=rear.hp;g.attack(dt,front)
 assert(rear.hp<previous,'evolved keyboard should sweep the back arc')
}
{
 const g=sortie(1),target=enemy(g,246),edge=enemy(g,231,33),outside=enemy(g,231,98)
 g.attack(dt,target)
 assert.equal(lost(target),0,'paint should travel before dealing damage')
 assert.equal(g.shots.length,1)
 advance(g,7)
 assert.equal(lost(target),0)
 advance(g,18)
 assert(lost(target)>lost(edge)&&lost(edge)>0&&!lost(outside))
 assert(g.signature.casts.some(e=>e.kind==='paint'))
 advance(g,30)
 assert.equal(g.shots.length+g.signature.casts.length,0)
 const near=enemy(g,93)
 g.cd[1]=0;g.attack(dt,near)
 assert(lost(near)>0,'brush should strike on contact')
 advance(g,50)
 g.cd[1]=0;g.evolutions.add(1);g.attack(dt,near)
 assert.equal(g.shots.length,5)
 assert.equal(new Set(g.shots.map(p=>p.a)).size,5)
 const ink=sortie(1),a=enemy(ink,170),b=enemy(ink,275)
 ink.circuit.v.pierce=1;ink.attack(dt,a);advance(ink,32)
 assert(lost(a)>0&&lost(b)>0)
 assert.equal(lost(a),lost(b))
}
{
 const g=sortie(2),a=enemy(g,125),b=enemy(g,202),c=enemy(g,278),d=enemy(g,400,240)
 g.attack(dt,a)
 assert(lost(a)>0&&lost(b)===lost(a)&&lost(c)===lost(a))
 assert(!lost(d))
 assert.equal(g.signature.casts[0].x,b.x,'the circle should be centred on the group')
 g.signature.armed=true;g.attack(dt,a)
 const hp=c.hp
 advance(g,15);assert.equal(c.hp,hp)
 advance(g,3);assert(c.hp<hp)
 assert(g.signature.casts.some(c=>c.kind==='echo'))
 advance(g,36)
 assert.equal(g.signature.casts.length+g.signature.echoes.length,0)
 const near=enemy(g,96)
 g.levels.fill(0);g.levels[0]=3;g.levels[1]=1
 g.attack(dt,near)
 assert(!lost(near),'composer must not perform keyboard or brush contact damage')
 assert(!g.signature.casts.some(c=>c.kind==='smash'))
 advance(g,12)
 assert(!lost(near),'the composer must not fire the designer’s paint either')
}
for(let id=0;id<3;id++){
 for(let weapon=-1;weapon<6;weapon++){
  const p=initial()
  p.run.pilot=id;p.run.weapon=weapon
  const f=new Encounter(p)
  const expected=weapon<3?id:weapon
  assert.equal(f.g.levels[expected],1)
  assert.equal(f.g.levels.reduce((a,n)=>a+n,0),1)
  for(let i=0;i<180&&f.g.signature.burstAt<0;i++)f.tick(dt)
  assert(f.g.signature.burstAt>0,'signature unavailable for pilot '+id+' weapon '+weapon)
 }
}
console.log('Callsign migration, profile isolation, keyboard arcs, paint travel/splash/piercing, echo timing, melee prohibition and 21 lane loadouts passed')
