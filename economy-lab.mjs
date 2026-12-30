// Reproducible gameplay samples. Fixed movement and input are not human win rates.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

import {player} from './mixed-drafts.mjs'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal','domain/crewAccess','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/interrupted','infrastructure/profileCodec','domain/sortieBoss','domain/relics','application/betaShop','application/relicDraw','domain/weekly','domain/gearCatalog','domain/bossSkills','domain/pilotGrowth','application/claimGoals'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports

const lobby=process.argv.includes('--lobby')
const groups=lobby?['base']:['base','free','trial','plus']
const n=Number(process.env.PACE_SAMPLES||3),offset=Number(process.env.PACE_OFFSET||0)
// Split spare items between scrolls and ascension. Never use worn, locked or
// preset gear. Prefer promoting the active piece before breaking down spares.
function recycle(s){
 const spares=s.bag.filter(g=>m.spare(s,g)&&g.rank<5)
 const use=[]
 for(let slot=0;slot<m.slots.length;slot++){
  const pieces=spares.filter(g=>m.gear[g.id].slot===slot)
  const worn=s.bag.find(g=>g.uid===s.load[slot])
  if(!worn)continue
  while(!worn.lock&&worn.rank<4){
   const idx=pieces.findIndex(g=>g.rank===worn.rank)
   if(idx<0)break
   assert(m.fuseOne(s,[worn,pieces.splice(idx,1)[0]]))
  }
  use.push(...pieces.slice(0,Math.ceil(pieces.length/2)))
 }
 if(use.length)assert(m.dismantle(s,use))
}
const processed=new WeakMap()
function invest(s,track){
 m.claimGoals(s,'all')
 if(track)m.redeem(s,'collect')
 m.autoEquip(s,0)
 if(s.bag.length>1&&processed.get(s)!==s.next){recycle(s);processed.set(s,s.next)}
 if(s.crew[0].lv<6)m.train(s,0,'lv')
 const worn=m.wornPieces(s).filter(Boolean).sort((a,b)=>a.lv-b.lv)
 for(const piece of worn)if(piece.lv<8)m.upgrade(s,piece,piece.lv+1)
 for(const i of [0,1,4,3,5]){
  const q=m.quote(s.up[i],1,i)
  if(q.n&&m.pay(s,q.price))s.up[i]++
 }
 // Keep the free progression simulation independent of paid beta packs.
 if(s.relicTickets)m.drawRelics(s,1,()=>true)
 m.refreshEquipment(s)
}
function fight(s,i){
 const g=new m.Game(s.up,()=>{},0,0,s)
 const input=player(m,['random','combo','rare','survive','explore'][i%5],i,'touch')
 Object.assign(g,{sortieId:(s.runs+1)+'-'+(i+1000000).toString(36)})
 for(let k=0;k<26000&&g.hp>0&&!g.won&&!g.timedOut;k++){
  if(g.choices.length)g.choose(input.pick(g))
  else g.tick(1/60,...input.stick(g,Math.cos(g.t),Math.sin(g.t)))
 }
 assert(g.hp<=0||g.won||g.timedOut)
 assert(m.settleSortie(s,g))
}
function run(group,i){
 seed=6300+i
 const s=m.initial()
 const trial=group==='trial'||group==='plus',track=group==='free'||group==='plus'
 if(trial)for(const id of ['starter','supplies','pass'])assert(m.redeem(s,id))
 invest(s,track)
 let early,tries=0,cooldown=0,through8,through10
 const limit=lobby?7800:5400,goal=lobby?m.endStage:150
 for(let t=1;t<=limit&&s.run.best<goal;t++){
  for(let frame=0;frame<10;frame++)m.advance(s,.1)
  if(lobby&&s.run.best>=m.rules.rebirthAt)through8??=t
  if(lobby&&s.run.best>=m.endStage)through10??=t
  if(t===600)early={best:s.run.best,levels:m.wornLevels(s),training:s.up.reduce((a,b)=>a+b,0)}
  if(t%15)continue
  if((t===120||m.encounter(s)?.failures>=3&&t>=cooldown)&&tries<8){
   fight(s,6300+i+tries*53)
   cooldown=t+180;tries++
  }
  invest(s,track)
 }
 const {chapterFive,clearedFive}=s.beta.pace
 return {i,group,best:s.run.best,entries:tries,wins:s.wins,early,chapterFive,clearedFive,through8,through10}
}
for(let i=offset;i<offset+n;i++)for(const g of groups)console.log(JSON.stringify(run(g,i)))
