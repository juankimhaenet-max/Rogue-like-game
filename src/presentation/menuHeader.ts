import {icon} from '../lobby'
import type {Profile} from '../meta'
import {lobbyIcon,walletGem} from './lobbyArt'

// The offline HTML embeds these sheets directly. On the web, use the idle time in
// the lobby to load the same URLs as CSS without delaying the title or sign-in.
let warmed=false
export function warmMenuArt(){
 const connection=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection
 if(warmed||connection?.saveData||location.protocol==='file:')return
 warmed=true
 for(const url of [
  new URL('./rush-banners.webp',import.meta.url),
  new URL('./streets.webp',import.meta.url),
  new URL('./heritage.webp',import.meta.url)
 ]){
  const image=new Image()
  image.fetchPriority='low'
  image.decoding='async'
  image.src=url.href
  void image.decode().catch(()=>{warmed=false})
 }
}

type Page='goals'|'equipment'|'skills'|'vault'|'shop'|'podium'|'challenge'|'codex'
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
export const amount=(n:number)=>n>=1000000?compact.format(n):n.toLocaleString('ko-KR')
export function payout(gold:number,blue:number,red:number,boxes=0,balances:boolean|'wallet'=false){
 const part=(name:string,n:number,art:string,cls:string)=>{
  if(!balances&&!n)return ''
  const label=name+' '+n.toLocaleString('ko-KR')
  const buy=balances==='wallet'&&cls!=='box'?` role="button" tabindex="0" data-recharge="cash-${cls}" aria-label="${label} 보유 · ${name} 구매"`:''
  return `<span class="pay-${cls}" title="${label}"${buy}>${art}<span class="unit-text">${name} </span>${balances&&n>=10000?compact.format(n):amount(n)}</span>`
 }
 return part('골드',gold,icon('coin'),'gold')+part('다이아',blue,walletGem,'blue')+
  part('레드다이아',red,walletGem,'red')+(boxes?part('장비 상자',boxes,lobbyIcon('bag'),'box'):'')
}
export function menuHeader(page:Page,title:string,caption:string,s?:Profile){
 return '<header class="menu-art '+page+'"><h2>'+title+'</h2><div class="menu-caption">'+caption+'</div>'+
  (s?'<div class="pay-row wallet-line" role="group" aria-label="보유 재화와 구매">'+payout(s.gold,s.alloy,s.core,0,'wallet')+'</div>':'')+'</header>'
}
export function attachReport(panel:HTMLElement,show?:()=>void){
 if(!show)return
 const b=document.createElement('button')
 b.className='back-report'
 b.textContent='‹ 전투 정산으로 돌아가기'
 b.onclick=show
 panel.querySelector('article>.menu-art')!.after(b)
}
export function syncWallet(panel:HTMLElement,s:Profile){
 const row=panel.querySelector<HTMLElement>('.wallet-line')
 if(!row)return
 const key=[s.gold,s.alloy,s.core].join('/')
 if(row.dataset.balance===key)return
 row.dataset.balance=key
 const balances=row.querySelector('[data-balances]')||row
 const focused=balances.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.recharge:undefined
 balances.innerHTML=payout(s.gold,s.alloy,s.core,0,'wallet')
 if(focused)balances.querySelector<HTMLElement>('[data-recharge="'+focused+'"]')?.focus({preventScroll:true})
}
