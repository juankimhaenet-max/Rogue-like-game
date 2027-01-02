import type {Profile} from '../meta'
import {amountLabel} from '../domain/amounts'
import {dayKey,maxHours,growthRules as cfg,isMember,type ClaimLog} from '../domain/growth'
import {highestClear} from '../domain/identity'
import {income} from '../domain/economy'
import {allStages} from '../domain/campaign'
import {calendar,collectCalendar} from '../application/retention'
import {hunt,huntCard,minutesValue,optionalAd,mockEnabled,type Hunt} from '../application/growth'
import {goldPerMinute,hourly} from '../application/expedition'
import {recycle,recycleQuote} from '../application/recycle'
import {openEconomy,num,rewardText,span} from './economySheet'
import {cue} from './audio'
import {cacheLink,showCache} from './awayReward'
import {lobbyIcon,walletGem} from './lobbyArt'
import {restoration} from './restoration'
import {restorationReady} from '../application/restoration'

const title=(id:string)=>cfg.packs.find(p=>p.id===id)?.name??cfg.weekly.find(p=>'week-'+p.key===id)?.name??
 ({check:'누적 출석',quick:'무료 빠른 사냥',red:'빠른 사냥',ad:'추가 사냥',away:'방치 보상','member-daily':'멤버십 출석',recycle:'재료 정리'} as Record<string,string>)[id]??'성장 보상'
