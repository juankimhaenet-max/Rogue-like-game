import {claimable,itemFor,passSteps,progress,sum} from '../application/betaShop'
import {enough,fundsText,need,purse,upgradeExample,withReward,type Funds,type Goal} from '../domain/shopPlan'
import type {Profile} from '../meta'
import {payout} from './menuHeader'
import {lobbyIcon} from './lobbyArt'

export function packImpact(s:Profile,r:Funds,g?:Goal){
 if(g){
  const now=need(g,purse(s)),after=need(g,withReward(purse(s),r))
  if(enough(now))return '이미 목표 달성'
  if(enough(after))return '이 팩으로 목표 달성'
  return '수령 후에도 '+fundsText(after)+' 부족'
 }
 const sample=upgradeExample(s,r)
 return sample?sample.label:''
}
export function goalLink(s:Profile,g:Goal){
 const left=need(g,purse(s)),ready=enough(left)
 return `<button data-go-back class="store-goal${ready?' met':''}">
  <span>${g.title}<small>${ready?'필요한 재화를 모았어요':fundsText(left)+' 부족'}</small></span>
  <b>돌아가기 ›</b></button>`
}
export function passLink(s:Profile){
 const ids=claimable(s),available=sum(ids.map(id=>itemFor(id)!))
 const next=passSteps.find(row=>progress(s,row.stat)<row.target)
 const title=ids.length?'러시 패스 · 보상 '+ids.length+'개':next?'다음 패스 보상':'러시 패스 · 모든 목표 달성'
 const sub=ids.length?payout(available.gold,available.blue,available.red):next?next.name:'플러스 보상과 수령 내역 보기'
 return `<button class="pass-link" data-show-pass>${lobbyIcon('cup')}
  <span>${title}<small class="pay-row">${sub}</small></span><b>${ids.length?'받으러 가기':'패스 보기'} ›</b></button>`
}
export function walletChange(before:Funds,after:Funds){
 const names={gold:'골드',blue:'다이아',red:'레드다이아'}
 return '<div class="order-change">'+(['gold','blue','red'] as const).map(k=>
  '<div><small>'+names[k]+'</small><span>'+before[k].toLocaleString('ko-KR')+' → </span><strong>'+after[k].toLocaleString('ko-KR')+'</strong></div>'
 ).join('')+'</div>'
}
