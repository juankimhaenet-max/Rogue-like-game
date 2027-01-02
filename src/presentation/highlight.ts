import {colors,gear,grades,heroes,slots,type Profile} from '../meta'
import type {Prize} from '../application/relicDraw'
import {drawConfig as config,moveCatalog,type DrawItem,type Pool} from '../domain/summons'
import {gearImpact,starImpact} from '../domain/spotlight'
import {effectText,levelOf,progressOf,relicBand,relicForce} from '../domain/relics'
import relics from '../data/relics.json'
import {exhibit} from './relicExhibit'

// A receipt describes one committed purchase. Rank the visible cards without
// moving their DOM indices, so tapping always opens the original reward.
type Impact={title:string,tag:string,score:number,tier:number,art:string,tone:string,change:string,note:string}
function select(a:Impact[]){
 const winner=a.reduce((best,x,i)=>x.score>a[best].score?i:best,0)
 const {title,tag,tier,tone,change,note,art}=a[winner]
 const single=a.length===1
 const html=`<button type="button" class="star-prize" data-star-index="${winner}" data-tier="${tier}" style="--lit:${tone}" aria-label="${title} · ${change} · ${note}">
   <div class="star-art">${art}</div><div class="star-copy">
    <small>${tag}</small><b>${title}</b><strong>${change}</strong><em>${note}</em></div>
  </button>`
 return {html,winner,single,tier}
}
const raise=(prev:number,next:number)=>prev+'% → '+next+'%'
const payback=(n:number)=>({score:-1,tier:0,tag:'최고 단계 중복',change:'레드다이아 +'+n,note:'환급액을 잔액에 반영했어요',tone:'#ff97b2'})
export function starRelic(prizes:Prize[]){
 return select(prizes.map(p=>{
  const r=relics[p.id],grade=['S','SR','SSR','L'].indexOf(r.grade)
  const group=prizes.filter(g=>g.id===p.id)
  const now=group[group.length-1],before=levelOf(group[0].before)
  const {left,maxed}=progressOf(now.copies)
  const grew=now.level>before
  return {art:exhibit(p.id),tone:relicBand(p.id).color,title:r.short,
   tier:grade,score:grade*10+Number(p.advanced)*4+Number(!p.before)*2,
   tag:r.grade+'　'+(!before?'첫 획득':grew?'단계 상승':'수집 진척')+(group.length>1?'　×'+group.length:''),
   change:grew?'최종 피해 '+raise(relicForce(p.id,before),relicForce(p.id,now.level)):now.level+'단계 · 다음까지 '+left+'개',
   note:effectText(p.id,now.level)+(maxed?' · 최고 단계':grew?' · 자동 적용':' · 누적 '+now.copies+'개'),
   ...(p.refund?payback(p.refund):{})}
 }))
}
import {commonSkills} from '../domain/sharedSkills'
import {commonTier} from './sharedView'
export function starRoll(s:Profile,k:Pool,items:DrawItem[],art:(p:DrawItem)=>string,wait:(id:number)=>string){
 return select(items.map(p=>{
  const {id,level}=p
  const group=items.filter(x=>x.id===id)
  const first=group[0],last=group[group.length-1]
  const base={art:art(p),...(p.refund?payback(p.refund):{})}
  if(k==='crew'){
   const joined=first.level===1,bonus=config.crew.impact[id]
   const prev=starImpact(id,first.level-1),next=starImpact(id,last.level)
   return {title:heroes[id].name,tone:heroes[id].color,score:id*10+Number(joined)*5,tier:id===2?3:id===1?2:1,
    tag:(joined?'새 대원 합류':'승성')+'　★'+last.level,
    change:joined?'전 대원 최종 피해 +'+bonus+'%':'개인 최종 피해 '+raise(prev,next),
    note:joined?'로비 · 직접 전투 적용'+(next?' · 선택 시 추가 +'+next+'%':''):
     heroes[id].name+(s.run.pilot===id?' 전투 중 적용':' 선택 시 적용')+' · ★'+(first.level-1)+' → ★'+last.level,
    ...base}
  }
  if(k==='shared'){
   const m=commonSkills[id]
   return {title:m.name,tone:colors[m.rarity],tier:commonTier(id),score:commonTier(id)*100+id,
    tag:m.tier+' · 공용 스킬 해금',change:m.evolution+' 외 진화 2종',
    note:'다음 전투부터 선택 가능 · '+m.tag,...base}
  }
  if(k==='skill'){
   const {hero,name,color}=moveCatalog[id],gate=wait(id),bonus=config.skill.damage
   const prev=first.overclock?first.previous!:first.level-1
   const added=last.level-prev
   return {title:name,tone:p.overclock?'#ffd366':color,tier:p.overclock?3:last.level===config.skill.maxLevel?2:1,
    score:Number(!!p.overclock)*100+added*3+Number(!gate),
    tag:(p.overclock?'오버클럭':'자동 스킬')+'　+'+added+(group.length>1?' 합계':''),
    change:'스킬 피해 '+raise(prev*bonus,last.level*bonus),
    note:gate?'해금 대기 · '+gate:heroes[hero].name+(s.run.pilot===hero?' · 로비 자동 적용':' 선택 시 로비 적용'),...base}
  }
  const g=gear[id],old=s.bag.find(x=>x.uid===s.load[g.slot]),prev=old?gearImpact(old.rank):0
  return {title:g.name,tier:level-1,score:level*10+gearImpact(level)-prev,tone:colors[level],
   tag:grades[level]+'　'+slots[g.slot]+' · 가방 지급',change:'부위 최종 피해 '+raise(prev,gearImpact(level)),
   note:old&&old.uid===p.uid?'장착 중':old?'현재 장비와 교체 시':'빈 부위에 장착 시 적용',...base}
 }))
}

export function connectHighlight(root:HTMLElement,tile:string){
 const focus=root.querySelector<HTMLButtonElement>('[data-star-index]')
 if(!focus)return
 const target=root.querySelectorAll<HTMLButtonElement>(tile)[Number(focus.dataset.starIndex)]
 if(!target)return
 target.classList.add('featured-pick')
 focus.onclick=()=>{if(focus.isConnected)target.click()}
}
