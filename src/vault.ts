import {rewardMoment} from './presentation/celebrations'
import {celebrate,amber} from './presentation/feedback'
import {menuHeader,payout} from './presentation/menuHeader'
import {badge} from './ability'
import {relics,grades,statNames,relic,colors,type Profile} from './meta'
import './vault.css'

// Individual cell bounds account for the different widths of each illustration.
const rows=[0,245,486,715,930,1145]
const cuts=[[0,254,463,688,912,1148,1374],[0,236,494,690,907,1129,1374],[0,240,470,661,896,1146,1374],[0,224,447,669,902,1146,1374],[0,224,440,677,901,1129,1374]]
export function glyph(i:number){
 const r=Math.floor(i/6),k=i%6,x=cuts[r][k],y=rows[r],w=cuts[r][k+1]-x,h=rows[r+1]-y
 return badge('keepsake',1374,1145,x,y,w,h)
}

import {lockIcon} from './presentation/autoArt'
import {relicText} from './presentation/relicText'
import {collectionScale,relicQuote,setRelics,resonance,sockets,families,groupOf,builds,suggest,type RelicMode} from './domain/relics'
import {gates,relicOpen,routeHint,stageName} from './domain/progression'

export function readyRelic(s:Profile){
 return s.alloy>=3?s.vault.findIndex((v,i)=>!v.lv&&relicOpen(s,i)):-1
}
const guide=(group:number)=>routeHint(gates.relics[group],gates.relicSeconds[group])
const label=(mode:RelicMode)=>mode==='auto'?'로비':'전투'

