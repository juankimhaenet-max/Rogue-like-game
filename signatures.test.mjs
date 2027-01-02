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
 assert(!('primary' in save.run||'weapon' in save.run))
 assert.equal(weaponOf(save),1)
 assert.deepEqual(migrate(encode(save)).characters,crew)
}
assert.deepEqual(migrate('{"characters":["민수","지우"]}').characters,crew.slice(0,2))
assert.equal(migrate('{"characters":["민수"],"run":{"pilot":2}}').run.pilot,0)
const dt=1/60
function sortie(h){
 const s=initial()
 s.run.pilot=h;s.armory.levels[h]=30;s.crew[h].lv=20
 const g=new Game(s.up,()=>{},h,0,s)
 assert.equal(g.circuit.rank[8],0,'automatic skills leaked into sortie')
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
 const tint=sortie(1),other=sortie(1)
 const short=enemy(tint,75),distant=enemy(other,230)
 const actual=(g,source)=>{
  let incoming=0
  const old=g.circuit.hurt
  try{g.circuit.hurt=n=>{incoming=n;return true};g.hurt(10,source)}
  finally{g.circuit.hurt=old;g.inv=0}
  return incoming
 }
 other.attack(dt,distant)
 assert.equal(other.signature.coating(other),0,'a paint shot alone must not grant protection')
 tint.attack(dt,short)
 assert(lost(short)>0)
 assert.equal(tint.signature.coating(tint),.4)
 assert(Math.abs(actual(tint,'contact')-.6*actual(other,'contact'))<1e-7)
 for(const source of ['shot','boss'])assert.equal(actual(tint,source),actual(other,source))
 tint.t+=1.6
 assert.equal(tint.signature.coating(tint),0)
 tint.cd[1]=0;tint.kills=600;tint.attack(dt,short)
 assert.equal(tint.signature.coating(tint),.4)
 tint.kills=1025;assert.equal(tint.signature.coating(tint),.2)
 tint.kills=1450;assert.equal(tint.signature.coating(tint),0)
 for(const g of [sortie(0),sortie(2),new Game([],()=>{},1,0,initial(),true),new Game([],()=>{},1,0,initial(),false,{config:{threat:1}})]){
  g.signature.update(g,dt,enemy(g,72),true,0,()=>8)
  assert.equal(g.signature.coating(g),0)
 }
}
{
 const g=sortie(0),front=enemy(g,84),rear=enemy(g,-74)
 // Unlocking both actives changes tempo. Only a true Lv.3 unlocks the round finisher.
 g.levels[12]=g.levels[13]=1
 g.cd[12]=g.cd[13]=100
 for(const level of [1,2,3]){
  g.levels[0]=level
  for(let swing=1;swing<=3;swing++){
   g.t+=1;g.cd[0]=0;g.attack(dt,front)
   assert.equal(lost(rear)>0,level===3&&swing===3)
   assert.equal(g.signature.casts.at(-1).rank,level*2-1)
  }
  assert.equal(g.levels[0],level)
 }
 assert(!g.evolved)
}
{
 const g=sortie(0),boss=enemy(g,165)
 boss.id=10
 g.levels[3]=1
 g.attack(dt,boss)
 const zone=g.zones[0]
 assert.equal(zone.anchor,boss)
 boss.x=100
 g.attack(dt,boss)
 assert.equal(zone.x,100)
 for(let frame=0;frame<22;frame++)g.attack(dt,boss)
 assert(zone.time>0&&zone.time<=.12)
 assert.equal(zone.anchor,undefined)
 boss.x=234
 g.attack(dt,boss)
 assert.equal(zone.x,100,'a late dash can still escape the vortex')
}
{
 const g=sortie(0),boss=enemy(g,160)
 boss.id=10
 g.levels[3]=1
 g.attack(dt,boss)
 const zone=g.zones[0],last=zone.x
 boss.x=650
 g.attack(dt,boss)
 assert.equal(zone.anchor,undefined)
 assert.equal(zone.x,last,'a vortex must not track enemies out of view')
}
{
 const g=sortie(0),first=enemy(g,65),other=enemy(g,-93)
 first.hp=1
 g.levels[4]=g.levels[13]=1
 g.attack(dt,first)
 assert(first.hp<=0&&lost(other)>0,'chain should retarget after the first kill')
 assert.equal(g.zones.length,0)
 assert.equal(g.field.satellites(g).length,1)
 assert(g.field.traces.some(f=>f.id===4),'a satellite shot reaches the surviving target')
 const previous=other.hp
 g.t+=1
 Object.assign(other,g.field.satellites(g)[0])
 g.attack(dt,other)
 assert(other.hp<previous,'orbital contact deals damage between shots')
}
{
 const g=sortie(0),falling=enemy(g,72),hidden=enemy(g,640),late=enemy(g,-80)
 falling.hp=1;late.readyAt=10
 g.levels[3]=g.levels[4]=1
 g.attack(dt,falling)
 assert.equal(g.zones.length,0)
 assert(g.cd[3]<=0&&g.cd[4]<=0,'no cooldown for a dead or ineligible target')
 assert(!lost(hidden)&&!lost(late))
 g.t=11;g.attack(dt,late);assert.equal(g.zones.length,1);assert(g.cd[4]>0)
 late.hp=0
 for(let frame=0;frame<16;frame++)g.attack(dt,late)
 assert(!g.zones.some(z=>z.kind===4),'satellites orbit the pilot and leave no stationary mines')
}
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
 assert(g.links.pulses.some(p=>p.motion==='sweep'))
 for(let i=0;i<17;i++){g.t+=dt;g.links.advance(g)}
 assert(rear.hp<previous,'evolved keyboard should sweep the back arc')
}
{
 // A borrowed tempo never adds projectiles, area, damage or a weapon level.
 for(const hero of [1,2]){
  const base=sortie(hero),linked=sortie(hero),max=sortie(hero)
  linked.levels[12]=linked.levels[13]=1
  linked.cd[12]=linked.cd[13]=100
  max.levels[hero]=3
  const target=[base,linked,max].map(g=>{
   const bot=enemy(g,200)
   g.attack(dt,bot)
   return bot
  })
  assert(linked.cd[hero]<base.cd[hero])
  assert.equal(linked.cd[hero],max.cd[hero])
  assert.equal(linked.levels[hero],1)
  assert.equal(linked.evolutions.size,0)
  if(hero===1){
   assert.equal(linked.shots.length,1)
   assert.equal(linked.shots[0].damage,base.shots[0].damage)
   assert(linked.shots[0].damage<max.shots[2].damage)
   assert.equal(max.shots.length,5)
  }else{
   assert.equal(linked.signature.casts[0].r,base.signature.casts[0].r)
   assert(max.signature.casts[0].r>linked.signature.casts[0].r)
   assert.equal(lost(target[0]),lost(target[1]))
   assert(lost(target[1])<lost(target[2]))
   assert(!linked.signature.echoes.length)
  }
 }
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
 g.cd[1]=0;g.levels[1]=2;g.attack(dt,near)
 assert.equal(g.shots.length,3)
 advance(g,50)
 g.cd[1]=0;g.levels[1]=3;g.evolutions.add(1);g.attack(dt,near)
 assert.equal(g.shots.length,0)
 const drops=g.links.pulses.filter(p=>p.motion==='flight'&&p.born>g.t)
 assert.equal(drops.length,5)
 assert.equal(new Set(drops.map(p=>p.a)).size,5)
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
  const expected=id
  assert.equal(f.g.levels[expected],1)
  assert.equal(f.g.levels.reduce((a,n)=>a+n,0),1)
  for(let i=0;i<180&&f.g.signature.burstAt<0;i++)f.tick(dt)
  assert(f.g.signature.burstAt>0,'signature unavailable for pilot '+id+' weapon '+weapon)
 }
}
console.log('Callsign migration, profile isolation, keyboard arcs, paint travel/splash/piercing, echo timing, melee prohibition and 21 legacy lane loadouts passed')
