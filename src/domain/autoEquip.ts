import {basePower} from './campaign'
import {calc,gear,type Profile} from '../meta'

// Score complete loadouts so that replacing a piece cannot silently lose a stronger set bonus.
export function autoEquip(s:Profile,hero:number){
 const load=s.load.slice()
 const score=()=>basePower(s.run,calc({...s,load},hero),s.up)
 const before=score()
 let best=before
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<load.length;i++){
   let chosen=load[i]
   const candidates=new Map<number,typeof s.bag[number]>()
   for(const g of s.bag){
    if(gear[g.id].slot!==i)continue
    const prev=candidates.get(g.id)
    if(!prev||g.rank*.22+g.lv*.09>prev.rank*.22+prev.lv*.09)candidates.set(g.id,g)
   }
   for(const g of candidates.values()){
    load[i]=g.uid
    const next=score()
    if(next>best){best=next;chosen=g.uid}
   }
   load[i]=chosen
  }
 }
 s.load=load
 return best-before
}