const lastSelection=new WeakMap<Profile,{mode:RelicMode,id:number}>()
import type {Goal} from './domain/shopPlan'
export function vault(s:Profile,save:()=>void,ask:(g:Goal)=>void,play:()=>void,lobby:()=>void){
 const panel=document.querySelector('section')!
 panel.hidden=false;panel.className='vault rush-panel'
 const last=lastSelection.get(s)
 let mode:RelicMode=last?.mode??'auto',id=last?.id??s.focusRelic,preview=-1,swap=false,notice='',key='',filter=0,bulk=false
 let first=!s.vault.some(v=>v.lv)
 if(first)id=0
 const canUpgrade=(i:number)=>!!s.vault[i].lv&&(relicQuote(s,i).can||canRank(i))
 const canRank=(i:number)=>s.vault[i].rank<4&&s.gold>=50&&s.alloy>=4&&s.core>=1
 const matches=(i:number)=>filter===0||(filter===1?!!s.vault[i].lv:canUpgrade(i))
 function state(){
  const fee=relicQuote(s,id,bulk)
  return [first?s.run.best:0,fee.target,fee.can,...s.vault.map((_,i)=>canUpgrade(i)),s.gold>=50&&s.alloy>=4&&s.core>=1,...families.map((_,i)=>relicOpen(s,i*3))].join('/')
 }
 function draw(jump=false){
  lastSelection.set(s,{mode,id})
  const prev=panel.querySelector('.relic-list')?.scrollTop||0
  const ids=sockets(s,mode),pair=resonance(ids),n=label(mode),val=s.vault[id],f=groupOf(id),d=relics[id],set=families[f],count=ids.filter(i=>groupOf(i)===f).length
  const cell=(i:number)=>{
   const v=s.vault[i],on=ids.includes(i),locked=!relicOpen(s,i)
   return '<button data-relic="'+i+'" aria-label="'+relics[i].name+' · '+(on?n+' 장착 중':locked?guide(groupOf(i)):v.lv?'Lv.'+v.lv:'복원 가능')+'" class="relic-cell'+(i===id&&preview<0?' current':'')+(locked?' sealed':!v.lv?' unknown':'')+'" style="--tone:'+colors[relics[i].grade]+'">'+
   glyph(i)+(locked?'<i>'+lockIcon+'</i>':on?'<i>✓</i>':'')+'<b>'+relics[i].name+'</b><small>'+(v.lv?'Lv.'+v.lv+(v.rank?' ★'+v.rank:''):locked?'미해금':'복원')+'</small></button>'
  }
  const slot=(i:number|undefined,k:number)=>i===undefined?
   '<button class="relic-slot empty" data-empty="'+k+'" aria-label="빈 슬롯 '+(k+1)+'">＋</button>':
   '<button class="relic-slot" data-relic="'+i+'" aria-label="'+relics[i].name+' 상세">'+glyph(i)+'<b>'+relics[i].name+'</b></button>'
  const picks=()=>'<div class="relic-types">'+builds.map((b,i)=>'<button data-build="'+i+'" aria-pressed="'+(preview===i)+'">'+b.name+'</button>').join('')+'</div>'
  const itemText=id===24&&mode==='sortie'?'20마리 처치마다 체력 회복':set.items[id%3]
  const info=()=>{
   if(preview>=0){
    const {ids:chosen,goal,filled}=suggest(s,preview,mode)
    const missing=goal!==undefined
    const same=chosen.length===ids.length&&chosen.every(i=>ids.includes(i))
    return picks()+'<div class="relic-rec"><b>'+(filled?'보유 유물 '+filled+'개로 빈칸 보완':builds[preview].desc)+'</b><button data-close>닫기</button></div>'+
    '<div class="relic-preview">'+(chosen.map(i=>glyph(i)+relics[i].name).join(' ')||'추천 유물을 먼저 복원하세요.')+'</div>'+
    (missing?'<button data-relic="'+goal+'" class="relic-goal">다음 목표　'+relics[goal].name+' · '+(relicOpen(s,goal)?'복원 가능':guide(groupOf(goal)))+' ›</button>':'')+
    '<button class="primary" data-apply '+(!chosen.length||same?'disabled':'')+'>'+(same&&chosen.length?'적용 중':n+' 조합 교체 · '+chosen.length+'/3')+'</button>'
   }
   if(swap)return '<b>'+(val.lv?'':('복원 · 다이아 3개<br>'))+d.name+'와 바꿀 '+n+' 유물을 고르세요</b><div class="relic-swap">'+ids.map(i=>'<button data-change="'+i+'">'+glyph(i)+relics[i].name+'</button>').join('')+'</div><button data-close>취소</button>'
   const fee=relicQuote(s,id,bulk),owned=!!val.lv,on=ids.includes(id),max=val.lv>=5
   const nextRank=max?Math.min(4,val.rank+1):val.rank
   const [key,base]=Object.entries(d.own)[0],unit=statNames[key].endsWith('%')?'%':''
   const passive=(l:number,r:number)=>'+'+Number((base!*collectionScale(l,r)).toFixed(2))+unit
   const stats=relicText(id,val.lv,val.rank,fee.target,nextRank)
   const gain=statNames[key].replace('%','')+' '+passive(val.lv,val.rank)+(owned&&(!max||val.rank<4)?' → '+passive(fee.target,nextRank):'')
   const modeToggle=owned&&!max?'<button data-bulk aria-pressed="'+bulk+'" aria-label="강화 수량 변경">'+(bulk?'최대':'+1')+' ↻</button>':''
   const button=(k:string,t:string,disabled:boolean,cls='')=>'<button class="'+cls+'" data-do="'+k+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
   const askLevel=relicOpen(s,id)&&!max&&!fee.can
   const askRank=relicOpen(s,id)&&owned&&val.rank<4&&!canRank(id)
   const help=askLevel||askRank?'<button class="relic-funds" data-fund="'+(askLevel?'level':'rank')+'" aria-haspopup="dialog">재화 얻기 ›</button>':''
   return `<div class="relic-heading">${glyph(id)}<div><b>${d.name} <em>${owned?'Lv.'+val.lv+' ★'+val.rank:grades[d.grade]}</em></b><small>${itemText}</small></div>${help}${modeToggle}</div>
   <div class="relic-facts">${max&&val.rank<4?'승급 후':'장착'}　${stats}<br>로비 보유　${gain}</div>
   <div class="relic-duo ${count>=2?'active':''}">${set.name} ${Math.min(2,count)}/2　${set.text}</div>
   ${!relicOpen(s,id)?'<div class="relic-lock">'+lockIcon+guide(f)+'<button data-play>전투 시작</button></div>':
   '<div class="relic-actions">'+
    button(owned&&bulk?'max':'lv',max?'Lv.5 완료':(owned?bulk?'Lv.'+fee.target+' 강화':'강화':'복원')+'<span class="pay-row">'+payout(fee.gold,fee.blue,0)+'</span>',!fee.can)+
    (owned?button('rank',val.rank>=4?'★4 완료':'승급 ★'+(val.rank+1)+'<span class="pay-row">'+payout(50,4,1)+'</span>',!canRank(id))+
    button('equip',n+' '+(on?'해제':ids.length===3?'교체':'장착'),false,on?'':'primary'):button('restoreEquip','복원 + '+n+(ids.length<3?' 장착':' 교체')+'<span class="pay-row">'+payout(fee.gold,fee.blue,0)+'</span>',!fee.can,'primary'))+'</div>'}`
  }
  first=first&&!s.vault.some(v=>v.lv)
  const gate=gates.relics[0],seconds=gates.relicSeconds[0],available=relicOpen(s,0)
  const starter=first?`<div class="relic-list first-relic">
   <div class="relic-invitation">
    ${glyph(0)}<small>${available?'복원 가능 · 다이아 3개':'첫 유물 · 하나만 달성해도 해금'}</small>
    <h3>${d.name}</h3><p>${itemText}</p>
    <div class="first-routes"><button data-home><b>로비 ${stageName(gate)} 돌파</b>
     <progress value="${s.run.best}" max="${gate}"></progress><span>${Math.min(s.run.best,gate)} / ${gate}구역</span></button>
     <button data-play aria-label="누적 생존 도전"><b>전투 누적 ${seconds}초</b><progress value="${s.seconds}" max="${seconds}"></progress>
     <span>${Math.min(seconds,Math.floor(s.seconds))} / ${seconds}초</span></button></div>
    ${available?'':'<button class="primary" data-play>전투 시작</button>'}
    <button data-all>유물 전체 보기 · ${relics.length}종 ›</button>
   </div></div>`:''
  panel.innerHTML=`<article>
  ${menuHeader('vault','유물','수집 '+s.vault.filter(v=>v.lv).length+' / '+relics.length,s)}
  <nav><button data-mode="auto" aria-pressed="${mode==='auto'}">로비 장착 ${s.active.length}/3</button><button data-mode="sortie" aria-pressed="${mode==='sortie'}">전투 장착 ${s.fieldRelics.length}/3</button></nav>
  ${first?starter:`<div class="relic-deck">
   <div class="relic-slots">${[0,1,2].map(k=>slot(ids[k],k)).join('')}</div>
   <div class="relic-hint">${pair>=0?'◆ '+families[pair].name+' · '+families[pair].text:mode==='auto'?'같은 세트 2개를 장착하면 추가 효과 발동':'로비와 따로 저장돼요. 장착한 유물과 세트만 적용'}</div>
  </div>
  <div class="relic-builds">${['전체','보유 '+s.vault.filter(v=>v.lv).length,'강화 가능'].map((n,i)=>'<button data-filter="'+i+'" aria-pressed="'+(preview<0&&filter===i)+'">'+n+'</button>').join('')}<button data-build="0" aria-pressed="${preview>=0}">추천 조합</button></div>
  <div class="relic-list">${families.map((a,j)=>{
   const found=[j*3,j*3+1,j*3+2].filter(matches)
   return !found.length?'':'<div class="relic-group"><div><b>'+a.name+'</b><small>'+(relicOpen(s,j*3)?a.text:guide(j))+'</small></div>'+found.map(cell).join('')+'</div>'
  }).join('')||'<div class="relic-none">'+(filter===1?'복원한 유물이 없어요.<br>전체 목록에서 첫 유물을 복원하세요.':'지금 강화할 수 있는 유물이 없어요.<br>업적에서 골드와 다이아를 모아 보세요.')+'<button data-filter="0">전체 보기</button></div>'}</div>
  `}
  ${first&&!available?'':`<div class="relic-info">${info()}<div class="relic-notice" role="status">${notice}</div></div>`}
  </article>`
  const list=panel.querySelector<HTMLElement>('.relic-list')!
  list.scrollTop=prev
  if(jump){
   const target=list.querySelector<HTMLElement>('.current')?.closest<HTMLElement>('.relic-group')
   if(target){
    const {top,bottom}=target.getBoundingClientRect(),box=list.getBoundingClientRect()
    if(top<box.top||bottom>box.bottom)list.scrollTop+=(top-box.top)*list.offsetWidth/box.width
   }
  }
  panel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
   const data=b.dataset
   notice=''
   if(data.all!==undefined){first=false;draw(true);return}
   if(data.home!==undefined){lobby();return}
   if(data.play!==undefined){play();return}
   if(data.fund){
    const rank=data.fund==='rank',fee=relicQuote(s,id,bulk)
    ask({screen:'vault',title:relics[id].name+(rank?' ★'+(s.vault[id].rank+1):' Lv.'+fee.target),
     cost:rank?{gold:50,blue:4,red:1}:{gold:fee.gold,blue:fee.blue,red:0}})
    return
   }
   if(data.bulk!==undefined){bulk=!bulk;draw();return}
   if(data.filter){
    filter=Number(data.filter);preview=-1;swap=false
    if(!matches(id)){const first=s.vault.findIndex((_,i)=>matches(i));if(first>=0)id=first}
    draw(true);return
   }
   if(data.mode){mode=data.mode==='auto'?'auto':'sortie';preview=-1;swap=false;id=sockets(s,mode)[0]??id;if(!matches(id))filter=0;draw(true);return}
   if(data.build){preview=Number(data.build);swap=false;draw();return}
   if(data.close!==undefined){preview=-1;swap=false;draw();return}
   if(data.empty||data.relic){
    const empty=s.vault.findIndex((v,i)=>v.lv&&!ids.includes(i))
    const available=s.vault.findIndex((v,i)=>!v.lv&&relicOpen(s,i))
    id=data.relic?Number(data.relic):empty>=0?empty:available>=0?available:id
    preview=-1;swap=false;if(!matches(id))filter=0
    if(data.empty)notice=empty>=0?'장착할 유물을 선택하세요.':'유물을 복원한 뒤 장착하세요.'
    draw(true);return
   }
   const prevLv=val.lv,prevRank=val.rank
   if(data.apply!==undefined){
    const chosen=suggest(s,preview,mode).ids
    if(!chosen.length||!setRelics(s,mode,chosen))return
    id=chosen[0];notice=n+'에 '+builds[preview].name+' 조합 적용';preview=-1
   }else if(data.change){
    const removed=Number(data.change)
    if(!val.lv){if(!relic(s,id,'restoreEquip',mode,removed))return}
    else if(!setRelics(s,mode,ids.map(i=>i===removed?id:i)))return
    swap=false;notice=n+'에 '+d.name+' 장착'
   }else if(data.do){
    if((data.do==='equip'||data.do==='restoreEquip')&&!ids.includes(id)&&ids.length===3){swap=true;draw();return}
    if(!relic(s,id,data.do,mode))return
    notice=data.do==='restoreEquip'?d.name+' 복원 · '+n+' 장착 완료':data.do==='equip'?d.name+' '+n+' '+(ids.includes(id)?'장착':'해제'):data.do==='rank'?d.name+' ★'+val.rank+' 달성':val.lv===1?d.name+' 복원 완료 · '+n+'에 장착해 보세요':d.name+' Lv.'+val.lv+' 달성'
   }else return
   s.focusRelic=id
   save();draw(false)
   const slot=panel.querySelector('.relic-slot[data-relic="'+id+'"]')
   const label=data.do==='rank'?'★ '+val.rank:data.do==='lv'||data.do==='max'?'Lv.'+val.lv:''
   celebrate(slot||panel.querySelector('.relic-info .relic-heading'),label,amber)
   const rankUp=val.rank>prevRank,restored=!prevLv&&val.lv>0
   if(data.apply===undefined&&(rankUp||restored||Math.floor(val.lv/5)>Math.floor(prevLv/5))){
    rewardMoment({key:'relic',title:rankUp?'유물 승급 ★'+val.rank:restored?'유물 복원!':'유물 Lv.'+val.lv,
     tone:colors[d.grade],art:glyph(id),detail:d.name,size:rankUp?2:1})
   }
  })
  key=state()
 }
 draw(true)
 return ()=>{if(key!==state())draw()}
}
