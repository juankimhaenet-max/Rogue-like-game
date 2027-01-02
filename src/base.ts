import {byteSize,capacityHint,encode} from './infrastructure/profileCodec'
import {readiness} from './presentation/bossReadiness'
import {bossRules} from './domain/sortieBoss'
import {rewardMoment} from './presentation/celebrations'
import {celebrate,aqua,pink} from './presentation/feedback'
import {pop} from './presentation/motion'
import {attachReport,menuHeader,amount} from './presentation/menuHeader'
import {canInvest,routeHint,gates} from './domain/progression'
import {decision} from './presentation/decision'
import {inspectGear} from './presentation/gearCompare'
import {stockCard} from './presentation/gearDeck'
import {showGearSpecs} from './presentation/gearSpecs'
import {openBlacksmith,smithMark,tuningLabel} from './presentation/blacksmith'
import {lobbyIcon} from './presentation/lobbyArt'
import {bagMark,equipMark} from './presentation/rushGlyphs'
import {cue} from './presentation/audio'
import {crewDialog} from './presentation/crewSheet'
import {gearTile,signalText,setMark} from './presentation/gearMarks'
import {dot} from './presentation/actionDots'
import {arrange,defaultView,equipPlan,compareItems,sortNames,recommendedGear} from './domain/autoEquip'
import {changes,comparison,orderMark} from './presentation/gearStudio'
import {level,rules} from './domain/campaign'
import {regular} from './domain/gearCatalog'
import {dropWait} from './application/expedition'
import {skillText} from './presentation/skillText'
import {ability} from './ability'
import {gearArt} from './gearArt'
import * as M from './meta'
import {dress,gearPortrait} from './render'
import {wardrobe} from './presentation/wardrobe'
const {gear,grades,slots,sets,fmt,heroes,balance}=M

