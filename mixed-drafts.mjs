// Choose only from the cards on screen. A separate random stream per input
// keeps the number of player decisions from consuming combat RNG.
import assert from 'node:assert/strict'

export const playStyles=['first','random','explore','combo','rare','survive']
const randomStream=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const square=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2

export function player(m,style,seed,move){
 assert(style==='flex'||playStyles.includes(style))
 assert(['orbit','touch','casual','react','still'].includes(move))
 const casual=move==='casual'
 const decide=randomStream(Math.imul(seed,2654435761)>>>0)
 const steer=randomStream((seed^0xab73437b)>>>0)
 const seek=[0,1,2].map(()=>steer()<(casual ? .55 : .8))
 const skill=m.skillOffset
 const score=(g,id)=>{
  const c=g.circuit,weapon=id<skill
  const i=id-skill,rank=weapon?g.levels[id]:c.rank[i]
  const d=weapon?m.weapon(id):m.fieldSkills[i]
  const recipe=weapon?(g.recipe?.(id)??m.recipeFor(id)):null
  const partner=weapon?recipe&&g.levels[recipe.partner??recipe.passive+6]>0:c.pairing(i)?.owned
  const ready=weapon?partner&&rank===2:c.pairing(i)?.ready
  const safe=!weapon&&m.skillFamily(i)===3
  const jitter=decide()
  // No knowledge about future offers or damage rolls.
  switch(style){
   case 'explore':return Number(!rank)*4+(weapon?3:0)-rank*.4+jitter
   case 'combo':return (ready?6:partner?3:0)+(rank?1:0)+(weapon?1.2:0)+jitter
   case 'rare':return d.rarity+(rank===2 ? .45 : 0)+jitter
   case 'survive':return (safe?(g.hp<g.max*.65?5:1.4):0)+(ready?2:0)+(weapon&&id===g.hero ? .6 : 0)+(rank?1:0)+jitter
   case 'flex':return jitter*3+d.rarity*.35+(ready?2:partner ? .5 : 0)
      +(weapon&&!rank ? .65 : 0)+(rank===2 ? .55 : 0)+(safe&&g.hp<g.max*.5?2:0)
   default:return jitter
  }
 }
 let turned,until=0,axis=[0,0],phase=steer()*Math.PI*2
 const stick=(g,x,y)=>{
  const r=g.relay
  if(move==='orbit')return [x,y]
  if(move==='still')return [0,0]
  // Same thumb movement and draft choices as touch until a visible '예측'
  // warning. Make one 90-degree turn after 280 ms, no collision oracle.
  if(move==='react'&&g.duel){
   const cast=g.boss?.guardian?.cast
   if(cast?.led&&cast!==turned&&g.t-cast.started>=.28&&g.t-cast.started<cast.wind){
    turned=cast;until=cast.started+cast.wind+.14
    return axis=[-axis[1],axis[0]]
   }
  }
  if(g.t<until)return axis
  until=g.t+(casual ? .28+steer()*.32 : .17+steer()*.22)
  if(casual&&steer()<.10)return axis=[0,0]
  if(r&&seek[r.slot]&&g.t>=r.start+.25){
   const dx=r.x-g.x,dy=r.y-g.y
   return axis=r.escape?[1,0]:dx*dx+dy*dy<29**2?[0,0]:[dx,dy]
  }
  // Intermittent thumb input. Turn towards nearby loot, occasionally miss
  // a relay, and try to sidestep nearby enemies without frame-perfect play.
  let target,nearest,loot=255**2,risk=90**2
  for(const b of g.enemies){
   const d=square(g,b)
   if(d<risk){nearest=b;risk=d}
  }
  if(nearest&&steer()<(casual ? .4 : .67)){
   const a=Math.atan2(g.y-nearest.y,g.x-nearest.x)+(steer()-.5)*1.4
   return axis=[Math.cos(a),Math.sin(a)]
  }
  if(steer()<(casual ? .31 : .42))for(const drop of g.drops){
   const d=square(drop,g)
   if(d<105**2||d>300**2)continue
   const weight=drop.chest>=0 ? .4 : 1
   if(d*weight<loot){target=drop;loot=d*weight}
  }
  if(target)return axis=[target.x-g.x,target.y-g.y]
  phase+=(steer()-.5)*.38
  return axis=[Math.cos(g.t*.68+phase),Math.sin(g.t*.68+phase)]
 }
 const pick=g=>{
  if(style==='first')return g.choices[0]
  const c=g.circuit
  if(style==='combo'&&g.choices[0]>=skill&&c.rolls>0&&g.lv>=7&&!g.choices.some(v=>c.pairing(v-skill)?.owned)){
   c.rolls--
   g.choices=c.offers(g.bonusChoice)
  }
  if(style==='random')return g.choices[Math.floor(decide()*g.choices.length)]
  let id,top=-Infinity
  for(const v of g.choices){
   const value=score(g,v)
   if(value>top){top=value;id=v}
  }
  return id
 }
 return {pick,stick}
}

export function printSummary(runs){
 assert(runs.length,'No matching play styles or stages')
 const summarize=rows=>{
  const full=rows.filter(row=>row.maxAtBoss===3)
  const count=predicate=>rows.filter(predicate).length
  return {
   rounds:rows.length,booked:count(row=>row.orders.length),threeBy300s:full.length,
   meanSeconds:full.length?+(full.reduce((sum,r)=>sum+r.fullAt,0)/full.length).toFixed(1):null,
   reachedBoss:count(row=>row.reachedBoss),wins:count(row=>row.won)
  }
 }
 const byStyle=Object.groupBy(runs,row=>row.style)
 for(const [style,rows] of Object.entries(byStyle))console.log(JSON.stringify({style,...summarize(rows)}))
 const mixed=runs.filter(row=>row.style!=='first')
 if(mixed.length)console.log(JSON.stringify({style:'all-except-first',...summarize(mixed)}))
}
