import {byteSize,capacityHint,encode} from './infrastructure/profileCodec'
import {readiness} from './presentation/bossReadiness'
import {temper,wornLevels} from './domain/gearCatalog'
import {bossBonus,bossLoadout,bossRules} from './domain/sortieBoss'
import {rewardMoment} from './presentation/celebrations'
import {celebrate,aqua,amber,pink} from './presentation/feedback'
import {pop} from './presentation/motion'
import {attachReport,menuHeader,amount} from './presentation/menuHeader'
import {canInvest,routeHint,gates} from './domain/progression'
import {decision} from './presentation/decision'
import {upgradeLedger,scrollMark} from './presentation/slotForge'
import {chooseFusion} from './presentation/fusion'
import {salvage} from './presentation/salvage'
import {lobbyIcon} from './presentation/lobbyArt'
import {crewDialog} from './presentation/crewSheet'
import {openDetail} from './presentation/dock'
import {workshop} from './presentation/workshop'
import {gearTile,signalText,setMark} from './presentation/gearMarks'
import {dot} from './presentation/actionDots'
import {arrange,defaultView,equipPlan,compareItems,sortNames,recommendedGear} from './domain/autoEquip'
import {changes,comparison,fitting,sortDialog,setCard} from './presentation/gearStudio'
import {basePower,level,rules} from './domain/campaign'
import {regular,wornPieces,activeSet} from './domain/gearCatalog'
import {dropWait} from './application/expedition'
import {skillText} from './presentation/skillText'
import {ability} from './ability'
import {gearGuide} from './presentation/gearGuide'
import {gearArt} from './gearArt'
import * as M from './meta'
import {dress,portrait} from './render'
const {gear,grades,colors,slots,sets,fmt,heroes,balance}=M
const tone=(r:number,t:string)=>'<span style="color:'+colors[r]+'">'+t+'</span>'

