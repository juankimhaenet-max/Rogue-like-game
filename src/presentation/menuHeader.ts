import {icon} from '../lobby'
import type {Profile} from '../meta'
import {lobbyIcon,walletGem} from './lobbyArt'

type Page='goals'|'equipment'|'skills'|'vault'
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
export const amount=(n:number)=>n>=1000000?compact.format(n):n.toLocaleString('ko-KR')
export function payout(gold:number,blue:number,red:number,boxes=0,balances=false){
 const part=(name:string,n:number,art:string,cls:string)=>balances||n?
  '<span class="pay-'+cls+'" title="'+name+' '+n.toLocaleString('ko-KR')+'">'+art+'<span class="unit-text">'+name+' </span>'+amount(n)+'</span>':''
 return part('골드',gold,icon('coin'),'gold')+part('다이아',blue,walletGem,'blue')+
  part('레드다이아',red,walletGem,'red')+(boxes?part('장비 상자',boxes,lobbyIcon('bag'),'box'):'')
}
export function menuHeader(page:Page,title:string,caption:string,s?:Profile){
 return '<header class="menu-art '+page+'"><h2>'+title+'</h2><div>'+caption+'</div></header>'+
  (s?'<div class="pay-row wallet-line">'+payout(s.gold,s.alloy,s.core,0,true)+'</div>':'')
}
