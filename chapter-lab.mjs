// Re-run a fixed chapter, pilot, item set, input policy and random seed at
// different enhancement levels. No direct stat edits, free XP or immunity.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {player} from './mixed-drafts.mjs'

const rank=[
 [0,1,1,2,2,2,3,3,4,4],
 [4,4,4,4,4,4,4,4,4,4],
 [4,4,4,4,5,5,5,5,5,5],
 [5,5,5,5,6,6,6,6,6,6],
 [6,6,7,7,7,7,8,8,8,8]
]
const {recommend:reference}=JSON.parse(readFileSync(new URL('./src/data/sortieBoss.json',import.meta.url),'utf8'))
const support=process.env.SUPPORT||'none'
const balanced=process.env.ROTATION==='balanced'
const policies=['flex','random','explore','combo','rare','survive']
const movement=['casual','touch','orbit','touch','casual']
const list=(key,values)=>process.env[key]?.split(',').map(Number)??values
const stages=Array.from({length:10},(_,c)=>c+1)
function sample(m,d,c,part,i,gear,hero,enhancement){
 const s=m.initial(),pilotLevel=d?15:Math.ceil((c+1)*1.6)
 const cleared=c*m.rules.length+part-1
 Object.assign(s.run,{best:d*m.endStage+cleared,cleared,difficulty:d,pilot:hero})
 m.recruit(s)
 assert(s.characters.includes(m.heroes[hero].name))
 s.seconds=d?4000:(c+1)*400
 s.crew[hero]={lv:pilotLevel,star:d?4:1,awake:d?1:0}
 if(support!=='none'){
  // Three attainable Lv.5 relics (unpromoted) and the complete field tree.
  s.runs=3
  s.tree=m.talents.map(t=>t.max)
  const family={hunt:6,guard:5,flame:0}[support]
  assert(Number.isInteger(family),'Unknown SUPPORT')
  const ids=[0,1,2].map(n=>family*3+n)
  for(const id of ids){
   assert(m.relicOpen(s,id),'Locked relic')
   s.vault[id].lv=5
  }
  assert(m.setRelics(s,'sortie',ids))
 }
 const sets=Math.min(6,c+1+(d?5:1))
 for(let k=0;k<8;k++){
  const id=k*6+(gear==='flame'?0:gear==='mixed'?(k+1)%sets:Math.floor(i/2)%2?(k+1)%sets:0)
  const piece=m.give(s,process.env.FAMILY?m.regular[+process.env.FAMILY][k]:id,rank[d][c])
  assert.equal(m.gear[piece.id].slot,k)
  assert(enhancement>=0&&enhancement<=m.balance.gearCaps[piece.rank])
  piece.lv=enhancement
  s.load[k]=piece.uid
 }
 return s
}
export function runChapters(m,play,samples){
 const part=Number(process.env.PART||30),gear=process.env.LAYOUT||'both'
 const summary=process.argv.includes('--summary')
 const modes=process.env.LEVELS?.split(',')??['stock','reference']
 const seedOffset=Number(process.env.OFFSET||0)
 assert(part>=1&&part<=m.rules.length&&samples>0)
 for(const d of list('DIFFICULTIES',[0,1,2,3,4])){
  for(const chapter of list('CHAPTERS',stages)){
   const c=chapter-1,results=new Map()
   for(let i=0;i<samples;i++){
    // In balanced mode each block of 18 covers all 6 draft styles and
    // 3 movement styles. Rotate pilots across blocks within every cell.
    const block=Math.floor(i/18)
    const rotation=balanced?i%6+Math.floor(i%18/6)+block:i+Math.floor(i/policies.length)
    const hero=Number(process.env.PILOT??(d?rotation%3:c<5?0:rotation%2))
    const style=process.env.POLICY||policies[i%policies.length]
    const move=process.env.MOVE||(balanced?['touch','casual','orbit'][Math.floor(i%18/6)]:movement[i%movement.length])
    const n=seedOffset+i
    const ref=reference[d][c]
    for(const mode of modes){
     const lv=mode==='stock'?0:mode==='half'?Math.floor(ref/2):mode==='reference'?ref:mode==='max'?m.balance.gearCaps[rank[d][c]]:Number(mode)
     const build=()=>sample(m,d,c,part,i,gear,hero,lv)
     const r=play(hero,lv,n,build,player(m,style,n+42,move))
     const row={d,chapter,part,hero,style,move,seed:n+42,mode,lv,rank:rank[d][c],
      t:r.t,won:r.won,finish:r.finish,full:r.maxAtBoss===3,reached:r.reachedBoss,fullAt:r.fullAt,
      remaining:r.remaining,cuts:r.cuts,casts:r.casts,impact:r.lastCause,expired:r.expired,
      contact:r.bossHits,health:r.bossEntry,route:r.routes,hpAt60:r.hpAt60,openings:r.openings}
     if(!summary)console.log(JSON.stringify(row))
     else{
      const totals=results.get(mode)??{d,chapter,part,mode,lv,rank:rank[d][c],runs:0,full:0,reached:0,wins:0,expired:0}
      totals.runs++;totals.full+=+row.full;totals.reached+=+row.reached
      totals.wins+=+row.won;totals.expired+=+row.expired
      results.set(mode,totals)
     }
    }
   }
   for(const total of results.values())console.log(JSON.stringify(total))
  }
 }
}