export function describe(i:number,rank=0){
 return skillText(i,rank+1,balance.sortie.cap)
}
import type {Goal} from './domain/shopPlan'
type BaseOptions={tab:number,onTab:(id:number)=>void,skillsHome:()=>void,ask:(g:Goal)=>void,resume?:number,report?:()=>void}
export function base(s:M.Profile,hero:number,select:(i:number)=>void,save:()=>void,launch:()=>void,options:BaseOptions){
 const {tab,onTab,skillsHome,ask,resume,report}=options
 const panel=document.querySelector('section')!
 const target=tab===0?s.bag.find(g=>g.uid===resume):undefined
 let uid:number|undefined=target?.uid||s.load.find(Boolean)||s.bag[0]?.uid,view=defaultView(),notice='',preset=0,sheet=!!target
 let boostBy=1,boostItem=uid
 let undo:{load:number[],applied:string}|undefined
 let updateDialog:(()=>boolean)|undefined
 const title=()=>tab===4?'특성':'장비'
 // Don't tear down the filters, scroll position or a comparison sheet on every kill.
 const inventoryState=()=>tab===4?[canInvest(s),Math.floor(s.gold/100)].join('/'):[s.next,s.core,s.run.best,s.run.difficulty,Math.floor(s.run.cleared/rules.length),s.armory.parts,level(s.run),sheet?s.gold:0,sheet?s.alloy:0].join('/')
 function dropHint(){
  const left=dropWait(s)
  return '로비 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' 후 · 전투 30초 생존'
 }
 let state=''
 let outfitView:{load:number[],power:number,set:number}|undefined
 function render(keep=true,refresh=false){
 onTab(tab)
 const scroll=keep?panel.querySelector('.catalog')?.scrollTop||0:0
 const detailScroll=refresh&&sheet?panel.querySelector('.detail')?.scrollTop||0:0
 panel.hidden=false;panel.className=tab===0?'base gear-screen':'base'
 panel.classList.add('rush-panel')
 panel.classList.toggle('bag-expanded',tab===0&&view.expanded)
 panel.dataset.room=String(tab)
 const skillSection=tab===4
 const caption=skillSection?'특성 투자 '+s.tree.reduce((a,n)=>a+n,0)+'회':'보유 장비 '+s.bag.length+'개'
 panel.innerHTML='<article>'+menuHeader(skillSection?'skills':'equipment',title(),caption,s)+(skillSection?'<nav></nav>':'')+'<div class="columns"><div class="catalog"></div><div class="detail"></div></div><div class="note" role="status"></div></article>'
 attachReport(panel,report)
 const el=(name:string)=>panel.querySelector<HTMLElement>(name)!
 const list=el('.catalog'),side=el('.detail')
 const confirmBuild=(title:string,message:string,action:string,run:()=>string|false)=>{
  decision(tab===4?'bolt':'bag',title,message,action,()=>{
   const result=run()
   notice=result||'보유 재화와 장비를 다시 확인하세요.'
   if(result)save()
   render(true,true)
  })
  return 'exit'
 }
 const afterFusion=(msg:string,piece?:M.Gear,count=0)=>{
  notice=msg
  if(piece){uid=piece.uid;save()}
  if(sheet&&!s.bag.some(g=>g.uid===uid))sheet=false
  render()
  if(!piece)return
  const title=grades[piece.rank]+' 합성'
  celebrate(panel.querySelector(sheet?'.gear-summary .gear-art':'.gear-bar b'),title,colors[piece.rank])
  rewardMoment({key:'fusion-gear',title:title+'!',detail:gear[piece.id].name+' +'+piece.lv+(count>1?' · 총 '+count+'회':''),
   tone:colors[piece.rank],art:gearArt(piece.id),size:piece.rank>=5?2:1})
 }
 const text=(t:string,parent=side)=>{const p=document.createElement('div');p.innerHTML=t;parent.append(p);return p}
 const btn=(label:string,fn:()=>unknown,where:HTMLElement=side,disabled=false,on=false)=>{
 const b=document.createElement('button');b.innerHTML=label;b.disabled=disabled;if(on)b.className='selected'
 b.onclick=()=>{notice='';const a=fn();if(a==='exit')return
 if(typeof a==='string')notice=a
 if(a===false)notice='재료 또는 해금 조건을 확인하세요.'
 save();render(where!==el('nav')&&!where.matches('.gear-bar,.outfit'))
 if(typeof a!=='string')return
 if(b.classList.contains('gear-improve')){
  const target=panel.querySelector('.gear-summary .gear-art')
  const bounds=side.getBoundingClientRect(),top=target?.getBoundingClientRect().top??-1
  celebrate(top>=bounds.top?target:panel.querySelector('.studio-top'),'강화 성공',amber)
  const item=s.bag.find(x=>x.uid===uid)
  if(item&&(item.lv%5===0||item.lv===balance.gearCaps[item.rank]))rewardMoment({
   key:'upgrade',title:slots[gear[item.id].slot]+' +'+item.lv+' 달성!',detail:'같은 부위 장비에 공통 적용',art:gearArt(item.id),tone:colors[item.rank]})
 }
 if(b.dataset.talent)celebrate(panel.querySelector('[data-talent="'+b.dataset.talent+'"] .ability'),s.tree[Number(b.dataset.talent)]+'단계',aqua)
 }
 where.append(b);return b}
 function dropdown(names:string[],value:number,change:(i:number)=>void,where:HTMLElement){
 const e=document.createElement('select');names.forEach(n=>e.add(new Option(n)));e.selectedIndex=value;e.onchange=()=>{change(e.selectedIndex);render(false)};where.append(e)
 return e
 }
 if(skillSection){
  btn('자동 스킬',()=>{skillsHome();return 'exit'},el('nav'))
  btn('전투 특성',()=> 'exit',el('nav'),false,true).setAttribute('aria-current','page')
  el('.note').textContent=notice||(canInvest(s)?'같은 계열의 앞 특성을 먼저 강화하세요.':routeHint(gates.talent,60)+' + 전투 1회 정산')
 }
 const counts=M.setsOn(s)
 const gearName=(g:M.Gear)=>tone(g.rank,gear[g.id].name)+'　'+grades[g.rank]+' +'+g.lv
 const spareBySlot=new Map<number,number>()
 for(const g of s.bag)if(M.spare(s,g)){
  const key=g.rank*slots.length+gear[g.id].slot
  spareBySlot.set(key,(spareBySlot.get(key)||0)+1)
 }
 const available=(g:M.Gear)=>(spareBySlot.get(g.rank*slots.length+gear[g.id].slot)||0)+Number(!M.spare(s,g))
 const forge=(g:M.Gear)=>g.rank<M.maxRank&&!g.lock&&available(g)>=rules.fusion[g.rank]
 if(tab===0){
 dress(s)
 if(uid!==undefined&&!s.bag.some(x=>x.uid===uid))uid=s.bag[0]?.uid
 const v=M.calc(s,hero),power=(a:M.Stats)=>basePower(s.run,a,s.up)
 el('.note').classList.toggle('empty-hint',!notice)
 el('.note').textContent=notice||'빈 칸으로 부위 필터 · 장비를 눌러 비교'
 const bar=document.createElement('div');bar.className='gear-bar'
 el('.columns').before(bar)
 bar.innerHTML='<b>'+lobbyIcon('cross')+'<span><small>기본 전투력</small>'+amount(power(v))+'</span></b>'
 btn('등급표',()=>gearGuide(s),bar)
 btn('세트 · 편성',()=>{uid=undefined;sheet=true},bar)
 const expand=btn(view.expanded?'착용 보기':'가방 확대',()=>{
  view.expanded=!view.expanded;sheet=false;render(false)
  return 'exit'
 },bar)
 expand.setAttribute('aria-pressed',String(view.expanded))
 const boss=bossRules(s)
 if(!view.expanded&&(s.load.some(Boolean)||boss.recommended))bar.insertAdjacentHTML('afterend',readiness(boss))
 const {current,swap}=compareItems(s,hero)
 const {gain,pieces:better}=recommendedGear(s,hero)
 {
 const outfit=text('',list);outfit.className='outfit';bar.before(outfit)
 const avatar=btn('<img alt="" src="'+portrait(hero)+'"><b>'+heroes[hero].name+' <i> · '+heroes[hero].job+' Lv.'+s.crew[hero].lv+'</i><span aria-hidden="true"> ›</span></b>',()=>{
  updateDialog=crewDialog(s,hero,(i,msg)=>{
   if(i!==hero)select(i)
   hero=i;notice=msg;save();render()
  })
  return 'exit'
 },outfit)
 avatar.className='gear-hero'
 avatar.setAttribute('aria-label','대원')
 avatar.setAttribute('aria-description',heroes[hero].name+' · 선택과 성장')
 avatar.setAttribute('aria-haspopup','dialog')
 s.load.forEach((u,i)=>{
 const g=s.bag.find(x=>x.uid===u)
 const b=btn(g?gearTile(g,0,true):'<div class="vacant">'+gearArt(regular[0][i])+'</div>'+slots[i],()=>{
 if(g){uid=u;g.fresh=false;sheet=true}
 else{sheet=false;view.slot=i;view.rank=view.set=-1;uid=undefined}
 },outfit,false,!!u&&uid===u)
 b.dataset.wear=String(i)
 if(better[i])dot(b,'자동 장착 추천 부위')
 if(!g)b.className='empty'
 else b.setAttribute('aria-label',gear[g.id].name+' '+grades[g.rank]+' +'+g.lv+' '+sets[gear[g.id].set].name+' 착용 중')
 })
 }
 {
 const last=outfitView
 outfitView={load:s.load.slice(),power:power(v),set:v.set}
 if(last&&v.set>=0&&last.set!==v.set){
  const suit=sets[v.set]
  rewardMoment({key:'outfit',title:'세트 완성!',detail:suit.name+' · '+suit.title,art:setMark(v.set),size:2})
 }
 if(last&&!sheet){
  let count=0
  s.load.forEach((id,i)=>{
   if(id!==last.load[i])pop(panel.querySelector('[data-wear="'+i+'"]'),1.12,40*count++)
  })
  const diff=outfitView.power-last.power
  if(count>1&&diff>0)rewardMoment({key:'equip',title:'전투력 +'+diff.toLocaleString('ko-KR'),detail:'장비 '+count+'개 교체',art:lobbyIcon('cross'),tone:aqua,size:0})
  if(count)celebrate(bar.querySelector('b'),diff?'전투력 '+(diff>0?'+':'')+diff.toLocaleString('ko-KR'):'교체 완료',diff<0?pink:aqua)
 }
 const controls=document.createElement('div');controls.className='filters';list.before(controls)
 dropdown(['전체 부위',...slots],view.slot+1,i=>{view.slot=i-1;uid=undefined},controls).setAttribute('aria-label','가방 부위')
 dropdown(['전체 등급',...grades],view.rank+1,i=>{view.rank=i-1;uid=undefined},controls).setAttribute('aria-label','가방 등급')
 dropdown(['전체 세트',...sets.map(d=>d.name)],view.set+1,i=>{view.set=i-1;uid=undefined},controls).setAttribute('aria-label','가방 세트')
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
 const tag=s.load.includes(g.uid)?'장착':g.lock?'잠금':g.fresh?'NEW':forge(g)?'합성':''
 const change=swap(g),worn=tag==='장착'
 const b=btn(gearTile(g,change,worn)+(stack.length>1?'<b class="stack-count">×'+stack.length+'</b>':'')+
   (tag&&!worn?'<em data-flag="'+tag+'">'+(tag==='NEW'?'N':tag==='잠금'?'잠':tag)+'</em>':''),()=>{uid=g.uid;g.fresh=false;sheet=true},grid,false,g.uid===uid)
 const label=gear[g.id].name+' '+grades[g.rank]+' +'+g.lv+' '+sets[gear[g.id].set].name+' '+signalText(change,worn)+' '+(worn?'':tag)+(stack.length>1?' '+stack.length+'개':'')
 b.setAttribute('aria-label',label)
 b.title=label
 if(stack.some(x=>better.includes(x.uid)))dot(b,'자동 장착 추천 장비')
 }
 if(!inv.length){
  const empty=text(lobbyIcon('bag')+'<div><b>'+(s.bag.length?'조건에 맞는 장비가 없어요':'첫 장비를 모아 보세요')+'</b><br>'+(s.bag.length?'다른 부위나 등급을 선택하세요':'<div class="next-drop">'+dropHint()+'</div>')+'</div>',list)
  empty.className='empty-bag'
  const action=s.bag.length?btn('필터 해제',()=>{view.slot=view.rank=view.set=-1;view.hideWorn=false;uid=undefined},empty):
   btn('전투 시작',()=>{launch();return 'exit'},empty)
  action.className='bag-action'+(s.bag.length?'':' primary')
 }
 }
 const tools=document.createElement('div');tools.className='bag-tools'
 el('.columns').after(tools)
 btn('합성',()=>chooseFusion(s,undefined,afterFusion),tools,!s.bag.length).setAttribute('aria-haspopup','dialog')
 const outfitText=(set:number)=>set<0?'':sets[set].name+' 발동 · '
 const change=(next:typeof current)=>{
  if(next.load.some((id,i)=>id&&!s.bag.some(g=>g.uid===id&&gear[g.id].slot===i)))return false
  undo={load:s.load.slice(),applied:next.load.join('/')}
  s.load=next.load.slice();uid=s.load.find(Boolean);sheet=false
  return outfitText(next.set)+comparison(current,next)
 }
 const recommend=(plan:typeof current,manual=false)=>{
  if(plan.load.every((v,i)=>v===s.load[i]))return '현재 장비가 이 조건에 가장 좋아요.'
  const trade=plan.boss<current.boss||plan.survival<current.survival||plan.lobby<current.lobby||plan.final<boss.percent||plan.damage<current.damage||plan.power<current.power||current.set>=0&&current.set!==plan.set
  if(trade||manual)return confirmBuild('장착할 장비 확인',changes(s,current,plan),'교체하기',()=>change(plan))
  return change(plan)
 }
 const reversible=undo?.applied===s.load.join('/')&&undo.load.every((id,i)=>!id||s.bag.some(g=>g.uid===id&&gear[g.id].slot===i))
 const auto=btn('자동 장착',()=>recommend(equipPlan(s,hero).best),tools,!s.bag.length)
 auto.className='primary'
 if(gain>0){
  dot(auto,'기본 전투력 +'+gain.toLocaleString('ko-KR'))
  if(!notice)el('.note').textContent='자동 장착 시 기본 전투력 +'+gain.toLocaleString('ko-KR')+' · 추천 '+better.filter(Boolean).length+'부위'
 }
 if(reversible)btn('장착 취소',()=>{
  s.load=undo!.load;undo=undefined;uid=s.load.find(Boolean);sheet=false;return '이전 장비로 돌아왔어요.'
 },bar).className='undo-equip'
 const split=(g?:M.Gear,keep?:M.Gear)=>{
  salvage(s,msg=>{
   sheet=!!keep&&s.bag.includes(keep)
   uid=sheet?keep?.uid:s.bag[0]?.uid
   notice=msg;save();render()
  },g,keep)
  return 'exit'
 }
 btn('분해',()=>split(),tools,!s.bag.some(g=>M.spare(s,g)))
 const assemble=btn('조립',()=>{
  updateDialog=workshop(s,hero,(msg,piece)=>{
   notice=msg
   if(piece){
    uid=piece.uid;view.slot=view.rank=view.set=-1;view.hideWorn=false;sheet=true
   }
   save();render()
   if(piece){
    celebrate(panel.querySelector('.gear-summary .gear-art'),grades[piece.rank]+' 조립',colors[piece.rank])
    rewardMoment({key:'craft',title:grades[piece.rank]+' 조립!',detail:gear[piece.id].name,art:gearArt(piece.id),tone:colors[piece.rank],size:piece.rank>=5?2:1})
   }
  })
  return 'exit'
 },tools)
 assemble.setAttribute('aria-haspopup','dialog')
 btn('정렬',()=>sortDialog(view,next=>{view=next;notice='';uid=undefined;render(false)}),tools,!s.bag.length)

 side.hidden=!sheet
 if(sheet){
 const cover=document.createElement('div')
 cover.className='gear-cover'
 cover.onclick=()=>{sheet=false;render()}
 side.before(cover)
 for(const child of panel.querySelectorAll<HTMLElement>('article > :not(.columns),.catalog,.filters'))child.inert=true
 const head=text('');head.className='studio-top'
 const piece=s.bag.find(x=>x.uid===uid)
 if(piece)btn('착용 미리보기',()=>fitting(s,hero,piece.id,piece.rank),head).className='try-piece'
 else text('<h3>세트 · 편성</h3>',head)
 const close=btn('닫기',()=>{sheet=false},head);close.className='close-gear'
 if(notice)text(notice,side)
 }
 const g=s.bag.find(x=>x.uid===uid)
 if(g){
 const d=gear[g.id],worn=s.load[d.slot]===g.uid,slot=d.slot,cap=balance.gearCaps[g.rank],after={...s,load:s.load.slice()}
 after.load[slot]=worn?0:g.uid
 const next=M.calc(after,hero),delta=M.add({...next},v,-1)
 const previous=s.bag.find(x=>x.uid===s.load[slot])
 const change=power(next)-power(v)
 const title=text(gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' 세트 · '+(worn?'장착 중':previous?'교체 대상 '+gear[previous.id].name:'빈 슬롯')+'<br>'+fmt(M.itemStats(g))+'<br><strong>'+(worn?'해제':'장착')+' 시 기본 전투력 '+power(v)+' → '+power(next)+' <b class="'+(change<0?'loss':'gain')+'">'+(change>0?'+':'')+change+'</b></strong>')
 title.className='gear-summary'
 const afterSet=activeSet(M.setsOn(after))
 if(current.set!==afterSet){
  const moved=current.set>=0?current.set:afterSet
  title.insertAdjacentHTML('beforeend','<div class="set-alert '+(afterSet<0?'breaks':'')+'">'+setMark(moved)+sets[moved].name+' · '+sets[moved].title+(afterSet<0?' 해제':' 발동')+'</div>')
 }
 const row=text('');row.className='gear-actions'
 btn('상세 정보',()=>{
 const dialog=document.createElement('dialog')
 dialog.className='gear-inspect'
 dialog.innerHTML=gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' · '+d.source.replace('보급 · ','')+'<p>기본 '+fmt(d.base)+'<br>고유 '+fmt(d.pass)+'<br>희귀 또는 +5　'+fmt(d.extra)+'<br>전설부터 고유 효과 ×1.5 · 초월 파동</p>'
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 },row)
 btn(worn?'해제':'장착',()=>{s.load=after.load;g.fresh=false;sheet=false;return d.name+(worn?' 해제 완료':' 장착 완료')},row).className='primary'
 btn(g.lock?'잠금 해제':'잠금',()=>{g.lock=!g.lock},row)
 btn('분해',()=>split(g),row,!M.spare(s,g))
 const totalLevels=wornLevels(s)
 if(boostItem!==g.uid){boostBy=1;boostItem=g.uid}
 const resources=text('');resources.className='gear-purse'
 const limit=Math.max(g.lv,cap)
 let max=g.lv
 while(max<cap&&M.affordable(s,g,max+1))max++
 const target=Math.min(limit,boostBy===0?Math.max(max,g.lv+1):g.lv+boostBy)
 resources.innerHTML='<div class="slot-head">'+scrollMark(slot)+'<b>'+slots[slot]+' 강화　+'+g.lv+(target>g.lv?' → +'+target:'')+'</b><em>'+grades[g.rank]+' 한도 +'+cap+'</em></div>'
 const steps=text('',resources);steps.className='slot-steps'
 if(g.lv<cap){
  for(const n of [1,5,0]){
   const step=btn(n?'+'+(n===5&&cap-g.lv>1?Math.min(n,cap-g.lv):n):'최대',()=>{boostBy=n;render(true,true);return 'exit'},steps,n===5&&cap-g.lv<2)
   step.dataset.step=String(n);step.setAttribute('aria-pressed',String(n===boostBy))
  }
  steps.insertAdjacentHTML('beforeend','<em>보유 / 필요</em>')
  resources.insertAdjacentHTML('beforeend',upgradeLedger(s,g,target))
  const change=target-g.lv
  const improved=power(M.calc({...s,bag:s.bag.filter(x=>s.load.includes(x.uid)).map(x=>x===previous?{...x,lv:target}:x)},hero))
  const preview=previous?'로비 피해 +'+temper(totalLevels+change)+'% · 보스 피해 +'+(boss.percent-bossBonus(g.lv)+bossBonus(target))+'%':'장착하면 강화 효과가 적용돼요'
  if(previous)resources.insertAdjacentHTML('beforeend','<div class="slot-power">착용 중인 '+gear[previous.id].name+' · 기본 전투력 '+amount(power(v))+' → <b>'+amount(improved)+'</b></div>')
  const improve=btn(slots[slot]+' +'+target+' 강화'+(boostBy===0?' · 최대':'')+'<small>'+preview+'</small>',()=>{
   if(!M.upgrade(s,g,target))return false
   boostBy=1
   return slots[slot]+' +'+target+' 강화 완료 · 장비를 바꿔도 유지돼요'
  },resources,target>max)
  improve.className='gear-improve'
  if(target>max){
   const next=M.upgradeCost(g,target)
   const links=text('',resources);links.className='slot-links'
   if(next.scrolls>s.smith.scrolls[slot])btn(slots[slot]+' 분해로 스크롤 얻기 ›',()=>split(undefined,g),links).className='scroll-source'
   if(next.gold>s.gold||next.alloy>s.alloy)btn('강화 재화 얻기 ›',()=>{
    ask({title:slots[slot]+' +'+target+(s.smith.scrolls[slot]<next.scrolls?' · 스크롤은 분해로 획득':''),cost:{gold:next.gold,blue:next.alloy,red:0},screen:'gear',item:g.uid})
    return 'exit'
   },links).className='gear-funds'
  }
 }else{
  steps.innerHTML='<b>'+(g.rank===M.maxRank?'최대 강화 달성':g.lv>cap?'상위 등급에서 올린 강화가 적용 중이에요':'합성하면 강화 한도가 올라가요')+'</b>'
 }
 resources.insertAdjacentHTML('beforeend','<div class="slot-stays">같은 부위에 공통 적용 · 교체하거나 분해해도 유지</div>')
 if(g.rank<M.maxRank){
  const size=rules.fusion[g.rank],to=grades[g.rank+1]
  const why=g.lock?'잠금 해제 후 가능':'같은 부위 재료 '+(forge(g)?'준비 완료':(available(g)-1)+'/'+(size-1))
  const open=btn('합성 → '+to+' · '+why,()=>chooseFusion(s,g,afterFusion),side,!forge(g))
  open.className='gear-fuse'
  open.setAttribute('aria-haspopup','dialog')
  const batch=M.fusionBatch(s,g),count=batch.length/size
  if(count>1)btn(to+' '+count+'개 한 번에 합성',()=>{
   const totals=(list:M.Gear[])=>{
    const names=new Map<string,number>()
    for(const x of list)names.set(gear[x.id].name,(names.get(gear[x.id].name)||0)+1)
    return Array.from(names,([name,n])=>name+' ×'+n).join(', ')
   }
   const keep=batch.filter((_,i)=>i%size===0),used=batch.filter((_,i)=>i%size!==0)
   decision('bag',to+' '+count+'개 합성',to+' 승급 · '+totals(keep)+'\n소모 '+used.length+'개 · '+totals(used)+'\n잠금·편성·장착·조립 장비는 제외돼요. 부위 강화는 유지돼요. 소모 장비는 복구할 수 없어요.','합성하기',()=>{
    if(!M.fuseBatch(s,batch)){afterFusion('가방에 변동이 있어요. 재료를 다시 확인하세요.');return}
    afterFusion(to+' '+count+'개 합성 완료',g,count)
   })
   return 'exit'
  })
 }else text('★ '+grades[g.rank]+' · 최고 등급')
 text('<b>능력치 변화</b>　'+(fmt(delta)||'변화 없음')+'<br>로비 피해 +'+temper(totalLevels)+'% → +'+temper(wornLevels(after))+'%<br>전투 추가 피해 +'+M.fieldPower(s)+'% → +'+M.fieldPower(after)+'%'+
  '<br>최종 보스 피해 보너스 +'+boss.percent+'% → +'+bossLoadout(after).percent+'%')
 text('전투 피해 · 5강까지 단계당 +0.75% / 이후 +0.25%<br>+5 또는 희귀부터 '+fmt(d.extra)+'<br>전설 고유 효과 ×1.5 · '+(g.rank>M.mythicRank?'초월 파동 +'+(g.rank-M.mythicRank):'초월부터 파동 발생'))
 if(g.lv){
  const paid=M.refundFor(s,slot)
  btn(slots[slot]+' 강화 초기화',()=>confirmBuild(slots[slot]+' 부위 강화 초기화',
   '이 부위의 모든 장비가 +'+g.lv+'에서 +0으로 돌아갑니다.\n골드 '+amount(paid.gold)+' · 다이아 '+amount(paid.alloy)+' · '+slots[slot]+' 스크롤 '+amount(paid.scrolls)+'장을 돌려받아요.'+
   (s.smith.inherited[slot]?'\n이전 버전에서 올린 단계는 스크롤 반환이 없어요. 다시 강화하려면 스크롤이 필요해요.':''),
   '초기화',()=>M.upgrade(s,g,0)&&slots[slot]+' 강화 비용을 돌려받았어요.'),side).className='slot-reset'
 }
 }
 if(sheet){
  const pieces=wornPieces(s)
  if(g){
   const set=gear[g.id].set
   text(setCard(s,set,counts[set],pieces,true))
   btn('같은 세트 모아 보기',()=>{view.set=set;view.slot=view.rank=-1;view.hideWorn=false;uid=undefined;sheet=false;render(false);return 'exit'})
  }else{
   text('<b>목표별 추천</b>　자동 장착은 기본 전투력 기준이에요. 보스가 버티면 최종 보스, 먼저 쓰러지면 생존 추천을 비교해 보세요.')
   const gearPlan=equipPlan(s,hero),sortie=equipPlan(s,hero,'sortie').best
   const plans=text('');plans.className='set-row build-goals'
   const offense=equipPlan(s,hero,'boss').best,defense=equipPlan(s,hero,'survival').best
   for(const [name,plan,value] of [['기본 전투력',gearPlan.best,amount(gearPlan.best.power)],['전투 추가 피해',sortie,'+'+sortie.damage+'%'],['최종 보스',offense,'+'+offense.boss+'%'],['생존',defense,defense.survival+' HP']] as const){
    const same=plan.load.join()===s.load.join()
    btn(name+' · '+value+'<br><small>'+(same?'착용 중':plan.set<0?'혼합 장비':sets[plan.set].name)+'</small>',()=>recommend(plan,true),plans,same)
   }
   text('최종 보스는 상시 적용되는 추가 피해와 강화·보스 특화 효과를 곱한 수치예요. 생존은 30 피해 기준으로 체력·방어·회피를 반영한 예상치예요. 조건부 효과는 제외해요.<br>같은 세트 8부위를 착용하면 등급에 관계없이 발동해요.')
   for(const {d,i} of sets.map((d,i)=>({d,i})).sort((a,b)=>counts[b.i]-counts[a.i]||Number(!!gearPlan.families[b.i])-Number(!!gearPlan.families[a.i]))){
    text(setCard(s,i,counts[i],pieces))
    const line=text('');line.className='set-row'
    btn('외형 보기',()=>fitting(s,hero,regular[i][0],pieces.find(g=>g)?.rank||0,true),line)
    const plan=gearPlan.families[i]
    const equip=btn(plan?counts[i]===8&&plan.load.join()===s.load.join()?'착용 중':'세트 착용':'보유분 보기',()=>{
     if(plan)return recommend(plan,true)
     view.set=i;view.slot=view.rank=-1;view.hideWorn=false;sheet=false;uid=undefined;render(false)
     return 'exit'
    },line,!!plan&&plan.load.join()===s.load.join())
    equip.setAttribute('aria-label',d.name+' '+equip.textContent)
   }
  }
 }
 const r=text('');r.className='preset-row';dropdown(['편성 A','편성 B','편성 C'],preset,i=>preset=i,r)
 btn('저장',()=>{s.presets[preset]=s.load.slice();return '프리셋 저장 완료'},r)
 btn('적용',()=>{s.load=s.presets[preset].slice()},r,!s.presets[preset].length)
 btn('비우기',()=>{s.presets[preset]=[]},r)
 if(sheet&&!g)el('.studio-top').after(r)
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
 if(detailScroll)side.scrollTop=detailScroll
 state=inventoryState()
 }
 render()
 panel.querySelector('.last-talent')?.scrollIntoView({block:'nearest'})
 return ()=>{
  if(updateDialog&&!updateDialog())updateDialog=undefined
  if(tab===0&&!s.bag.length){
   const hint=panel.querySelector('.next-drop')
   if(hint&&hint.textContent!==dropHint())hint.textContent=dropHint()
  }
  if(inventoryState()===state)return
  if(CSS.supports('selector(select:open)')&&panel.querySelector('select:open'))return
  if(sheet&&uid!==undefined&&!s.bag.some(g=>g.uid===uid)){sheet=false;notice='자동 합성 결과를 확인하세요.'}
  render(true,true)
 }
}
