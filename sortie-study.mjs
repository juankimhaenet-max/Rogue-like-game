// Local fixed-seed comparison using the real battle, drops, steering and damage.
// CLI only. The study stops a stalled sample at 15 min, not the player.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {Worker,workerData,parentPort} from 'node:worker_threads'
import {bundle,baseline,engine} from './economy/engine.mjs'
import {player} from './mixed-drafts.mjs'
const previous='aec6878abc197932059f3ccb2dc0d1951c256661'
const arg=(key,def)=>process.argv.find(v=>v.startsWith('--'+key+'='))?.slice(3+key.length)??def
const original=process.argv.includes('--before'),n=Number(arg('seeds',12))
const strategies=['random','combo','rare','survive','explore','flex']
const low=(a,v)=>a.length?+a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*v)].toFixed(1):null
const mean=a=>a.length?+(a.reduce((t,y)=>t+y,0)/a.length).toFixed(2):null
// The default controller never reads the boss's markers. For the comparison
// arm let it notice three in four puzzles, and respond to a visible lane.
// Both policies steer identically until there is something to react to.
function respond(input,seed){
 const walk=input.stick
 let next=0,previous,goal
 input.stick=(g,x,y)=>{
  const normal=walk(g,x,y)
  if(!g.duel)return normal
  const {task,clears,misses}=g.duel,cast=g.boss?.guardian?.cast
  if(cast?.skill.id==='feedback'&&g.t-cast.started>.37){
   const a=cast.strikes[0].angle
   return [-Math.sin(a),Math.cos(a)]
  }
  if(task&&g.t-task.started>.45&&(seed+clears+misses)%4!==0){
   if(task!==previous||g.t>=next){
    previous=task;next=g.t+.18;goal={...task.marker}
   }
   const dx=goal.x-g.x,dy=goal.y-g.y
   return dx*dx+dy*dy<13*13?[0,0]:[dx,dy]
  }
  if(g.power.finish)return [g.power.finish.x-g.x,g.power.finish.y-g.y]
  return normal
 }
}
function play(m,opts){
 const {seed,hero,profile,style,move,loadout,shift}=opts
 m.seed(seed)
 const s=profile?m.migrate(profile):m.initial()
 s.run.pilot=hero
 if(loadout==='none')s.load.fill(0)
 if(loadout==='plain'||loadout==='recommended'){
  const level=loadout==='plain'?0:m.bossRules(s).recommended
  s.smith.levels.fill(level)
  for(const gear of m.wornPieces(s))if(gear)gear.lv=level
 }
 if(!s.characters.includes(m.heroes[hero].name))s.characters.push(m.heroes[hero].name)
 const g=new m.Game(s.up,()=>{},hero,0,s)
 const input=player(m,style,seed,move),counts=[],choices=[],upgrades=[],bosses=[],times=[]
 if(opts.react)respond(input,seed)
 const step=1/60
 let crowd=0,t=0,start=null,lv=1,current=0,atBoss,lc=0,lowest=1
 while(g.t<900&&g.hp>0&&!g.won&&!g.timedOut){
  if(g.choices.length){
   const id=input.pick(g)
   g.choose(id);choices.push([g.t,id])
  }else g.tick(step,...input.stick(g,Math.cos(g.t),Math.sin(g.t)))
  if(lv!==g.lv){lv=g.lv;times.push(g.t)}
  if(g.t>=t){counts.push([t,g.kills,g.enemies.length,g.lv]);t+=30}
  if(g.bossKills>current){bosses.push([g.kills,g.t]);current=g.bossKills}
  if(g.evolutions.size>lc){
   upgrades.push(g.t);lc=g.evolutions.size
   if(shift&&g.links)for(const id of g.evolutions){
    const options=[0,1,2,3,4,5].filter(j=>g.levels[j+6])
    if(options.length)g.links.select(g,id,options[(shift+id+lc)%options.length])
   }
  }
  if(g.duel&&!atBoss){
   start=g.duel.started
   atBoss={t:start,lv:g.lv,maxed:g.maxedWeapons,evo:lc,kills:g.kills}
  }
  if(g.duel)lowest=Math.min(lowest,g.hp/g.max)
  crowd=Math.max(crowd,g.enemies.length)
 }
 const marks=choices.map(a=>a[0])
 return {hero,style,move,seed,loadout,routes:g.recipe?[...g.evolutions].map(j=>g.recipe(j).name):[],best:s.run.best,marks,times,counts,upgrades,atBoss,bosses,crowd,won:g.won,timeout:g.timedOut,
  end:g.t,bossTime:g.duel?g.t-start:null,lowest,breaks:g.duel?.clears??0,kills:g.kills,cuts:g.relayCount,level:g.lv,maxed:g.maxedWeapons,evolutions:[...g.evolutions],
  passives:g.levels.slice(6,12),finalHP:Math.ceil(g.boss?.hp??0),cadence:marks.slice(1).map((t,i)=>t-marks[i])}
}
if(parentPort){
 const m=engine(workerData)
 parentPort.on('message',job=>parentPort.postMessage(play(m,job)))
}else{
 const revision=arg('revision',original?previous:'')
 const code=revision?await baseline(revision):await bundle()
 const list=[],jobs=[],file=arg('profile','')
 const profiles=file?JSON.parse(readFileSync(file,'utf8')).profiles:[null]
 for(const index of arg('at','0').split(',').map(Number)){
  if(profiles[index]===undefined)throw Error('Missing fixture '+index)
  for(let i=0;i<n;i++)for(let hero=0;hero<3;hero++)jobs.push({hero,seed:907+i*1327+hero*401,
   profile:profiles[index],loadout:arg('loadout','intact'),shift:process.argv.includes('--vary')?i+1:0,react:process.argv.includes('--react'),style:strategies[i%6],move:i%5<2?'casual':'touch'})
 }
 const run=async()=>{
  const t=new Worker(new URL(import.meta.url),{workerData:code})
  try{
   while(jobs.length){
    const row=await new Promise((ok,fail)=>{
     const done=r=>{t.off('error',fail);ok(r)}
     t.once('message',done);t.once('error',fail);t.postMessage(jobs.shift())
    })
    list.push(row)
   }
  }finally{await t.terminate()}
 }
 await Promise.all(Array.from({length:Math.min(+arg('workers',6),jobs.length)},run))
 list.sort((a,b)=>a.best-b.best||a.hero-b.hero||a.seed-b.seed)
 function summary(rows){
  const at=rows.filter(v=>v.atBoss),wins=rows.filter(v=>v.won)
  return {n:rows.length,levels:[0,1,2,3,4,8,14].map(k=>low(rows.map(v=>v.times[k]).filter(Number.isFinite),.5)),
   firstMinute:mean(rows.map(v=>v.marks.filter(t=>t<=60).length)),close:rows.map(v=>v.cadence.filter(t=>t<4).length).reduce((a,b)=>a+b,0),
   crowd:mean(rows.map(v=>v.crowd)),bosses:mean(rows.map(v=>v.bosses.length)),reached:at.length,
   trigger:[.1,.5,.9].map(p=>low(at.map(v=>v.atBoss.t),p)),kills:mean(at.map(v=>v.atBoss.kills)),
   maxed:at.filter(v=>v.atBoss.maxed===3).length,evolved:mean(at.map(v=>v.atBoss.evo)),cuts:mean(rows.map(v=>v.cuts)),
   outBefore850:rows.filter(v=>!v.atBoss&&v.kills<850).length,lowHp:at.filter(v=>v.lowest<.3).length,breaks:mean(at.map(v=>v.breaks)),
   won:wins.length,timeout:rows.filter(v=>v.timeout).length,bossSeconds:low(wins.map(v=>v.bossTime),.5),stall:rows.filter(v=>v.end>=900).length}
 }
 const groups=[...new Set(list.map(v=>v.best))].map(best=>{
  const rows=list.filter(v=>v.best===best)
  return {best,all:summary(rows),byHero:[0,1,2].map(h=>summary(rows.filter(v=>v.hero===h)))}
 })
 const out=resolve(arg('out','../tmp/nr-sortie/'+(original?'before':'after')+'.json'))
 mkdirSync(dirname(out),{recursive:true})
 writeFileSync(out,JSON.stringify({groups,list}))
 for(const g of groups)console.log(g.best,JSON.stringify(g.all),g.byHero.map(v=>v.won+'/'+v.reached))
}
