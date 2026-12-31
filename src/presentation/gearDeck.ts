import {type Profile,slots} from '../meta'
import {payout} from './menuHeader'
import {scrollMark} from './slotForge'
import './gearDeck.css'

const short=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
export function stockCard(s:Profile){
 const slips=s.smith.scrolls.map((n,i)=>{
  const label=slots[i]+' 스크롤 '+n.toLocaleString('ko-KR')+'장'
  return `<div class="stock-scroll" title="${label}" aria-label="${label}" data-stock="${i}" data-empty="${!n}">${scrollMark(i)}<b>${n>=1000?short.format(n):n}</b></div>`
 }).join('')
 return `<div class="gear-stock wallet-line" role="group" aria-label="스크롤 및 보유 재화">
  <div class="stock-heading" role="button" tabindex="0" aria-label="재화 상세" aria-haspopup="dialog">부위 스크롤 <i aria-hidden="true">›</i></div>
  <div class="stock-ledger">${slips}</div>
  <div class="stock-wallet pay-row" data-balances>${payout(s.gold,s.alloy,s.core,0,'wallet')}</div>
 </div>`
}