const note=(html:string)=>'<div class="eco-note">'+html+'</div>'
function receipts(s:Profile,awayOnly:boolean){
 const history=s.growth.history,awayCount=history.filter(r=>r.id==='away').length
 const filter=awayCount&&history.length>awayCount?
  '<button class="eco-filter" data-filter-away aria-pressed="'+awayOnly+'">방치만 보기 · '+awayCount+'</button>':''
 return '<div class="eco-label"><small>최근 24건 · 한국 시간</small>'+filter+'</div>'+history.map((r,i)=>{
  if(filter&&awayOnly&&r.id!=='away')return ''
  const date=dayKey(r.at).slice(5)+' '+new Date(r.at+9*3600000).toISOString().slice(11,16)
  if(r.away)return cacheLink(r,i,date)
  return '<div class="eco-item eco-entry"><div class="eco-label"><b>'+title(r.id)+(r.minutes?' · '+span(r.minutes*60):'')+'</b><small>'+date+'</small></div><div>'+rewardText(r)+'</div></div>'
 }).join('')+(s.growth.history.length?'':note('첫 보상을 받으면 여기에 수령 기록이 쌓여요.'))
}
function daily(s:Profile){
 const c=calendar(s),d=c.today
 const index=(Math.max(1,c.day)-1)%d.cycle+1
 return '<div class="eco-item check-in"><small>누적 출석 · 하루 쉬어도 이어져요</small><h3>'+c.day+'일째 <b>'+(c.check?'지금 받기':'수령 완료')+'</b></h3>'+
 '<div class="eco-stamps">'+Array.from({length:d.cycle},(_,i)=>'<i class="'+(i<index-Number(c.check)?'got':c.check&&i===index-1?'today':'')+'">'+(i+1===d.cycle?'★':i+1)+'</i>').join('')+'</div>'+
 '<div>'+rewardText({gold:c.gold,blue:d.diamonds,red:d.red,items:d.boxes,scrolls:d.scrolls})+'</div>'+
 '<small>매 '+d.cycle+'일째 유물 티켓 '+d.seventhTickets+'장'+(isMember(s)?' · 매일 멤버십 레드 '+cfg.member.dailyRed:'')+'</small></div>'+
 '<div class="eco-label"><b>이번 주 목표</b><small>월요일 0시 초기화</small></div>'+
 c.missions.map(a=>{
  const time=a.key==='time'
  return '<div class="eco-item task"><div class="eco-label"><b>'+a.name+'</b><strong>'+(a.taken?'완료':a.ready?'수령 가능':time?Math.floor(a.progress/60)+' / '+a.target/60+'분':a.progress+' / '+a.target)+'</strong></div>'+
  '<progress max="'+a.target+'" value="'+a.progress+'" aria-label="'+a.name+'"></progress><small>'+rewardText(a)+'</small></div>'
 }).join('')+note('출석과 주간 목표는 수령 시점의 골드 수입을 적용해요. 일일 전투 임무는 업적에서 받을 수 있어요.')+
 '<div class="eco-sticky"><button class="eco-main" data-check '+(c.count?'':'disabled')+'>'+(c.count?c.count+'개 한 번에 받기':'모두 수령했어요')+'</button></div>'
}
function earnings(s:Profile){
 const rate=goldPerMinute(s),cap=maxHours(s),receipt=s.growth.history.find(v=>v.id==='away')
 const row=(k:Hunt)=>{
  const c=huntCard(s,k),v=minutesValue(s,c.minutes)
  return '<button class="eco-sku" data-hunt="'+k+'" '+(c.eligible?'':'disabled')+'>'+(k==='red'?'<div class="earn-gem" aria-hidden="true">'+walletGem+'</div>':lobbyIcon(k==='quick'?'bolt':'clock'))+
   '<span><b>'+title(k)+' · '+c.minutes+'분</b><small>'+num(v.gold)+' G · 장비 '+v.items+'개</small></span><strong>'+
   (!c.left?'완료':k==='quick'?'무료':k==='red'?'레드 '+c.price:s.growth.skip?'즉시 받기':'모의 광고')+'<small>'+c.left+' / '+c.limit+'회</small></strong></button>'
 }
 const q=recycleQuote(s)
 const efficiency=Math.round(income.awayRate*100)
 return `<div class="eco-rates">
  <div class="eco-label"><b>${lobbyIcon('clock')}방치 수입</b><small>최고 기록 · ${highestClear(s.run.best)}</small></div>
  <div class="earn-counts"><b>${num(rate)} G<small>로비 1분</small></b><b>${num(hourly(s))} G<small>방치 1시간</small></b></div>
  <div class="earn-cap"><span>최대 ${Number(cap)}시간</span><span>효율 ${efficiency}%</span><span>복귀 시 자동 지급</span></div></div>`+
 (receipt?.away?cacheLink(receipt,s.growth.history.indexOf(receipt)):receipt?'<div class="eco-item"><small>최근 방치 보상 · '+(receipt.minutes?span(receipt.minutes*60)+' 자리 비움':'1분 미만')+'</small>'+rewardText(receipt)+'</div>':'')+
 '<div class="eco-label"><b>빠른 사냥</b><small>남은 횟수 · 매일 0시 초기화</small></div>'+row('quick')+(s.growth.skip||mockEnabled()?row('ad'):'')+row('red')+
 note('빠른 사냥은 현재 구역에서 로비 수입의 100%를 즉시 받아요. 방치 수입은 최고 기록과 장비·유물·강화에 따라 올라요.')+
 '<div class="eco-item"><div class="eco-label"><b>전투 가속 ×'+income.rush.speed+'</b><strong>'+(s.run.rush?span(Math.ceil(s.run.rush/(income.rush.speed-1)))+' 남음':'충전 가능')+'</strong></div><small>'+(s.run.best===allStages?'모든 구역을 돌파했어요. 쌓아 둔 가속은 재등반과 환생에서 소모되지 않아요.':'직접 전투에서 '+income.rush.minSeconds+'초 이상 생존하면 정산 시 충전돼요. 전원 차단과 승리로 더 얻어요. 새 구역에서만 전투가 빨라지고 분당 수입은 그대로예요.')+'</small></div>'+
 '<div class="eco-item"><div class="eco-label"><b>남는 재료 정리</b><strong>'+(q.gold?'+'+amountLabel(q.gold)+' G':'보호 중')+'</strong></div>'+
 '<small>모든 부위와 대원의 마지막 강화까지 필요한 양을 남겨 둡니다.</small>'+
 (q.minutes?'<button class="eco-wide" data-recycle>교환 내역 보기 ›</button>':'')+'</div>'
}
export function supplyRoom(s:Profile,save:()=>boolean,changed:()=>void,initial=0,gear?:()=>void){
 const view=openEconomy('성장 보상','earn')
 let tab=initial===4?3:initial,busy=false,awayOnly=false
 let logSnapshot:ClaimLog[]=[]
 const city=restorationReady(s)
 const draw=(message='',order='')=>{
  const c=calendar(s)
  // Reopening a receipt keeps the displayed payout even if a new one is logged in the background.
  logSnapshot=s.growth.history.slice()
  const names=city?['수입','출석'+(c.count?' '+c.count:''),'기록','복구']:['수입·사냥','출석·주간'+(c.count?' '+c.count:''),'수령 기록']
  const tabs='<div class="eco-tabs">'+names.map((t,i)=>'<button data-eco="'+i+'" aria-pressed="'+(tab===i)+'">'+t+'</button>').join('')+'</div>'
  if(tab===3&&city)return restoration(s,save,changed,view.body,(note,html)=>view.draw(tabs+html,note))
  view.draw(tabs+(order||(tab===0?earnings(s):tab===1?daily(s):receipts(s,awayOnly))),message||(!c.ok?'서버 시각을 확인하면 보상을 받을 수 있어요.':''))
 }
 const done=(rows?:ClaimLog[],error='')=>{
  if(!view.dialog.open)return
  if(!rows?.length){draw(error||'지급되지 않았어요. 시간과 저장 상태를 확인해 주세요.');return}
  cue('collect',.52,.45)
  const sum=(k:'gold'|'red'|'items'|'blue'|'tickets'|'parts'|'scrolls')=>rows.reduce((n,r)=>n+r[k],0)
  draw('획득 완료 · '+rewardText({gold:sum('gold'),blue:sum('blue'),red:sum('red'),scrolls:sum('scrolls'),parts:sum('parts'),tickets:sum('tickets'),items:sum('items')}))
  changed()
 }
 const review=(k:Hunt|'recycle')=>{
  const q=recycleQuote(s),recycling=k==='recycle',c=huntCard(s,recycling?'quick':k)
  const v=minutesValue(s,c.minutes)
  const price=recycling?'교환할 재료 · '+rewardText(q).split(' · ').slice(1).join(' · '):k==='red'?'레드다이아 '+c.price+'개 사용':k==='ad'&&!s.growth.skip?'광고 없이 시청 완료를 모의합니다. 이후 이 기기의 진행도는 계정에 이전할 수 없어요.':'무료 · 하루 '+c.limit+'회'
  const gain=recycling?num(q.gold)+' G':rewardText(v)+' · EXP '+num(v.xp)
  draw('','<div class="eco-bill">'+lobbyIcon(recycling?'gear':'bolt')+'<small>로비 '+span(60*(recycling?q.minutes:c.minutes))+' 기준</small><h3>'+title(k)+'</h3><div>'+gain+'</div><p>'+price+'</p></div>'+
   '<div class="eco-actions"><button data-eco="0">취소</button><button class="eco-main" data-take-hunt>'+(k==='ad'&&!s.growth.skip?'모의 시청 완료':recycling?'교환하기':k==='red'?'레드 '+c.price+'개로 사냥':'받기')+'</button></div>')
  view.body.querySelector<HTMLButtonElement>('[data-take-hunt]')!.onclick=async()=>{
   if(busy||!view.dialog.open)return
   busy=true
   try{
    if(k==='ad'){
     const log=await optionalAd(s,async()=>'finished',save,()=>view.dialog.open)
     return typeof log==='string'?done(undefined,log):done([log])
    }
    if(k==='recycle'){
     const r=recycle(s,q,save)
     return done(r?[s.growth.history[0]]:undefined)
    }
    const log=hunt(s,k,save,undefined,c.left)
    done(log?[log]:undefined)
   }catch{done()}finally{busy=false}
  }
 }
 view.body.addEventListener('click',e=>{
  const button=(e.target as Element).closest<HTMLButtonElement>('button')
  if(!button||button.disabled||busy)return
  if(button.hasAttribute('data-filter-away')){awayOnly=!awayOnly;draw();return}
  if(button.dataset.cacheRow!==undefined){
   const log=logSnapshot[Number(button.dataset.cacheRow)]
   if(log?.away)showCache(log,gear?()=>{view.dialog.close();gear()}:undefined)
   return
  }
  if(button.dataset.eco!==undefined){tab=Number(button.dataset.eco);draw();return}
  if(button.dataset.hunt)review(button.dataset.hunt as Hunt)
  if(button.hasAttribute('data-recycle'))review('recycle')
  if(button.hasAttribute('data-check'))done(collectCalendar(s,save))
 })
 draw()
}