export function describe(i:number,rank=0){
 return skillText(i,rank+1,balance.sortie.cap)
}
import type {Goal} from './domain/shopPlan'
export const baseView=()=>({...defaultView(),scroll:0})
type BaseOptions={tab:number,view:ReturnType<typeof baseView>,onTab:(id:number)=>void,skillsHome:(shared?:boolean)=>void,ask:(g:Goal)=>void,resume?:number,showTuning?:boolean,report?:()=>void,draw?:()=>void}
export function base(s:M.Profile,hero:number,select:(i:number)=>void,save:()=>boolean,launch:()=>void,options:BaseOptions){
 const {tab,onTab,skillsHome,ask,resume,report}=options
 const panel=document.querySelector('section')!
 const target=tab===0?s.bag.find(g=>g.uid===resume):undefined
 let uid:number|undefined=target?.uid,notice=''
 const view=options.view
 let undo:{load:number[],applied:string}|undefined
 let updateDialog:(()=>boolean)|undefined
 const title=()=>tab===4?'특성':'장비 <i>/</i> 튜닝'
 // Keep the comparison sheet and bag position stable during lobby combat.
 const inventoryState=()=>tab===4?[canInvest(s),Math.floor(s.gold/100)].join('/'):[s.next,s.core,s.run.best,s.run.difficulty,Math.floor(s.run.cleared/rules.length),s.armory.parts,level(s.run)].join('/')
 function dropHint(){
  const left=dropWait(s)
  return '로비 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' 후 · 전투 30초 생존'
 }
 let state=''
 let outfitView:{load:number[],power:number,set:number}|undefined
 function inspect(g:M.Gear,stack:M.Gear[]=[g]){
  uid=g.uid
  const unread=stack.filter(x=>x.fresh)
  if(unread.length){
   for(const x of unread)x.fresh=false
   if(!save())for(const x of unread)x.fresh=true
  }
  render()
  return inspectGear(s,hero,g,save,(msg,set)=>{
   notice=msg
   if(set!==undefined){view.set=set;view.slot=view.rank=-1;view.hideWorn=false;uid=undefined}
   render(set===undefined)
  })
 }
 function smith(initial?:M.Gear){
  updateDialog=openBlacksmith(s,{initial,save,ask,change:(msg,piece)=>{
   notice=msg
   if(piece)uid=piece.uid
   render()
  }})
  return 'exit'
 }
 function render(keep=true){
 onTab(tab)
 const scroll=keep?(panel.querySelector('.catalog')?.scrollTop??view.scroll):0
 panel.hidden=false;panel.className=tab===0?'base gear-screen':'base'
 panel.classList.add('rush-panel')
 panel.classList.toggle('bag-expanded',tab===0&&view.expanded)
 panel.dataset.room=String(tab)
 const skillSection=tab===4
 const caption=skillSection?'특성 투자 '+s.tree.reduce((a,n)=>a+n,0)+'회':'보유 장비 '+s.bag.length+'개'
 panel.innerHTML='<article>'+menuHeader(skillSection?'skills':'equipment',title(),caption,skillSection?s:undefined)+(skillSection?'<nav></nav>':'')+'<div class="columns"><div class="catalog"></div><div class="detail"></div></div><div class="note" role="status"></div></article>'
 attachReport(panel,report)
 const el=(name:string)=>panel.querySelector<HTMLElement>(name)!
 const list=el('.catalog'),side=el('.detail')
 const confirmBuild=(title:string,message:string,action:string,run:()=>string|false)=>{
  decision(tab===4?'bolt':'bag',title,message,action,()=>{
   const result=run()
   notice=result||'보유 재화와 장비를 다시 확인하세요.'
   if(result)save()
   render()
  })
  return 'exit'
 }
 const text=(t:string,parent=side)=>{const p=document.createElement('div');p.innerHTML=t;parent.append(p);return p}
 const btn=(label:string,fn:()=>unknown,where:HTMLElement=side,disabled=false,on=false)=>{
 const b=document.createElement('button');b.innerHTML=label;b.disabled=disabled;if(on)b.className='selected'
 b.onclick=()=>{notice='';const a=fn();if(a==='exit')return
 if(typeof a==='string')notice=a
 if(a===false)notice='재료 또는 해금 조건을 확인하세요.'
 save();render(where!==el('nav')&&!where.matches('.gear-bar,.outfit'))
 if(typeof a!=='string')return
 if(b.dataset.talent)celebrate(panel.querySelector('[data-talent="'+b.dataset.talent+'"] .ability'),s.tree[Number(b.dataset.talent)]+'단계',aqua)
 }
 where.append(b);return b}
 if(skillSection){
  btn('자동 스킬',()=>{skillsHome();return 'exit'},el('nav'))
  btn('공용 스킬',()=>{skillsHome(true);return 'exit'},el('nav'))
  btn('전투 특성',()=> 'exit',el('nav'),false,true).setAttribute('aria-current','page')
  el('.note').textContent=notice||(canInvest(s)?'같은 계열의 앞 특성을 먼저 강화하세요.':routeHint(gates.talent,60)+' + 전투 1회 정산')
 }
 const spareBySlot=new Map<number,number>()
 for(const g of s.bag)if(M.spare(s,g)){
  const key=g.rank*slots.length+gear[g.id].slot
  spareBySlot.set(key,(spareBySlot.get(key)||0)+1)
 }
 const available=(g:M.Gear)=>(spareBySlot.get(g.rank*slots.length+gear[g.id].slot)||0)+Number(!M.spare(s,g))
 const forge=(g:M.Gear)=>g.rank<M.maxRank&&!g.lock&&available(g)>=rules.fusion[g.rank]
 if(tab===0){
 dress(s)
 if(uid!==undefined&&!s.bag.some(x=>x.uid===uid))uid=undefined
 const {current,swap}=compareItems(s,hero)
 el('.note').classList.toggle('empty-hint',!notice)
 el('.note').textContent=notice||'빈 부위를 누르면 해당 장비만 볼 수 있어요.'
 const outfit=document.createElement('div');outfit.className='outfit gear-deck'
 el('.columns').before(outfit)
 const bar=btn('<b>'+lobbyIcon('cross')+'<span><small>기본 전투력</small>'+amount(current.power)+'</span></b>'+readiness(bossRules(s)),()=>showGearSpecs(s,hero),outfit)
 bar.className='gear-bar'
 bar.setAttribute('aria-haspopup','dialog')
 bar.setAttribute('aria-label','기본 전투력 '+current.power.toLocaleString('ko-KR')+' · 상세 스펙')
 bar.title='상세 스펙 보기'
 outfit.insertAdjacentHTML('beforeend',stockCard(s))
 const work=btn('<span>'+smithMark()+tuningLabel+'</span><small aria-hidden="true">강화 · 합성 · 분해</small>',()=>smith(s.bag.find(g=>g.uid===uid)),outfit)
 work.className='smith-open'
 work.setAttribute('aria-haspopup','dialog')
 work.setAttribute('aria-description','강화 · 합성 · 분해')
 const {gain,pieces:better}=recommendedGear(s,hero)
 {
 const style=wardrobe(s,hero)
 const avatar=btn(`<div class="pilot-zone" data-outfit="${style.rank}" style="--style-color:${M.colors[style.rank]}">
  <div class="style-tag"><strong>${style.code}</strong>${style.name}</div>
  <img alt="${heroes[hero].name} · ${style.name}" src="${gearPortrait(hero)}"></div><b>${heroes[hero].name}<i>${heroes[hero].job}</i><span aria-hidden="true">Lv.${s.crew[hero].lv} ›</span></b>`,()=>{
  updateDialog=crewDialog(s,hero,(i,msg)=>{
   if(i!==hero)select(i)
   hero=i;notice=msg;save();render()
  },hero,options.draw)
  return 'exit'
 },outfit)
 avatar.className='gear-hero'
 avatar.setAttribute('aria-label','대원')
 avatar.setAttribute('aria-description',heroes[hero].name+' · '+heroes[hero].job+' Lv.'+s.crew[hero].lv+' · '+grades[style.rank]+' 의상 '+style.name+' · 선택과 성장')
 avatar.setAttribute('aria-haspopup','dialog')
 s.load.forEach((u,i)=>{
 const g=s.bag.find(x=>x.uid===u)
 const b=btn(g?gearTile(g,0,true):'<div class="vacant">'+gearArt(regular[0][i])+'</div>'+slots[i],()=>{
 if(g)return inspect(g)
 view.slot=i;view.rank=view.set=-1;uid=undefined
 },outfit,false,!!u&&uid===u)
 b.dataset.wear=String(i)
 b.style.gridArea=(1+Math.floor(i/2))+' / '+(i%2+1)
 if(g?.fresh)dot(b,'새로 획득한 장비')
 if(!g)b.className='empty'
 else b.setAttribute('aria-label',gear[g.id].name+' '+grades[g.rank]+' +'+g.lv+' '+sets[gear[g.id].set].name+' 착용 중')
 })
 }
 {
 const last=outfitView
 outfitView={load:s.load.slice(),power:current.power,set:current.set}
 if(last&&current.set>=0&&last.set!==current.set){
  const suit=sets[current.set]
  rewardMoment({key:'outfit',title:'세트 완성!',detail:suit.name+' · '+suit.title,art:setMark(current.set),size:2})
 }
 if(last){
  let count=0
  s.load.forEach((id,i)=>{
   if(id!==last.load[i])pop(panel.querySelector('[data-wear="'+i+'"]'),1.12,40*count++)
  })
  const diff=outfitView.power-last.power
  if(count)cue('equip',.44,.2,diff>=0?1.05:.87)
  if(count>1&&diff>0)rewardMoment({key:'equip',title:'전투력 +'+diff.toLocaleString('ko-KR'),detail:'장비 '+count+'개 교체',art:lobbyIcon('cross'),tone:aqua,size:0})
  if(count)celebrate(bar.querySelector('b'),diff?'전투력 '+(diff>0?'+':'')+diff.toLocaleString('ko-KR'):'교체 완료',diff<0?pink:aqua)
 }
 const order=document.createElement('div')
 order.className='bag-order'
 order.setAttribute('role','group')
 order.setAttribute('aria-label','가방 정렬')
 list.before(order)
 for(const mode of [5,1,3,0]){
  const active=view.sort===mode
  const arrow=(mode===5||mode===3)!==view.reverse?'↑':'↓'
  const control=btn(orderMark(mode)+sortNames[mode]+(active?'<i aria-hidden="true">'+arrow+'</i>':''),()=>{
   view.reverse=active&&!view.reverse;view.sort=mode;uid=undefined;render(false)
   return 'exit'
  },order)
  control.dataset.mode=String(mode)
  control.setAttribute('aria-pressed',String(active))
  control.setAttribute('aria-label',sortNames[mode])
  control.setAttribute('aria-description',active?(arrow==='↓'?'내림차순':'오름차순')+' · 다시 누르면 역순':'눌러서 정렬')
 }
 const scoped=view.slot>=0?slots[view.slot]:view.set>=0?sets[view.set].name:''
 if(scoped){
  const clear=btn(scoped+' ×',()=>{view.slot=view.set=-1;uid=undefined;render(false);return 'exit'},order)
  clear.className='clear-scope'
  clear.setAttribute('aria-label',scoped+' 필터 해제')
 }
 const inv=arrange(s,view,forge,swap)
 const summary=sortNames[view.sort]+(view.reverse?' ↑':'')+' · '+inv.length+'개'+(view.hideWorn?' · 장착 숨김':'')
 if(!notice&&s.bag.length){
  const warning=s.bag.length>=20000?capacityHint(byteSize(encode(s))):''
  el('.note').textContent=warning||summary+'　/　장비를 눌러 비교'
 }

 const grid=text('',list);grid.className='gear-grid'
 const piles=new Map<string,M.Gear[]>()
 for(const g of inv){
 const key=!M.spare(s,g)?'u'+g.uid:g.id+'-'+g.rank
 const stack=piles.get(key)
 if(stack)stack.push(g);else piles.set(key,[g])
 }
 for(const stack of piles.values()){
 const g=stack.find(x=>x.uid===uid)||stack[0]
 const tag=s.load.includes(g.uid)?'장착':g.lock?'잠금':forge(g)?'합성':''
 const flag=tag==='잠금'||(tag==='합성'&&view.sort===6)
 const change=swap(g),worn=tag==='장착'
 const b=btn(gearTile(g,change,worn)+(stack.length>1?'<b class="stack-count">×'+stack.length+'</b>':'')+
   (flag?'<em data-flag="'+tag+'">'+(tag==='잠금'?'잠':tag)+'</em>':''),()=>inspect(g,stack),grid,false,g.uid===uid)
 const label=gear[g.id].name+' '+grades[g.rank]+' +'+g.lv+' '+sets[gear[g.id].set].name+' '+signalText(change,worn)+' '+(worn?'':tag)+(stack.length>1?' '+stack.length+'개':'')
 b.setAttribute('aria-label',label)
 b.title=label
 if(stack.some(x=>x.fresh))dot(b,'새로 획득한 장비')
 }
 if(!inv.length){
  const empty=text(lobbyIcon('bag')+'<div><b>'+(s.bag.length?'해당 장비가 없어요':'첫 장비를 모아 보세요')+'</b><br>'+(s.bag.length?'다른 부위를 선택해 보세요':'<div class="next-drop">'+dropHint()+'</div>')+'</div>',list)
  empty.className='empty-bag'
  const action=s.bag.length?btn('필터 해제',()=>{view.slot=view.rank=view.set=-1;view.hideWorn=false;uid=undefined},empty):
   btn('전투 시작',()=>{launch();return 'exit'},empty)
  action.className='bag-action'+(s.bag.length?'':' primary')
 }
 }
 const tools=document.createElement('div');tools.className='bag-tools'
 el('.note').after(tools)
 const outfitText=(set:number)=>set<0?'':sets[set].name+' 발동 · '
 const change=(next:typeof current)=>{
  if(next.load.some((id,i)=>id&&!s.bag.some(g=>g.uid===id&&gear[g.id].slot===i)))return false
  undo={load:s.load.slice(),applied:next.load.join('/')}
  s.load=next.load.slice();uid=s.load.find(Boolean)
  return outfitText(next.set)+comparison(current,next)
 }
 const recommend=(plan:typeof current)=>{
  if(plan.load.every((v,i)=>v===s.load[i]))return '현재 장비가 이 조건에 가장 좋아요.'
  const trade=plan.boss<current.boss||plan.survival<current.survival||plan.lobby<current.lobby||plan.final<current.final||plan.damage<current.damage||plan.power<current.power||current.set>=0&&current.set!==plan.set
  if(trade)return confirmBuild('장착할 장비 확인',changes(s,current,plan),'교체하기',()=>change(plan))
  return change(plan)
 }
 const reversible=undo?.applied===s.load.join('/')&&undo.load.every((id,i)=>!id||s.bag.some(g=>g.uid===id&&gear[g.id].slot===i))
 const expand=btn(bagMark(view.expanded)+(view.expanded?'가방 접기':'가방 펼치기'),()=>{
  view.expanded=!view.expanded;render()
  return 'exit'
 },tools)
 expand.className='bag-toggle'
 expand.setAttribute('aria-expanded',String(view.expanded))
 const auto=btn(equipMark+'자동 장착',()=>recommend(equipPlan(s,hero).best),tools,!s.bag.length)
 auto.className='primary'
 if(gain>0){
  auto.setAttribute('aria-description','기본 전투력 +'+gain.toLocaleString('ko-KR'))
  if(!notice)el('.note').textContent='자동 장착 시 기본 전투력 +'+gain.toLocaleString('ko-KR')+' · 추천 '+better.filter(Boolean).length+'부위'
 }
 if(reversible){
  const info=el('.note')
  info.classList.remove('empty-hint')
  info.classList.add('has-undo')
  btn('장착 취소',()=>{
   s.load=undo!.load;undo=undefined;uid=s.load.find(Boolean);return '이전 장비로 돌아왔어요.'
  },info).className='undo-equip'
 }
 side.hidden=true
 }
 if(tab===4){
 const art=[2,1,6,25,4,26,16,3,29,13,27,8]
 M.talents.forEach((d,i)=>{
  const capped=s.tree[i]>=d.max,locked=!!(i%2&&!s.tree[i-1])
  const title='<div><b>'+d.branch+' · '+fmt({[d.stat]:d.value})+'</b><small>'+s.tree[i]+' / '+d.max+'</small></div>'
  const fee=100*(s.tree[i]+1),need=canInvest(s)&&!capped&&!locked&&s.gold<fee
 const label=capped?'완료':locked?'선행 필요':fee+' G'+(need?'<br>얻기 ›':'')
 const talent=btn(ability(art[i]+12)+title+'<strong>'+label+'</strong>',()=>{
  if(need){
   ask({screen:'talents',row:i,title:d.branch+' · '+fmt({[d.stat]:d.value}),cost:{gold:fee,blue:0,red:0}})
   return 'exit'
  }
  return M.talent(s,i)?d.branch+' 특성 '+s.tree[i]+'단계 달성':false
 },list,!canInvest(s)||capped||locked)
 talent.dataset.talent=String(i)
 if(need)talent.classList.add('short-talent')
 if(i===resume)talent.classList.add('last-talent')
 })
 text('<h3>전투 특성</h3>전투에만 적용돼요. 각 계열의 첫 특성을 강화하면 다음 특성이 열립니다. 로비 강화는 유지됩니다.<br>투자액 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G')
 if(!canInvest(s))btn('전투 시작 · '+(s.run.best>=gates.talent?'정산하면 해금':'누적 '+Math.max(0,Math.ceil(60-s.seconds))+'초 남음'),()=>{launch();return 'exit'},side).className='primary'
 else btn('전체 반환 및 재배분',()=>confirmBuild('전투 특성 초기화','투자한 골드 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G를 전부 돌려받아요.\n로비 강화와 자동 스킬은 유지돼요.','초기화',()=>M.talent(s,-1)&&'특성 투자 골드를 돌려받았어요.'),side,!s.tree.some(Boolean))
 }
 list.scrollTop=scroll
 view.scroll=list.scrollTop
 list.onscroll=()=>{if(list.isConnected)view.scroll=list.scrollTop}
 state=inventoryState()
 }
 render()
 if(target){
  if(options.showTuning)smith(target)
  else inspect(target)
 }
 panel.querySelector('.last-talent')?.scrollIntoView({block:'nearest'})
 return ()=>{
  if(updateDialog&&!updateDialog())updateDialog=undefined
  if(tab===0&&!s.bag.length){
   const hint=panel.querySelector('.next-drop')
   if(hint&&hint.textContent!==dropHint())hint.textContent=dropHint()
  }
  if(inventoryState()===state)return
  render()
 }
}
