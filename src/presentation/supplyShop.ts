import type {Profile} from '../meta'
import {growthRules as rules} from '../domain/growth'
import {income} from '../domain/economy'
import {publicBeta,shopOpen} from '../application/storeAccess'
import {authorize,servicesCatalog,serviceQuote,type Offer} from '../application/growthStore'
import {lobbyIcon} from './lobbyArt'
import {cue} from './audio'
import {openEconomy,num,rewardText} from './economySheet'

const terms:Record<string,string>={day:'하루 1회',week:'매주 1회',month:'30일간',once:'영구 적용'}
const icon=(o:Offer)=>lobbyIcon(o.id==='member'?'cup':o.id==='growth'?'bag':o.id==='skip'?'bolt':'clock')
export function serviceTeaser(){
 return '<button data-services class="service-teaser">'+lobbyIcon('clock')+'<span><b>성장 지원</b><small>시간 보상 · 멤버십 · 정비 키트</small></span><strong>보기 ›</strong></button>'
}
function details(o:Offer){
 if(o.id==='member')return '매일 레드다이아 '+rules.member.dailyRed+' · 최대 '+income.memberHours+'시간 방치 · 빠른 사냥 +1회'
 if(o.id==='skip')return '추가 사냥 보상을 시청 없이 하루 '+rules.quick.ad+'회 수령'
 return num(o.gold)+' G · 장비 '+o.items+'개 · '+(o.id==='growth'?'유물 티켓 '+o.tickets+'장 외':'EXP '+num(o.xp)+' 외')
}
export function showServices(s:Profile,save:()=>boolean){
 const view=openEconomy('성장 지원','shop')
 let busy=false
 const note=shopOpen()?'베타 0원 · 실결제와 자동 갱신 없음':'로컬 게스트 체험 전용 · 판매 준비 중'
 const intro='<div class="eco-note">'+note+'<br>구매 시점의 최고 돌파와 분당 골드로 계산해요. 재설정은 한국 시간 자정, 주간은 월요일입니다.</div>'
 const render=(order?:Offer,msg='')=>{
  const list=servicesCatalog.map(({id})=>{
   const o=serviceQuote(s,id)!
   return '<button class="eco-sku" data-service="'+id+'">'+icon(o)+'<span><b>'+o.name+'</b><small>'+details(o)+'</small></span><strong>'+terms[o.limit]+'<small>'+(o.reason||'0원 ›')+'</small></strong></button>'
  }).join('')
  if(!order){view.draw(intro+list,msg);return}
  const o=order
  const benefit=o.minutes?rewardText(o)+' · EXP '+num(o.xp):details(o)
  const termsNote=o.id==='member'?'첫날은 즉시 지급해요. 다음 날부터 출석과 함께 받고, 놓친 날은 누적되지 않아요. 자동 갱신은 없어요.':
   o.id==='skip'?'빠른 사냥에서 광고 없이 추가 보상을 받아요. 일일 수령 한도는 같아요.':'이동이나 스테이지 클리어 없이 자원만 얻어요. 구매 후 장비 종류는 일반 등급표에서 결정됩니다.'
  view.draw(intro+'<div class="eco-bill">'+icon(o)+'<small>'+terms[o.limit]+' · 최고 '+num(o.stage)+'구역</small><h3>'+o.name+'</h3><div>'+benefit+'</div><p>'+termsNote+'</p></div>'+
   (!publicBeta&&shopOpen()?'<p class="eco-note">체험한 게스트 저장은 이 기기에 남아요. Google 계정으로 이전할 수 없어요.</p>':'')+
   '<div class="eco-actions"><button data-prev>목록</button><button class="eco-main" data-order '+(o.reason?'disabled':'')+'>'+(o.reason||'0원 체험 확정')+'</button></div>',msg)
  view.body.querySelector<HTMLButtonElement>('[data-order]')!.onclick=async()=>{
   if(busy)return
   busy=true
   const result=await authorize(s,o,save,undefined,()=>view.dialog.open)
   busy=false
   if(!view.dialog.open)return
   if(result)cue('collect',.5,.5)
   render(undefined,result?o.name+' 적용 완료 · '+(rewardText(result)||terms[o.limit]):'지급하지 못했어요. 조건과 보유량을 다시 확인해 주세요.')
  }
 }
 view.body.addEventListener('click',e=>{
  const btn=(e.target as Element).closest<HTMLElement>('button')
  if(!btn||busy)return
  if(btn.dataset.service)render(serviceQuote(s,btn.dataset.service))
  if(btn.hasAttribute('data-prev'))render()
 })
 render()
}
